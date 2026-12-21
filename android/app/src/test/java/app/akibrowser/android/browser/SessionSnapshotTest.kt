/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at http://mozilla.org/MPL/2.0/. */
package app.akibrowser.android.browser

import org.junit.Assert.assertEquals
import org.junit.Test

class SessionSnapshotTest {
    @Test
    fun roundTrips() {
        val tabs = listOf(
            TabRef("https://a.com/x", "Work"),
            TabRef("http://b.org", "Home"),
        )
        assertEquals(tabs, SessionSnapshot.decode(SessionSnapshot.encode(tabs)))
    }

    @Test
    fun dropsNonWebAndBlank() {
        val tabs = listOf(
            TabRef("https://a.com", "Work"),
            TabRef("about:blank", "Work"),
            TabRef("", "Home"),
            TabRef("file:///sd/x", "Home"),
        )
        assertEquals(listOf(TabRef("https://a.com", "Work")), SessionSnapshot.decode(SessionSnapshot.encode(tabs)))
    }

    @Test
    fun emptyStringIsEmptyList() {
        assertEquals(emptyList<TabRef>(), SessionSnapshot.decode(""))
    }

    @Test
    fun capsAtFifty() {
        val tabs = (1..80).map { TabRef("https://s$it.com", "Work") }
        assertEquals(50, SessionSnapshot.decode(SessionSnapshot.encode(tabs)).size)
    }

    @Test
    fun urlWithSpaceCharactersSurvives() {
        // A URL may hold a query; it must not be split on its own content.
        val tabs = listOf(TabRef("https://a.com/s?q=one+two&r=3", "Job"))
        assertEquals(tabs, SessionSnapshot.decode(SessionSnapshot.encode(tabs)))
    }

    @Test
    fun junkLinesAreSkipped() {
        // No field separator, or nothing after it -> not a tab.
        assertEquals(emptyList<TabRef>(), SessionSnapshot.decode("no-tab-here\nWork\t"))
    }
}
