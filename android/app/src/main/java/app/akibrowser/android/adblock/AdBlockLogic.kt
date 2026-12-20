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

    /** Installed and turned on. This says it is running, not that it catches every ad. */
    data class On(val version: String) : AdBlockStatus

    /** Not running. [reason] is short and plain, written for people, not a stack trace. */
    data class Off(val reason: String) : AdBlockStatus
}

/** One honest line for Settings and the tracker shield. */
fun AdBlockStatus.label(): String = when (this) {
    AdBlockStatus.Starting -> "uBlock Origin is starting"
    is AdBlockStatus.On -> "uBlock Origin $version is on"
    is AdBlockStatus.Off -> "uBlock Origin isn't running: $reason"
}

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
 * [open] is called once the blocker is on, once it has failed, or after
 * [GATE_TIMEOUT_MS], whichever comes first. So a broken blocker can never stop
 * browsing, and the status line says what happened.
 *
 * Main thread only: page loads and Gecko's callbacks both run there.
 */
class ReadyGate {
    var isOpen = false
        private set
    private val waiting = ArrayList<() -> Unit>()

    /**
     * Runs [action] now if the gate is open, otherwise as soon as it opens.
     * (Not called `run`: that would read like Kotlin's own `run { }`.)
     */
    fun whenOpen(action: () -> Unit) {
        if (isOpen) action() else waiting.add(action)
    }

    /**
     * Opens the gate and runs everything that was waiting, oldest first.
     * Calling it again runs nothing: the queue is emptied before anything runs.
     */
    fun open() {
        isOpen = true
        val queued = ArrayList(waiting)
        waiting.clear()
        queued.forEach { it() }
    }
}
