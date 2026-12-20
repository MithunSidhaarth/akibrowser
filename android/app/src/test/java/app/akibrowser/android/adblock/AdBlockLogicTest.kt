/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at http://mozilla.org/MPL/2.0/. */
package app.akibrowser.android.adblock

import org.junit.Assert.assertEquals
import org.junit.Assert.assertFalse
import org.junit.Assert.assertNull
import org.junit.Assert.assertTrue
import org.junit.Test

class AdBlockLogicTest {
    private val hour = 60L * 60 * 1000
    private val now = 1_800_000_000_000L

    @Test
    fun updateIsDueWhenNeverChecked() {
        assertTrue(updateDue(lastCheck = 0L, now = now))
    }

    @Test
    fun updateWaitsTwelveHoursBetweenChecks() {
        assertFalse(updateDue(lastCheck = now - 11 * hour, now = now))
        assertTrue(updateDue(lastCheck = now - 12 * hour, now = now))
        assertTrue(updateDue(lastCheck = now - 30 * hour, now = now))
    }

    @Test
    fun updateIsDueWhenTheClockWentBack() {
        assertTrue(updateDue(lastCheck = now + hour, now = now))
    }

    @Test
    fun gateHoldsLoadsUntilOpenThenRunsThemOldestFirst() {
        val gate = ReadyGate()
        val ran = mutableListOf<Int>()
        gate.whenOpen { ran += 1 }
        gate.whenOpen { ran += 2 }
        assertEquals(emptyList<Int>(), ran)
        assertFalse(gate.isOpen)

        gate.open()
        assertEquals(listOf(1, 2), ran)
        assertTrue(gate.isOpen)
    }

    @Test
    fun gateRunsAtOnceOnceOpen() {
        val gate = ReadyGate()
        gate.open()
        var ran = false
        gate.whenOpen { ran = true }
        assertTrue(ran)
    }

    @Test
    fun openingTwiceRunsNothingTwice() {
        // The timeout opens the gate, then a late "uBlock Origin is on" opens it again.
        val gate = ReadyGate()
        var runs = 0
        gate.whenOpen { runs++ }
        gate.open()
        gate.blockerReady()
        assertEquals(1, runs)
    }

    @Test
    fun blockerReadyInTimeNeedsNoReload() {
        val gate = ReadyGate()
        var runs = 0
        gate.whenOpen { runs++ }
        assertFalse(gate.blockerReady())
        assertEquals(1, runs)
        assertTrue(gate.isOpen)
    }

    @Test
    fun blockerReadyAfterTheTimeoutAsksForOneReload() {
        val gate = ReadyGate()
        gate.open() // gave up waiting: pages may load unfiltered from here
        assertTrue(gate.blockerReady())
        assertFalse(gate.blockerReady()) // only once
    }

    @Test
    fun aTimeoutAfterTheBlockerIsReadyChangesNothing() {
        val gate = ReadyGate()
        var runs = 0
        gate.whenOpen { runs++ }
        assertFalse(gate.blockerReady())
        gate.open() // the 6 s timer still fires later
        assertEquals(1, runs)
        assertFalse(gate.blockerReady())
    }

    @Test
    fun lateReloadNoteSaysWhatHappened() {
        assertNull(lateReloadNote(0))
        assertEquals("uBlock Origin was still starting, so Aki reloaded this page.", lateReloadNote(1))
        assertEquals("uBlock Origin was still starting, so Aki reloaded 3 pages.", lateReloadNote(3))
    }

    @Test
    fun theTrackerTotalNamesItsSourceAndPluralisesAndNeverClaimsRequests() {
        assertEquals("Aki's built-in protection has not blocked any trackers yet.", trackerTotalLine(0))
        assertEquals("Aki's built-in protection has blocked 1 tracker so far.", trackerTotalLine(1))
        assertEquals("Aki's built-in protection has blocked 1204 trackers so far.", trackerTotalLine(1204))
    }

