/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at http://mozilla.org/MPL/2.0/. */
package app.akibrowser.android.ui

// The home screen's small, testable decisions. Nothing here touches Android or
// Compose, so plain JVM unit tests cover it
// (app/src/test/.../ui/HomeLogicTest.kt).

/**
 * The home screen's shortcut sites: the most recent distinct sites from history,
 * newest first, at most [limit]. One tile per host, so a site opened often isn't
 * repeated, and no hard-coded defaults — an empty history shows no shortcuts.
 * Takes the history URLs newest-first and returns the URLs to show, in order.
 */
fun homeShortcuts(historyUrls: List<String>, limit: Int = 6): List<String> {
    val seen = HashSet<String>()
    val out = ArrayList<String>()
    for (url in historyUrls) {
        val host = shortcutHost(url)
        if (host.isEmpty() || !seen.add(host)) continue
        out.add(url)
        if (out.size >= limit) break
    }
    return out
}

/** The bare host of a URL — no scheme, no "www.", no path — lowercased, or "". */
fun shortcutHost(url: String): String {
    val afterScheme = url.substringAfter("://", url)
    val host = afterScheme.substringBefore('/').substringBefore('?').substringBefore('#').trim().lowercase()
    return host.removePrefix("www.")
}
