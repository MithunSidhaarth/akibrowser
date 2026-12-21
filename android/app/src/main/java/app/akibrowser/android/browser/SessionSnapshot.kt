/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at http://mozilla.org/MPL/2.0/. */
package app.akibrowser.android.browser

/** One saved tab — just enough to reopen it. Private tabs are never saved. */
data class TabRef(val url: String, val space: String)

/**
 * Turns the open tabs into one string for SharedPreferences and back, for
 * URL-level session restore (no scroll, form or back/forward history — that is
 * the later GeckoSession.SessionState upgrade). Pure logic, so it is unit-tested
 * on the JVM. One line per tab: "space<TAB>url".
 */
object SessionSnapshot {
    /** Don't persist an unbounded number of tabs. */
    private const val MAX = 50
    private const val LINE = '\n'
    private const val FIELD = '\t'

    /** Only real web pages survive; blanks, about:blank and app pages are dropped. */
    private fun keep(url: String) = url.startsWith("http://") || url.startsWith("https://")

    fun encode(tabs: List<TabRef>): String =
        tabs.asSequence()
            .filter { keep(it.url) }
            .take(MAX)
            .joinToString(LINE.toString()) { "${clean(it.space)}$FIELD${clean(it.url)}" }

    fun decode(s: String): List<TabRef> =
        s.split(LINE)
            .mapNotNull { line ->
                val i = line.indexOf(FIELD)
                if (i <= 0 || i == line.length - 1) return@mapNotNull null
                val url = line.substring(i + 1)
                if (keep(url)) TabRef(url, line.substring(0, i)) else null
            }
            .take(MAX)

    /** Separators can't appear inside a field or a line would split wrong. */
    private fun clean(v: String) = v.replace(FIELD, ' ').replace(LINE, ' ')
}
