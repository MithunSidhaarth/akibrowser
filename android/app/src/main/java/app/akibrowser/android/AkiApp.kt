/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at http://mozilla.org/MPL/2.0/. */
package app.akibrowser.android

import android.app.Application
import android.util.Log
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

    /** "ready", "installing" or the reason the ad blocker could not start. */
    @Volatile var adBlockerStatus: String = "installing"

    override fun onCreate() {
        super.onCreate()
        instance = this
        store = Store(this)
        history = HistoryStore(this)

        val blocking = ContentBlocking.Settings.Builder()
            .antiTracking(ContentBlocking.AntiTracking.STRICT)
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

        // uBlock Origin, bundled in assets/extensions/ublock by the CI build.
        runtime.webExtensionController
            .ensureBuiltIn("resource://android/assets/extensions/ublock/", UBLOCK_ID)
            .accept(
                { adBlockerStatus = "ready" },
                { e -> adBlockerStatus = "not available (" + (e?.message ?: "unknown") + ")"; Log.w(TAG, "uBlock Origin", e) },
            )

        browser = Browser(this)
        handoff = Handoff(this)
    }

    companion object {
        const val TAG = "Aki"
        const val UBLOCK_ID = "uBlock0@raymondhill.net"
        lateinit var instance: AkiApp
            private set
    }
}
