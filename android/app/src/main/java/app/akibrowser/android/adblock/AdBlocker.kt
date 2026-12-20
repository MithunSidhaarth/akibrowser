/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at http://mozilla.org/MPL/2.0/. */
package app.akibrowser.android.adblock

import android.content.Context
import android.os.Handler
import android.os.Looper
import android.util.Log
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.setValue
import org.mozilla.geckoview.AllowOrDeny
import org.mozilla.geckoview.GeckoResult
import org.mozilla.geckoview.GeckoRuntime
import org.mozilla.geckoview.WebExtension
import org.mozilla.geckoview.WebExtensionController

/**
 * Runs uBlock Origin: installs the signed .xpi that ships in the app (or the
 * one on addons.mozilla.org if that fails), allows it in private tabs, keeps
 * it up to date, and holds the first page load until it is ready.
 *
 * It is installed as a normal Mozilla-signed extension. GeckoView refuses it
 * as a "built-in" one: its manifest uses keys the built-in schema rejects.
 */
class AdBlocker(context: Context, private val runtime: GeckoRuntime) {
    /** Compose state, so Settings and the shield update the moment it changes. */
    var status by mutableStateOf<AdBlockStatus>(AdBlockStatus.Starting)
        private set

    /** Every page load goes through this. See [ReadyGate]. */
    val gate = ReadyGate()

    /**
     * Called once if uBlock Origin comes up after the gate stopped waiting for
     * it, so pages that loaded in the meantime can be loaded again, filtered.
     */
    var onLateReady: (() -> Unit)? = null

    private val prefs = context.getSharedPreferences("aki", Context.MODE_PRIVATE)
    private val main = Handler(Looper.getMainLooper())
    private val controller get() = runtime.webExtensionController
    private var extension: WebExtension? = null

    fun start() {
        controller.setPromptDelegate(object : WebExtensionController.PromptDelegate {
            override fun onInstallPromptRequest(
                extension: WebExtension, permissions: Array<String>, origins: Array<String>, dataCollectionPermissions: Array<String>,
            ): GeckoResult<WebExtension.PermissionPromptResponse> {
                // Only our own ad blocker is ever installed silently.
                val ok = extension.id == UBLOCK_ID
                return GeckoResult.fromValue(WebExtension.PermissionPromptResponse(ok, ok, false))
            }

            override fun onUpdatePrompt(
                extension: WebExtension, newPermissions: Array<String>, newOrigins: Array<String>, newDataCollectionPermissions: Array<String>,
            ): GeckoResult<AllowOrDeny> =
                GeckoResult.fromValue(if (extension.id == UBLOCK_ID) AllowOrDeny.ALLOW else AllowOrDeny.DENY)
        })
        // A blocker that never comes up must not stop browsing. After the
        // timeout pages load anyway, and the status line still says "starting"
        // or why it failed.
        main.postDelayed({ gate.open() }, GATE_TIMEOUT_MS)
        controller.list().accept(
            { list ->
                val existing = list?.firstOrNull { it.id == UBLOCK_ID }
                if (existing != null) ready(existing) else install(BUNDLED_XPI, fallback = true)
            },
            { install(BUNDLED_XPI, fallback = true) },
        )
    }

    /**
     * Asks addons.mozilla.org for a newer uBlock Origin, at most every
     * [UPDATE_EVERY_MS]. Called when the blocker comes up and each time Aki
     * comes back to the screen.
     */
    // ponytail: checked on start and on resume, not by a background job. Add WorkManager if people keep Aki on screen for days without leaving it.
    fun maybeUpdate(now: Long = System.currentTimeMillis()) {
        val ext = extension ?: return
        if (!updateDue(prefs.getLong(KEY_LAST_UPDATE_CHECK, 0L), now)) return
        // Recorded before the check, so an offline phone tries again in 12 hours, not on every resume.
        prefs.edit().putLong(KEY_LAST_UPDATE_CHECK, now).apply()
        controller.update(ext).accept(
            { updated ->
                // null means there was no newer version.
                if (updated != null) {
                    extension = updated
                    status = AdBlockStatus.On(updated.metaData.version)
                }
            },
            { e -> Log.w(TAG, "uBlock Origin update check failed", e) },
        )
    }

    private fun install(uri: String, fallback: Boolean) {
        controller.install(uri).accept(
            { ext -> if (ext != null) ready(ext) else installFailed(uri, fallback, null) },
            { e -> installFailed(uri, fallback, e) },
        )
    }

    private fun installFailed(uri: String, fallback: Boolean, e: Throwable?) {
        Log.w(TAG, "uBlock Origin install from $uri failed", e)
        if (fallback) install(AMO_LATEST_XPI, fallback = false) else stop("couldn't install")
    }

    private fun ready(ext: WebExtension) {
        val enabled = if (ext.metaData.enabled) GeckoResult.fromValue(ext)
        else controller.enable(ext, WebExtensionController.EnableSource.USER)
        enabled.accept(
            { e ->
                val x = e ?: ext
                if (!x.metaData.allowedInPrivateBrowsing) controller.setAllowedInPrivateBrowsing(x, true)
                extension = x
                status = AdBlockStatus.On(x.metaData.version)
                if (gate.blockerReady()) onLateReady?.invoke()
                maybeUpdate()
            },
            { e ->
                Log.w(TAG, "uBlock Origin could not be turned on", e)
                stop("couldn't turn on")
            },
        )
    }

    private fun stop(reason: String) {
        status = AdBlockStatus.Off(reason)
        gate.open()
    }

    companion object {
        const val TAG = "Aki"
        const val UBLOCK_ID = "uBlock0@raymondhill.net"
        private const val BUNDLED_XPI = "resource://android/assets/extensions/ublock.xpi"
        private const val AMO_LATEST_XPI = "https://addons.mozilla.org/firefox/downloads/latest/ublock-origin/latest.xpi"
        private const val KEY_LAST_UPDATE_CHECK = "ublockLastUpdateCheck"
    }
}
