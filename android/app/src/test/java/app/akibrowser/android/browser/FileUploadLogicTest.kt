/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at http://mozilla.org/MPL/2.0/. */
package app.akibrowser.android.browser

import org.junit.Assert.assertEquals
import org.junit.Test

class FileUploadLogicTest {
    private fun check(input: Array<String>?, type: String, extra: List<String>) {
        val (t, e) = fileChooserMimeSpec(input)
        assertEquals(type, t)
        assertEquals(extra, e.toList())
    }

    @Test
    fun noAcceptMeansAnyFile() {
        check(null, "*/*", emptyList())
        check(emptyArray(), "*/*", emptyList())
    }

    @Test
    fun oneMimeTypeIsUsedDirectly() {
        check(arrayOf("application/pdf"), "application/pdf", listOf("application/pdf"))
        check(arrayOf("image/*"), "image/*", listOf("image/*"))
    }

    @Test
    fun severalMimeTypesWidenToAnyWithTheListKept() {
        check(arrayOf("image/png", "image/jpeg"), "*/*", listOf("image/png", "image/jpeg"))
    }

    @Test
    fun bareExtensionsAreDroppedNotMatchedAsNothing() {
        // ".pdf" / ".docx" can't go in EXTRA_MIME_TYPES; falling back to any file
        // is better than a picker that matches nothing.
        check(arrayOf(".pdf"), "*/*", emptyList())
        check(arrayOf(".doc", ".docx"), "*/*", emptyList())
    }

    @Test
    fun mixedListKeepsOnlyRealMimeTypes() {
        check(arrayOf("", ".doc", "text/plain"), "text/plain", listOf("text/plain"))
    }
}
