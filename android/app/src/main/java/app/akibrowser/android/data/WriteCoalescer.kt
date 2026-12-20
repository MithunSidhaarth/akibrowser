/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at http://mozilla.org/MPL/2.0/. */
package app.akibrowser.android.data

/**
 * Coalesces a burst of events into one deferred write (B14). An ad-heavy page
 * fires hundreds of blocked-tracker events; without this each one would be a
 * disk write. The first event in a quiet period schedules a flush; the rest
 * ride on it; the flush clears the state so the next burst schedules again.
 *
 * No Android or timer here, so it is unit-tested on the JVM
 * (app/src/test/java/app/akibrowser/android/data/WriteCoalescerTest.kt). The
 * caller owns the actual delay and disk write.
 */
class WriteCoalescer {
    private var pending = false

    /** Call on each event; true only for the one event that should schedule a flush. */
    fun onEvent(): Boolean {
        if (pending) return false
        pending = true
        return true
    }

    /** Call when the flush runs, so the next event schedules a fresh one. */
    fun onFlush() {
        pending = false
    }
}
