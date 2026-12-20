/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at http://mozilla.org/MPL/2.0/. */
package app.akibrowser.android.adblock

// The ad blocker's state and the small decisions around it. Nothing in this
// file touches Android or Gecko, so plain JVM unit tests cover it
// (app/src/test/java/app/akibrowser/android/adblock/AdBlockLogicTest.kt).

/** What uBlock Origin is doing right now. */
sealed interface AdBlockStatus {
    /** Installing or turning on. Pages wait for it, up to [GATE_TIMEOUT_MS]. */
    data object Starting : AdBlockStatus

    /**
     * Installed and turned on. This says it is running, not that it catches every ad.
     * [privateTabs] is false when Gecko refused to let it run in private tabs.
     */
    data class On(val version: String, val privateTabs: Boolean) : AdBlockStatus

    /** Not running. [reason] is short and plain, written for people, not a stack trace. */
    data class Off(val reason: String) : AdBlockStatus
}

/** One honest line for Settings and the tracker shield. */
fun AdBlockStatus.label(): String = when (this) {
    AdBlockStatus.Starting -> "uBlock Origin is starting"
    is AdBlockStatus.On ->
        if (privateTabs) "uBlock Origin $version is on"
        else "uBlock Origin $version is on, but not in private tabs"
    is AdBlockStatus.Off -> "uBlock Origin isn't running: $reason"
}

/**
 * The tracker shield's sentence for the current page (B15).
 *
 * It counts Gecko's built-in protection only, not uBlock Origin's own blocks
 * (uBO blocks through webRequest, which this never sees; its per-tab badge
 * could be read later). Under Aki's settings (strict ETP, cookieBehavior 5) an
 * onContentBlocked event means the URL classifier cancelled a network request —
 * a tracker, fingerprinter, cryptominer or email-tracker; cookie-only blocks go
 * to onContentLoaded, not here (F-verification.md section H, Q5). So the count
 * is honest as blocked requests, and this never claims a page was clean.
 */
fun shieldSummary(blockedRequests: Int, host: String): String {
    val where = host.ifBlank { "this page" }
    return when {
        blockedRequests <= 0 -> "Aki's built-in protection blocked no trackers on this page."
        blockedRequests == 1 -> "Aki's built-in protection blocked 1 tracker on $where."
        else -> "Aki's built-in protection blocked $blockedRequests trackers on $where."
    }
}

/**
 * The cumulative line for Settings: how many requests Aki's built-in protection
 * has blocked since install. Same unit and source as [shieldSummary] (trackers,
 * named), so the two counts cannot be read as the same number in different
 * words. "So far", not "all time": the tally resets if app data is cleared.
 */
fun trackerTotalLine(total: Long): String = when {
    total <= 0L -> "Aki's built-in protection has not blocked any trackers yet."
    total == 1L -> "Aki's built-in protection has blocked 1 tracker so far."
    else -> "Aki's built-in protection has blocked $total trackers so far."
}

/** The shield's last line: what uBlock Origin is doing, and that its blocks aren't in the count above. */
fun shieldAdNote(status: AdBlockStatus): String = when (status) {
    AdBlockStatus.Starting -> status.label() + "."
    is AdBlockStatus.On -> status.label() + ". The ads it blocks aren't counted above."
    is AdBlockStatus.Off -> status.label() + ". Only Aki's built-in protection is on."
}

/**
 * True when uBlock Origin is running but Gecko refused to let it run in private
 * tabs. Drives the private-tab warning banner and the automatic retry.
 */
fun uboMissingInPrivateTabs(status: AdBlockStatus): Boolean =
    status is AdBlockStatus.On && !status.privateTabs

/**
 * Whether a page open at the time uBlock Origin came up late should be loaded
 * again, now filtered. Only real web pages: a tab still on about:blank or with
 * no URL yet has nothing to re-filter, and reloading it would cancel a load in
 * flight that uBlock Origin now covers anyway.
 */
fun needsLateReload(url: String): Boolean =
    url.startsWith("http://") || url.startsWith("https://")

/**
 * Whether a tab should be reloaded once uBlock Origin finally starts in private
 * tabs: a private tab showing a real web page that loaded unfiltered. A normal
 * tab was already filtered, and a tab with no page yet has nothing to redo.
 */
fun needsPrivateRefilter(private: Boolean, url: String): Boolean =
    private && needsLateReload(url)

/** How long the first page after a cold start waits for uBlock Origin before loading anyway. */
const val GATE_TIMEOUT_MS = 6_000L

/** Ask for a uBlock Origin update at most this often (the plan asks for every 12 to 24 hours). */
const val UPDATE_EVERY_MS = 12L * 60 * 60 * 1000

/**
 * True when an update check is due: there was never one, [every] has passed
 * since the last, or the clock went backwards (a phone's clock can be set back,
 * and then waiting for "12 hours after the last check" could take days).
 */
fun updateDue(lastCheck: Long, now: Long, every: Long = UPDATE_EVERY_MS): Boolean =
    lastCheck <= 0L || now < lastCheck || now - lastCheck >= every

/**
 * Holds page loads until uBlock Origin is ready, so the first page after a
 * cold start is not loaded unfiltered.
 *
 * [blockerReady] is called once the blocker is on. [open] is called if it
 * fails or takes longer than [GATE_TIMEOUT_MS], so a broken blocker can never
 * stop browsing; the status line then says what happened. If the blocker comes
 * up after that, [blockerReady] reports it so those pages can be loaded again.
 *
 * Main thread only: page loads and Gecko's callbacks both run there.
 */
class ReadyGate {
    var isOpen = false
        private set
    private var blockerIsReady = false
    private val waiting = ArrayList<() -> Unit>()

    /**
     * Runs [action] now if the gate is open, otherwise as soon as it opens.
     * (Not called `run`: that would read like Kotlin's own `run { }`.)
     */
    fun whenOpen(action: () -> Unit) {
        if (isOpen) action() else waiting.add(action)
    }

    /**
     * Opens the gate without the blocker (it failed or took too long) and runs
     * everything that was waiting, oldest first. Calling it again runs nothing:
     * the queue is emptied before anything runs.
     */
    fun open() {
        isOpen = true
        val queued = ArrayList(waiting)
        waiting.clear()
        queued.forEach { it() }
    }

    /**
     * The blocker is on. Opens the gate if it was still closed.
     *
     * Returns true when the gate had already opened without the blocker, so
     * pages may have loaded unfiltered and should be loaded again, once.
     * Later calls return false.
     */
    fun blockerReady(): Boolean {
        if (blockerIsReady) return false
        blockerIsReady = true
        val openedWithoutBlocker = isOpen
        open()
        return openedWithoutBlocker
    }
}

/**
 * The toast after pages were loaded again because uBlock Origin came up late,
 * or null when nothing was reloaded.
 */
fun lateReloadNote(pagesReloaded: Int): String? = when {
    pagesReloaded <= 0 -> null
    pagesReloaded == 1 -> "uBlock Origin was still starting, so Aki reloaded this page."
    else -> "uBlock Origin was still starting, so Aki reloaded $pagesReloaded pages."
}
