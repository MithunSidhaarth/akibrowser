/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at http://mozilla.org/MPL/2.0/. */
package app.akibrowser.android.browser

// Which addresses go where. Nothing in this file touches Android or Gecko,
// so plain JVM unit tests cover it
// (app/src/test/java/app/akibrowser/android/browser/LinkRulesTest.kt).

/**
 * The one check every page load started by Aki's own code goes through (S5):
 * new tabs, Peek, search in the page's bar. Those addresses can come from other
 * apps, the widget, Hand-off or edited quick tabs, so only web pages and the
 * blank page pass. javascript:, file:, content:, intent:, data: and anything
 * else are refused.
 *
 * Deny by default: the scheme must be exactly http or https (any letter case)
 * after trimming spaces. An obfuscated scheme ("java\tscript:", a control
 * character in front) fails the check instead of slipping through.
 */
fun isLoadable(url: String): Boolean {
    val u = url.trim()
    if (u == "about:blank") return true
    val colon = u.indexOf(':')
    if (colon <= 0) return false
    val scheme = u.substring(0, colon).lowercase()
    return scheme == "http" || scheme == "https"
}