    @Test
    fun aLoadQueuedWhileOpeningStillRuns() {
        val gate = ReadyGate()
        val ran = mutableListOf<String>()
        gate.whenOpen { ran += "first"; gate.whenOpen { ran += "queued while opening" } }
        gate.open()
        assertEquals(listOf("first", "queued while opening"), ran)
    }

    @Test
    fun labelsSayOnlyWhatIsTrue() {
        assertEquals("uBlock Origin is starting", AdBlockStatus.Starting.label())
        assertEquals("uBlock Origin 1.77.4 is on", AdBlockStatus.On("1.77.4", privateTabs = true).label())
        assertEquals("uBlock Origin isn't running: couldn't install", AdBlockStatus.Off("couldn't install").label())
    }

    @Test
    fun theLabelSaysSoWhenItIsNotOnInPrivateTabs() {
        assertEquals("uBlock Origin 1.77.4 is on, but not in private tabs", AdBlockStatus.On("1.77.4", privateTabs = false).label())
    }

    @Test
    fun missingInPrivateIsOnlyTrueWhenOnButNotPrivate() {
        assertTrue(uboMissingInPrivateTabs(AdBlockStatus.On("1.77.4", privateTabs = false)))
        assertFalse(uboMissingInPrivateTabs(AdBlockStatus.On("1.77.4", privateTabs = true)))
        assertFalse(uboMissingInPrivateTabs(AdBlockStatus.Starting))
        assertFalse(uboMissingInPrivateTabs(AdBlockStatus.Off("couldn't install")))
    }

    @Test
    fun onlyRealWebPagesAreReloadedLate() {
        assertTrue(needsLateReload("http://example.com"))
        assertTrue(needsLateReload("https://example.com/path"))
        assertFalse(needsLateReload(""))
        assertFalse(needsLateReload("about:blank"))
        assertFalse(needsLateReload("data:text/html,x"))
        assertFalse(needsLateReload("httpx://example.com"))
    }

    @Test
    fun onlyPrivateWebPagesAreRefilteredAfterRetry() {
        assertTrue(needsPrivateRefilter(private = true, url = "https://example.com"))
        assertFalse(needsPrivateRefilter(private = false, url = "https://example.com")) // normal tab was already filtered
        assertFalse(needsPrivateRefilter(private = true, url = "about:blank")) // nothing loaded yet
        assertFalse(needsPrivateRefilter(private = true, url = ""))
    }

    @Test
    fun anEmptyShieldNeverClaimsThePageWasClean() {
        // B15: uBO may have blocked 40 ads here; the app only sees Gecko's count.
        val s = shieldSummary(blockedRequests = 0, host = "news.example")
        assertEquals("Aki's built-in protection blocked no trackers on this page.", s)
        assertFalse(s.contains("nothing", ignoreCase = true))
        assertFalse(s.contains("follow you"))
    }

    @Test
    fun shieldCountsWithTheRightPlural() {
        assertEquals("Aki's built-in protection blocked 1 tracker on news.example.", shieldSummary(1, "news.example"))
        assertEquals("Aki's built-in protection blocked 12 trackers on news.example.", shieldSummary(12, "news.example"))
    }

    @Test
    fun shieldWithoutAHostSaysThisPage() {
        assertEquals("Aki's built-in protection blocked 3 trackers on this page.", shieldSummary(3, ""))
    }

    @Test
    fun adNoteSaysUboBlocksArentInTheCount() {
        assertEquals("uBlock Origin 1.77.4 is on. The ads it blocks aren't counted above.", shieldAdNote(AdBlockStatus.On("1.77.4", privateTabs = true)))
        assertEquals("uBlock Origin is starting.", shieldAdNote(AdBlockStatus.Starting))
        assertEquals(
            "uBlock Origin isn't running: couldn't turn on. Only Aki's built-in protection is on.",
            shieldAdNote(AdBlockStatus.Off("couldn't turn on")),
        )
    }
}
