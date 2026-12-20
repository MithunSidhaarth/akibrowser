/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at http://mozilla.org/MPL/2.0/. */
package app.akibrowser.android.ui

import org.junit.Assert.assertFalse
import org.junit.Assert.assertTrue
import org.junit.Test

class PrivacyLogicTest {
    @Test
    fun secureWhenAnythingPrivateIsOnScreen() {
        assertTrue(secureWindowNeeded(currentPrivate = true, peekPrivate = false, tabsOverlayOpen = false, anyPrivateTab = false))
        assertTrue(secureWindowNeeded(currentPrivate = false, peekPrivate = true, tabsOverlayOpen = false, anyPrivateTab = false))
        assertTrue(secureWindowNeeded(currentPrivate = false, peekPrivate = false, tabsOverlayOpen = true, anyPrivateTab = true))
    }

    @Test
    fun notSecureWhenNothingPrivateShows() {
        assertFalse(secureWindowNeeded(currentPrivate = false, peekPrivate = false, tabsOverlayOpen = false, anyPrivateTab = true))
        assertFalse(secureWindowNeeded(currentPrivate = false, peekPrivate = false, tabsOverlayOpen = true, anyPrivateTab = false))
        assertFalse(secureWindowNeeded(currentPrivate = false, peekPrivate = false, tabsOverlayOpen = false, anyPrivateTab = false))
    }
}
