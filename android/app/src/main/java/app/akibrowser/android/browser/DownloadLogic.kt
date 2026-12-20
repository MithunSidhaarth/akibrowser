/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at http://mozilla.org/MPL/2.0/. */
package app.akibrowser.android.browser

import java.net.URLDecoder

// The name to save a download under. Nothing here touches Android, so plain JVM
// unit tests cover it (app/src/test/.../browser/DownloadLogicTest.kt).

/**
 * The file name for a download (item 3). Prefers the server's own name from the
 * Content-Disposition header (both `filename="x"` and the encoded `filename*=`
 * form), then the last segment of the URL, then a plain "download". The result
 * is always a bare name: any path separators a header or URL tried to sneak in
 * are stripped, so a download can never be written outside the downloads folder.
 */
fun downloadFileName(contentDisposition: String?, url: String): String {
    val fromHeader = contentDisposition?.let { parseDispositionName(it) }
    val name = fromHeader?.takeIf { it.isNotBlank() }
        ?: urlFileName(url)
    return sanitizeFileName(name)
}

/** Pulls a file name out of a Content-Disposition header, or null if it has none. */
private fun parseDispositionName(header: String): String? {
    // RFC 5987 encoded form wins: filename*=UTF-8''my%20file.pdf
    Regex("""filename\*\s*=\s*(?:UTF-8|utf-8)''([^;]+)""").find(header)?.let { m ->
        return runCatching { URLDecoder.decode(m.groupValues[1].trim(), "UTF-8") }.getOrNull()
    }
    // Plain form: filename="my file.pdf" or filename=myfile.pdf
    Regex("""filename\s*=\s*"([^"]*)"""").find(header)?.let { return it.groupValues[1].trim() }
    Regex("""filename\s*=\s*([^;]+)""").find(header)?.let { return it.groupValues[1].trim() }
    return null
}

/** The last path segment of a URL, URL-decoded, or "" when the URL is just a host. */
private fun urlFileName(url: String): String {
    val noQuery = url.substringBefore('?').substringBefore('#')
    val afterScheme = noQuery.substringAfter("://", noQuery)
    val slash = afterScheme.indexOf('/')
    if (slash < 0) return "" // host only, no path to name a file from
    val last = afterScheme.substring(slash).trimEnd('/').substringAfterLast('/', "")
    return runCatching { URLDecoder.decode(last, "UTF-8") }.getOrNull() ?: last
}

/** Strips path separators and control characters; falls back to "download". */
private fun sanitizeFileName(name: String): String {
    val cleaned = name.trim()
        .replace('\\', '_')
        .replace('/', '_')
        .filter { it.code >= 0x20 }
        .trim()
    return cleaned.ifBlank { "download" }
}
