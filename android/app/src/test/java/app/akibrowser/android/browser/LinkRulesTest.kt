/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at http://mozilla.org/MPL/2.0/. */
package app.akibrowser.android.browser

import org.junit.Assert.assertFalse
import org.junit.Assert.assertTrue
import org.junit.Test

class LinkRulesTest {
    @Test
    fun webPagesAndTheBlankPageLoad() {
        assertTrue(isLoadable("https://example.com/"))
        assertTrue(isLoadable("http://192.168.1.1/"))
        assertTrue(isLoadable("HTTPS://EXAMPLE.COM"))
        assertTrue(isLoadable("  https://example.com  "))
        assertTrue(isLoadable("about:blank")) // a new private tab starts here
    }

    @Test
    fun everythingElseIsRefused() {
        listOf(
            "javascript:alert(1)",
            "JavaScript:alert(1)",
            "  javascript:alert(1)",
            "file:///data/data/app.akibrowser.android/files/history-home.json",
            "content://com.android.contacts/contacts",
            "intent://scan/#Intent;scheme=zxing;package=com.google.zxing.client.android;end",
            "data:text/html,<script>alert(1)</script>",
            "about:config",
            "about:blank#x",
            "upi://pay?pa=shop@okaxis",
            "example.com", // typed text is turned into a URL before it gets here
            "",
            ":",
        ).forEach { assertFalse("should refuse <$it>", isLoadable(it)) }
    }

    @Test
    fun obfuscatedSchemesFailClosed() {
        // Browsers strip tabs and newlines from URLs, so these would run as javascript: there.
        assertFalse(isLoadable("java\tscript:alert(1)"))
        assertFalse(isLoadable("java\nscript:alert(1)"))
        assertFalse(isLoadable("\u0001javascript:alert(1)"))
        // Look-alikes of http are not http.
        assertFalse(isLoadable("httpx://example.com"))
        assertFalse(isLoadable("https-evil://example.com"))
    }
}
