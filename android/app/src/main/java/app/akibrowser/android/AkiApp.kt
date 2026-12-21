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
import app.akibrowser.android.adblock.AdBlocker
import app.akibrowser.android.browser.Browser
import app.akibrowser.android.data.HistoryStore
import app.akibrowser.android.data.Store
import app.akibrowser.android.handoff.Handoff
import org.mozilla.geckoview.ContentBlocking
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
    /** uBlock Origin: its status, updates, and the gate that holds the first page load. */
    lateinit var adBlocker: AdBlocker
        private set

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
            // S4: HTTPS-only in private tabs (a private tab never falls back to
            // plain http). Normal tabs keep Gecko's https-first default — upgrade
            // to https, fall back to http only if that fails — so no everyday
            // site breaks. ponytail: a private tab hitting an http-only site gets
            // Gecko's ERROR_HTTPS_ONLY with no custom "load anyway" page yet;
            // open it in a normal tab. Add the error page (document.reloadWith
            // HttpsOnlyException) when HTTPS_ONLY is turned on everywhere.
            .allowInsecureConnections(GeckoRuntimeSettings.HTTPS_ONLY_PRIVATE)
            .aboutConfigEnabled(false)
            .consoleOutput(false)
            .build()
        runtime = GeckoRuntime.create(this, settings)

        // Before the browser: page loads wait on its gate.
        adBlocker = AdBlocker(this, runtime).also { it.start() }

        browser = Browser(this)
        // Gecko's callbacks arrive on the main thread after onCreate returns, so
        // this is wired before uBlock Origin can possibly report in late.
        adBlocker.onLateReady = browser::reloadUnfiltered
        adBlocker.onPrivateFiltered = browser::reloadPrivateTabs
        handoff = Handoff(this)
        // Reopen last run's tabs. Device-only (recreates GeckoSessions); loads
        // wait on the ad-block gate like any other page.
        browser.restore()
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
        lateinit var instance: AkiApp
            private set
    }
}
