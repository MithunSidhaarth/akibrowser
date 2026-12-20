/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at http://mozilla.org/MPL/2.0/. */
package app.akibrowser.android

import android.app.SearchManager
import android.content.Intent
import android.os.Bundle
import android.speech.RecognizerIntent
import androidx.activity.ComponentActivity
import androidx.activity.compose.setContent
import androidx.activity.enableEdgeToEdge
import androidx.activity.result.contract.ActivityResultContracts
import app.akibrowser.android.ui.AkiRoot
import app.akibrowser.android.ui.Ui
import app.akibrowser.android.ui.looksLikeUrl
import app.akibrowser.android.ui.toUrl

class MainActivity : ComponentActivity() {
    private val app get() = application as AkiApp
    val ui = Ui()

    private val voice = registerForActivityResult(ActivityResultContracts.StartActivityForResult()) { r ->
        val text = r.data?.getStringArrayListExtra(RecognizerIntent.EXTRA_RESULTS)?.firstOrNull()
        if (!text.isNullOrBlank()) go(text)
    }

    override fun onCreate(savedInstanceState: Bundle?) {
        enableEdgeToEdge()
        super.onCreate(savedInstanceState)
        setContent { AkiRoot(app, ui, onVoice = ::startVoice) }
        handle(intent)
    }

    override fun onNewIntent(intent: Intent) {
        super.onNewIntent(intent)
        handle(intent)
    }

    override fun onResume() {
        super.onResume()
        app.browser.applySchedule(this)
        app.handoff.refresh()
        app.adBlocker.maybeUpdate()
        app.adBlocker.retryPrivate()
    }

    override fun onStop() {
        super.onStop()
        app.store.flushBlocked()
    }

    private fun handle(intent: Intent?) {
        intent ?: return
        when (intent.action) {
            Intent.ACTION_VIEW -> intent.dataString?.let { if (it.startsWith("http")) app.browser.open(it) }
            Intent.ACTION_WEB_SEARCH -> intent.getStringExtra(SearchManager.QUERY)?.let { go(it) }
            Intent.ACTION_SEND -> intent.getStringExtra(Intent.EXTRA_TEXT)?.let { go(it.trim()) }
        }
        ui.overlay = null
    }

    /** Opens an address, or searches with the chosen engine. */
    fun go(text: String) {
        val t = text.trim()
        if (t.isEmpty()) return
        val url = if (looksLikeUrl(t)) toUrl(t) else app.store.engine.query + android.net.Uri.encode(t)
        val cur = app.browser.current
        if (cur != null && ui.searchInPlace) {
            app.adBlocker.gate.whenOpen { if (cur in app.browser.tabs) cur.session.loadUri(url) }
        } else {
            app.browser.open(url)
        }
        ui.overlay = null
    }

    private fun startVoice() {
        val i = Intent(RecognizerIntent.ACTION_RECOGNIZE_SPEECH)
            .putExtra(RecognizerIntent.EXTRA_LANGUAGE_MODEL, RecognizerIntent.LANGUAGE_MODEL_WEB_SEARCH)
            .putExtra(RecognizerIntent.EXTRA_PROMPT, "Search or say an address")
        runCatching { voice.launch(i) }.onFailure { app.browser.toast = "Voice input isn't available on this phone" }
    }
}
