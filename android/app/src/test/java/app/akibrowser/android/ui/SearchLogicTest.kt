/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at http://mozilla.org/MPL/2.0/. */
package app.akibrowser.android.ui

import org.junit.Assert.assertFalse
import org.junit.Assert.assertTrue
import org.junit.Test

class SearchLogicTest {
    // A normal query in a normal tab, everything enabled: suggestions are fetched.
    private fun base(inPrivate: Boolean = false) = shouldFetchSuggestions(
        query = "news", inPrivate = inPrivate, suggestionsOn = true,
        hasApi = true, isEditingCurrentUrl = false, looksLikeUrl = false,
    )

    @Test
    fun suggestionsFetchedForANormalQuery() {
        assertTrue(base())
    }

    @Test
    fun aPrivateTabNeverFetchesSuggestions() {
        // The privacy rule: no keystrokes leave the device from a private tab.
        assertFalse(base(inPrivate = true))
    }

    @Test
    fun theOrdinaryGatesStillApply() {
        fun q(
            query: String = "news", on: Boolean = true, api: Boolean = true,
            editingUrl: Boolean = false, url: Boolean = false,
        ) = shouldFetchSuggestions(query, false, on, api, editingUrl, url)

        assertFalse(q(query = "n"))        // too short
        assertFalse(q(on = false))         // feature off
        assertFalse(q(api = false))        // engine has no suggestions endpoint
        assertFalse(q(editingUrl = true))  // just the current page's own URL
        assertFalse(q(url = true))         // typing a plain address
    }
}
