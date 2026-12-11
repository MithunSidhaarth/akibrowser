/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at http://mozilla.org/MPL/2.0/. */
package app.akibrowser.android.ui

import android.annotation.SuppressLint
import android.graphics.Color
import android.os.Handler
import android.os.Looper
import android.webkit.JavascriptInterface
import android.webkit.WebResourceRequest
import android.webkit.WebView
import android.webkit.WebViewClient
import androidx.compose.foundation.background
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.runtime.Composable
import androidx.compose.runtime.DisposableEffect
import androidx.compose.runtime.remember
import androidx.compose.ui.Modifier
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.viewinterop.AndroidView

/** Called from the welcome page's "Get started" button. */
class WelcomeBridge(private val onDone: () -> Unit) {
    private val main = Handler(Looper.getMainLooper())
    @JavascriptInterface fun done() { main.post(onDone) }
}

/**
 * The desktop welcome (dawn ink splash, crystal mark, decoding title), sized
 * for a phone. It is a local page in the system WebView, which only shows
 * this one bundled file and never loads anything from the network.
 */
@SuppressLint("SetJavaScriptEnabled")
@Composable
fun Welcome(onDone: () -> Unit) {
    val context = LocalContext.current
    val web = remember {
        WebView(context).apply {
            setBackgroundColor(Color.parseColor("#F7F8FA"))
            settings.javaScriptEnabled = true
            settings.allowFileAccess = false
            settings.allowContentAccess = false
            addJavascriptInterface(WelcomeBridge(onDone), "AkiAndroid")
            webViewClient = object : WebViewClient() {
                override fun shouldOverrideUrlLoading(view: WebView, request: WebResourceRequest) = true
            }
            loadUrl("file:///android_asset/welcome/index.html")
        }
    }
    DisposableEffect(Unit) { onDispose { web.destroy() } }
    AndroidView({ web }, Modifier.fillMaxSize().background(androidx.compose.ui.graphics.Color(0xFFF7F8FA)))
}
