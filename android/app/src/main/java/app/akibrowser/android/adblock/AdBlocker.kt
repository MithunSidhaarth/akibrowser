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

    /**
     * Called when a later retry finally gets uBlock Origin running in private
     * tabs. Private pages that were open until then loaded unfiltered, so they
     * are loaded again now — otherwise the warning banner would vanish while an
     * unfiltered private page stayed on screen.
     */
    var onPrivateFiltered: (() -> Unit)? = null

    private val prefs = context.getSharedPreferences("aki", Context.MODE_PRIVATE)
    private val main = Handler(Looper.getMainLooper())
    private val controller get() = runtime.webExtensionController
    private var extension: WebExtension? = null

    /**
     * True when the bundled, pinned uBlock Origin could not be installed and Aki
     * fell back to the current version on addons.mozilla.org. Shown in Settings
     * so a broken bundled copy is not silent. Remembered across restarts.
     */
    var fromFallback by mutableStateOf(prefs.getString(KEY_SOURCE, null) == SOURCE_AMO)
        private set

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
        // or why it failed. A debug build's smoke test can shorten the wait.
        main.postDelayed({ gate.open() }, AdBlockTestHooks.gateTimeoutMsOverride ?: GATE_TIMEOUT_MS)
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
     * [UPDATE_EVERY_MS]. Called on resume (idle), never while a page is loading
     * — updating reloads the extension, which drops in-flight filtering.
     */
    // ponytail: checked on resume, not by a background job. Add WorkManager if people keep Aki on screen for days without leaving it.
    fun maybeUpdate(now: Long = System.currentTimeMillis()) {
        val ext = extension ?: return
        if (!updateDue(prefs.getLong(KEY_LAST_UPDATE_CHECK, 0L), now)) return
        // Recorded before the check, so an offline phone tries again in 12 hours, not on every resume.
        prefs.edit().putLong(KEY_LAST_UPDATE_CHECK, now).apply()
        controller.update(ext).accept(
            { updated ->
                // A non-null result is an update that installed now. null means
                // nothing happened — up to date, offline, the check errored, OR
                // (uBO registers runtime.onUpdateAvailable) a found update was
                // staged and installs at the next cold start. None of those is a
                // failure (F-verification.md section H, Q1), so there is nothing
                // to report; the staged version shows up as On(version) next run.
                if (updated != null) {
                    extension = updated
                    status = AdBlockStatus.On(updated.metaData.version, updated.metaData.allowedInPrivateBrowsing)
                }
            },
            { e -> Log.w(TAG, "uBlock Origin update check failed", e) },
        )
    }

    private fun install(uri: String, fallback: Boolean) {
        controller.install(uri).accept(
            { ext ->
                if (ext != null) { recordSource(uri); ready(ext) } else installFailed(uri, fallback, null)
            },
            { e -> installFailed(uri, fallback, e) },
        )
    }

    private fun installFailed(uri: String, fallback: Boolean, e: Throwable?) {
        Log.w(TAG, "uBlock Origin install from $uri failed", e)
        if (fallback) {
            Log.i(TAG, "Falling back to uBlock Origin on addons.mozilla.org")
            install(AMO_LATEST_XPI, fallback = false)
        } else {
            stop("couldn't install")
        }
    }

    /** Remembers whether uBlock Origin came from the bundled, pinned copy or the AMO fallback. */
    private fun recordSource(uri: String) {
        val amo = uri == AMO_LATEST_XPI
        prefs.edit().putString(KEY_SOURCE, if (amo) SOURCE_AMO else SOURCE_BUNDLED).apply()
        fromFallback = amo
    }

    private fun ready(ext: WebExtension) {
        val enabled = if (ext.metaData.enabled) GeckoResult.fromValue(ext)
        else controller.enable(ext, WebExtensionController.EnableSource.USER)
        enabled.accept(
            { e -> allowInPrivate(e ?: ext) },
            { e ->
                Log.w(TAG, "uBlock Origin could not be turned on", e)
                stop("couldn't turn on")
            },
        )
    }

    /**
     * Turns uBlock Origin on in private tabs, then marks it ready. The gate is
     * not opened until this settles, so a private tab can't load before we know
     * whether it is filtered. If Gecko refuses, we don't brick browsing: the
     * gate opens, the status says "not in private tabs", and [retryPrivate]
     * tries again on the next start and resume.
     */
    private fun allowInPrivate(ext: WebExtension) {
        if (ext.metaData.allowedInPrivateBrowsing) { live(ext, privateTabs = true); return }
        controller.setAllowedInPrivateBrowsing(ext, true).accept(
            { updated ->
                val x = updated ?: ext
                live(x, privateTabs = x.metaData.allowedInPrivateBrowsing)
            },
            { e ->
                Log.w(TAG, "uBlock Origin could not be allowed in private tabs", e)
                live(ext, privateTabs = false)
            },
        )
    }

    /** uBlock Origin is running. [privateTabs] says whether it runs in private tabs too. */
    private fun live(ext: WebExtension, privateTabs: Boolean) {
        extension = ext
        status = AdBlockStatus.On(ext.metaData.version, privateTabs)
        // TODO(device-verify): the gate opens here, once the private permission
        // has settled (or on the GATE_TIMEOUT_MS backstop). F-verification.md
        // section H Q4 says the sharper signal is AddonManagerDelegate.onReady —
        // install()/enable() resolve before uBO's lists finish loading, so the
        // first page can slip through unfiltered. We did NOT switch to onReady:
        // that API path is unverified and a wrong signature would break the
        // build. Confirm onReady on a real build, then move the gate open onto
        // it. See docs/upgrade/review/android-p0-1-adblock.md.
        if (gate.blockerReady()) onLateReady?.invoke()
        // No maybeUpdate() here: updating reloads the extension and would drop
        // filtering on whatever page is loading right as the gate opens. The
        // update check runs on the next resume instead (F-verification.md H, Q4).
    }

    /**
     * If uBlock Origin is on but Gecko refused it in private tabs, ask once more.
     * Called on each start and resume; clears the private-tab warning on success.
     */
    fun retryPrivate() {
        val ext = extension ?: return
        if (!uboMissingInPrivateTabs(status)) return
        controller.setAllowedInPrivateBrowsing(ext, true).accept(
            { updated ->
                val x = updated ?: ext
                if (x.metaData.allowedInPrivateBrowsing) {
                    extension = x
                    status = AdBlockStatus.On(x.metaData.version, privateTabs = true)
                    // Private pages that loaded unfiltered until now must be reloaded.
                    onPrivateFiltered?.invoke()
                }
            },
            { e -> Log.w(TAG, "uBlock Origin private-tab retry failed", e) },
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
        private const val KEY_SOURCE = "ublockSource"
        private const val SOURCE_BUNDLED = "bundled"
        private const val SOURCE_AMO = "amo"
    }
}
