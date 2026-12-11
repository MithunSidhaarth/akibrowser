/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at http://mozilla.org/MPL/2.0/. */
package app.akibrowser.android

import android.app.ActivityManager
import android.app.Application
import android.content.Context
import android.os.Build
import android.os.Process
import android.util.Log
import java.io.File
import app.akibrowser.android.browser.Browser
import app.akibrowser.android.data.HistoryStore
import app.akibrowser.android.data.Store
import app.akibrowser.android.handoff.Handoff
import org.mozilla.geckoview.ContentBlocking
import org.mozilla.geckoview.GeckoResult
import org.mozilla.geckoview.WebExtension
import org.mozilla.geckoview.WebExtensionController
import org.mozilla.geckoview.GeckoRuntime
import org.mozilla.geckoview.GeckoRuntimeSettings

/**
 * One Gecko engine for the whole app, created once at start (creating it is
 * the slow part, so it is never recreated).
 */
class AkiApp : Application() {
    lateinit var runtime: GeckoRuntime
        private set
    lateinit var store: Store
        private set
    lateinit var history: HistoryStore
        private set
    lateinit var browser: Browser
        private set
    lateinit var handoff: Handoff
        private set

    /** "ready", "installing" or the reason the ad blocker could not start. */
    @Volatile var adBlockerStatus: String = "installing"

    override fun onCreate() {
        super.onCreate()
        // GeckoView runs pages in child processes of this app, and Android
        // starts this Application class in each of them too. Starting a second
        // Gecko engine there crashes the page process and then the app, so
        // only the main process sets anything up.
        if (!isMainProcess()) return
        instance = this
        installCrashLog()
        store = Store(this)
        history = HistoryStore(this)

        val blocking = ContentBlocking.Settings.Builder()
            // Gecko's own lists block ad, analytics, social, fingerprinting and
            // cryptomining networks before uBlock Origin even sees them.
            .antiTracking(
                ContentBlocking.AntiTracking.STRICT or ContentBlocking.AntiTracking.AD or
                    ContentBlocking.AntiTracking.ANALYTIC or ContentBlocking.AntiTracking.SOCIAL or
                    ContentBlocking.AntiTracking.CONTENT or ContentBlocking.AntiTracking.CRYPTOMINING or
                    ContentBlocking.AntiTracking.FINGERPRINTING or ContentBlocking.AntiTracking.STP,
            )
            .enhancedTrackingProtectionLevel(ContentBlocking.EtpLevel.STRICT)
            .cookieBehavior(ContentBlocking.CookieBehavior.ACCEPT_FIRST_PARTY_AND_ISOLATE_OTHERS)
            .safeBrowsing(ContentBlocking.SafeBrowsing.DEFAULT)
            .build()
        val settings = GeckoRuntimeSettings.Builder()
            .contentBlocking(blocking)
            .aboutConfigEnabled(false)
            .consoleOutput(false)
            .build()
        runtime = GeckoRuntime.create(this, settings)

        startAdBlocker()

        browser = Browser(this)
        handoff = Handoff(this)
    }

    /**
     * uBlock Origin is installed as a normal, Mozilla-signed extension.
     * (GeckoView refuses it as a "built-in" one: its manifest uses keys the
     * built-in schema rejects, so it never ran.) The signed .xpi ships in the
     * app; if that ever fails it is fetched from addons.mozilla.org instead.
     */
    private fun startAdBlocker() {
        val controller = runtime.webExtensionController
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
            ): GeckoResult<org.mozilla.geckoview.AllowOrDeny> =
                GeckoResult.fromValue(if (extension.id == UBLOCK_ID) org.mozilla.geckoview.AllowOrDeny.ALLOW else org.mozilla.geckoview.AllowOrDeny.DENY)
        })
        controller.list().accept({ list ->
            val existing = list?.firstOrNull { it.id == UBLOCK_ID }
            if (existing != null) ready(controller, existing)
            else install(controller, "resource://android/assets/extensions/ublock.xpi", fallback = true)
        }, { install(controller, "resource://android/assets/extensions/ublock.xpi", fallback = true) })
    }

    private fun install(controller: WebExtensionController, uri: String, fallback: Boolean) {
        adBlockerStatus = "installing"
        controller.install(uri).accept(
            { ext -> if (ext != null) ready(controller, ext) },
            { e ->
                Log.w(TAG, "uBlock Origin install from $uri", e)
                if (fallback) install(controller, "https://addons.mozilla.org/firefox/downloads/latest/ublock-origin/latest.xpi", fallback = false)
                else adBlockerStatus = "not running (" + (e?.message ?: "install failed") + ")"
            },
        )
    }

    private fun ready(controller: WebExtensionController, ext: WebExtension) {
        val enabled = if (ext.metaData.enabled) GeckoResult.fromValue(ext)
        else controller.enable(ext, WebExtensionController.EnableSource.USER)
        enabled.accept({ e ->
            val x = e ?: ext
            if (!x.metaData.allowedInPrivateBrowsing) controller.setAllowedInPrivateBrowsing(x, true)
            adBlockerStatus = "on (" + x.metaData.version + ")"
        }, { e -> adBlockerStatus = "not running (" + (e?.message ?: "can't enable") + ")" })
    }

    private fun isMainProcess(): Boolean {
        val name = if (Build.VERSION.SDK_INT >= 28) Application.getProcessName()
        else (getSystemService(Context.ACTIVITY_SERVICE) as ActivityManager).runningAppProcesses
            ?.firstOrNull { it.pid == Process.myPid() }?.processName
        return name == null || name == packageName
    }

    /** Keeps the last crash so the app can show it (and you can copy it) on the next start. */
    private fun installCrashLog() {
        val previous = Thread.getDefaultUncaughtExceptionHandler()
        Thread.setDefaultUncaughtExceptionHandler { thread, e ->
            runCatching {
                val text = buildString {
                    append("Aki ").append(BuildConfig.VERSION_NAME).append(" (").append(BuildConfig.VERSION_CODE).append(")\n")
                    append("Android ").append(Build.VERSION.RELEASE).append(" · ").append(Build.MANUFACTURER).append(' ').append(Build.MODEL)
                    append(" · ").append(Build.SUPPORTED_ABIS.joinToString()).append("\n")
                    append("Thread ").append(thread.name).append("\n\n").append(Log.getStackTraceString(e))
                }
                crashFile().writeText(text.take(16_000))
            }
            previous?.uncaughtException(thread, e)
        }
    }

    fun crashFile() = File(filesDir, "last-crash.txt")

    companion object {
        const val TAG = "Aki"
        const val UBLOCK_ID = "uBlock0@raymondhill.net"
        lateinit var instance: AkiApp
            private set
    }
}
