/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at http://mozilla.org/MPL/2.0/. */
package app.akibrowser.android.handoff

import android.os.Handler
import android.os.Looper
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateListOf
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.setValue
import app.akibrowser.android.AkiApp
import org.json.JSONArray
import org.json.JSONObject
import java.net.HttpURLConnection
import java.net.URL
import java.util.concurrent.Executors

/**
 * Hand-off with desktop Aki. Each device writes its open tabs (url, title,
 * space) to a small sync endpoint under a shared pairing code and reads the
 * other devices' tabs back.
 *
 *   PUT  {endpoint}/v1/tabs/{code}/android   body: {"device","updated","tabs":[{url,title,space}]}
 *   GET  {endpoint}/v1/tabs/{code}           -> {"devices":[{"device","updated","tabs":[...]}]}
 *
 * Off until an endpoint and code are set in Settings. Nothing is sent from
 * private tabs.
 */
class Handoff(private val app: AkiApp) {
    data class RemoteTab(val device: String, val url: String, val title: String, val space: String)

    val remote = mutableStateListOf<RemoteTab>()
    var status by mutableStateOf("Not paired")

    private val io = Executors.newSingleThreadExecutor()
    private val main = Handler(Looper.getMainLooper())
    private val push = Runnable { pushNow() }

    val enabled get() = app.store.handoffUrl.startsWith("https://") && app.store.handoffCode.length >= 6

    /** Debounced: many location changes in a row send one update. */
    fun tabsChanged() {
        if (!enabled) return
        main.removeCallbacks(push)
        main.postDelayed(push, 2_000)
    }

    private fun pushNow() {
        val tabs = JSONArray()
        app.browser.tabs.filter { !it.private && it.url.startsWith("http") }.forEach {
            tabs.put(JSONObject().put("url", it.url).put("title", it.title).put("space", it.space))
        }
        val body = JSONObject().put("device", "android").put("updated", System.currentTimeMillis()).put("tabs", tabs).toString()
        val base = app.store.handoffUrl; val code = app.store.handoffCode
        io.execute {
            val ok = runCatching { request("PUT", "$base/v1/tabs/$code/android", body) }.isSuccess
            main.post { status = if (ok) "Synced" else "Can't reach the sync service" }
        }
    }

    fun refresh() {
        if (!enabled) { status = "Not paired"; remote.clear(); return }
        val base = app.store.handoffUrl; val code = app.store.handoffCode
        io.execute {
            val result = runCatching {
                val o = JSONObject(request("GET", "$base/v1/tabs/$code", null))
                val devices = o.optJSONArray("devices") ?: JSONArray()
                buildList {
                    for (i in 0 until devices.length()) {
                        val d = devices.getJSONObject(i)
                        val name = d.optString("device")
                        if (name == "android") continue
                        val t = d.optJSONArray("tabs") ?: JSONArray()
                        for (j in 0 until t.length()) {
                            val x = t.getJSONObject(j)
                            add(RemoteTab(name, x.optString("url"), x.optString("title"), x.optString("space")))
                        }
                    }
                }
            }
            main.post {
                result.onSuccess { remote.clear(); remote.addAll(it); status = "Synced" }
                    .onFailure { status = "Can't reach the sync service" }
            }
        }
    }

    private fun request(method: String, url: String, body: String?): String {
        val c = URL(url).openConnection() as HttpURLConnection
        c.requestMethod = method
        c.connectTimeout = 6_000; c.readTimeout = 6_000
        c.setRequestProperty("Content-Type", "application/json")
        if (body != null) { c.doOutput = true; c.outputStream.use { it.write(body.toByteArray()) } }
        val code = c.responseCode
        val text = (if (code in 200..299) c.inputStream else c.errorStream)?.bufferedReader()?.use { it.readText() } ?: ""
        c.disconnect()
        if (code !in 200..299) error("HTTP $code")
        return text
    }
}
