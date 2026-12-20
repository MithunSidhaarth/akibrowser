/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at http://mozilla.org/MPL/2.0/. */
package app.akibrowser.android.browser

import org.junit.Assert.assertEquals
import org.junit.Test

class DownloadLogicTest {
    @Test
    fun contentDispositionNameWins() {
        assertEquals("report.pdf", downloadFileName("attachment; filename=\"report.pdf\"", "https://x/y"))
        assertEquals("report.pdf", downloadFileName("attachment; filename=report.pdf", "https://x/y"))
    }

    @Test
    fun encodedDispositionNameIsDecoded() {
        assertEquals("my file.pdf", downloadFileName("attachment; filename*=UTF-8''my%20file.pdf", "https://x/y"))
    }

    @Test
    fun fallsBackToTheUrlName() {
        assertEquals("song.mp3", downloadFileName(null, "https://cdn.example.com/a/b/song.mp3?token=1"))
        assertEquals("a file.zip", downloadFileName(null, "https://x/a%20file.zip"))
    }

    @Test
    fun fallsBackToDownloadWhenNothingUsable() {
        assertEquals("download", downloadFileName(null, "https://example.com/"))
        assertEquals("download", downloadFileName("attachment", "https://example.com"))
    }

    @Test
    fun pathSeparatorsAreStrippedSoItStaysInTheFolder() {
        // A header trying to escape the downloads folder is defanged to a bare name.
        assertEquals("_etc_passwd", downloadFileName("filename=\"/etc/passwd\"", "https://x/y"))
        assertEquals(".._.._evil", downloadFileName("filename=\"..\\..\\evil\"", "https://x/y"))
    }
}
