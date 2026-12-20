/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at http://mozilla.org/MPL/2.0/. */
package app.akibrowser.android.data

import org.junit.Assert.assertEquals
import org.junit.Test

class WriteCoalescerTest {
    /** A burst of events schedules exactly one write (B14). */
    @Test
    fun aBurstSchedulesOneWrite() {
        val c = WriteCoalescer()
        val scheduled = (1..500).count { c.onEvent() }
        assertEquals(1, scheduled)
    }

    /** After the flush runs, the next burst schedules its own write. */
    @Test
    fun theNextBurstAfterAFlushSchedulesAgain() {
        val c = WriteCoalescer()
        assertEquals(1, (1..10).count { c.onEvent() })
        c.onFlush()
        assertEquals(1, (1..10).count { c.onEvent() })
    }
}
