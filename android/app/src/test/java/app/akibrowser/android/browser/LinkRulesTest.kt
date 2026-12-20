/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at http://mozilla.org/MPL/2.0/. */
package app.akibrowser.android.browser

import org.junit.Assert.assertEquals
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

    // ---------- classifyExternal (B12) ----------

    @Test
    fun geckoInternalSchemesAreLeftToGecko() {
        listOf("about:config", "data:text/html,x", "blob:https://x/y", "javascript:alert(1)", "view-source:https://x")
            .forEach { assertEquals("<$it>", ExternalLink.Internal, classifyExternal(it)) }
    }

    @Test
    fun youtubeStaysInAki() {
        // Both the app scheme and a youtube intent with a web fallback resolve to an https page in Aki.
        assertEquals(
            ExternalLink.StayInAki("https://www.youtube.com/watch?v=dQw4w9WgXcQ"),
            classifyExternal("vnd.youtube:dQw4w9WgXcQ"),
        )
        assertEquals(
            ExternalLink.StayInAki("https://www.youtube.com/watch?v=abc123"),
            classifyExternal(
                "intent://www.youtube.com/watch?v=abc123#Intent;scheme=https;" +
                    "package=com.google.android.youtube;" +
                    "S.browser_fallback_url=https%3A%2F%2Fwww.youtube.com%2Fwatch%3Fv%3Dabc123;end",
            ),
        )
    }

    @Test
    fun intentWithANonWebFallbackIsRefused() {
        // A fallback that is itself another app link must never be opened.
        val r = classifyExternal(
            "intent://x/#Intent;scheme=evil;S.browser_fallback_url=whatsapp%3A%2F%2Fsend;end",
        )
        assertTrue("$r", r is ExternalLink.Refuse)
    }

    @Test
    fun intentTargetingADangerousSchemeIsRefused() {
        val r = classifyExternal("intent://x/#Intent;scheme=file;package=com.evil;end")
        assertTrue("$r", r is ExternalLink.Refuse)
    }

    @Test
    fun realAppLinksAskFirstNamingTheScheme() {
        assertEquals(ExternalLink.Confirm("tel", "+911234"), classifyExternal("tel:+911234"))
        assertEquals(ExternalLink.Confirm("mailto", "a@b.com"), classifyExternal("mailto:a@b.com"))
        // An intent without a fallback confirms, showing its real target scheme and host.
        assertEquals(
            ExternalLink.Confirm("zxing", "scan"),
            classifyExternal("intent://scan/#Intent;scheme=zxing;package=com.google.zxing.client.android;end"),
        )
    }

    @Test
    fun directLinksToFilesAndContentAreRefusedNotOffered() {
        for (u in listOf("file:///sdcard/a.pdf", "content://com.x/y", "jar:file:///a.jar!/b", "fido:/x")) {
            val r = classifyExternal(u)
            assertTrue("$r", r is ExternalLink.Refuse)
        }
    }
}
