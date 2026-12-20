/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at http://mozilla.org/MPL/2.0/. */
package app.akibrowser.android.ui

import org.junit.Assert.assertEquals
import org.junit.Test

class HomeLogicTest {
    @Test
    fun oneTilePerSiteNewestFirst() {
        val h = listOf(
            "https://github.com/a", "https://www.github.com/b", "https://mdn.dev/x",
            "https://github.com/c", "https://python.org/",
        )
        assertEquals(listOf("https://github.com/a", "https://mdn.dev/x", "https://python.org/"), homeShortcuts(h))
    }

    @Test
    fun capsAtTheLimit() {
        val h = (1..10).map { "https://site$it.com/" }
        assertEquals(6, homeShortcuts(h).size)
        assertEquals(2, homeShortcuts(h, limit = 2).size)
    }

    @Test
    fun emptyHistoryMeansNoShortcutsNotDefaults() {
        assertEquals(emptyList<String>(), homeShortcuts(emptyList()))
    }

    @Test
    fun hostIsBareAndLowercased() {
        assertEquals("github.com", shortcutHost("https://WWW.GitHub.com/x?y#z"))
        assertEquals("", shortcutHost(""))
    }
}
