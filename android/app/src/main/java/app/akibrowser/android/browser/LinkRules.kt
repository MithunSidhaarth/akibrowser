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

/**
 * What to do with a non-web address a page tried to open (B12). `onLoadRequest`
 * hands every scheme that isn't http(s) to [classifyExternal]; the result says
 * whether Gecko handles it, Aki loads a safe web equivalent itself, Aki asks
 * before leaving for another app, or Aki refuses. Aki never silently hands a
 * link to another app.
 */
sealed interface ExternalLink {
    /** A Gecko/web-internal scheme (about:, data:, blob:, javascript: ...): let Gecko handle or refuse it. */
    data object Internal : ExternalLink
    /** An app link with a safe web equivalent: load [httpsUrl] in Aki instead of leaving. */
    data class StayInAki(val httpsUrl: String) : ExternalLink
    /** A real external-app launch: ask first, showing [scheme] and [host]. */
    data class Confirm(val scheme: String, val host: String) : ExternalLink
    /** Refuse: a dangerous target, or an intent whose fallback is not a web page. [reason] is for the toast. */
    data class Refuse(val reason: String) : ExternalLink
}

/** Schemes Gecko owns; a top-level load of one is its business, not an app launch. */
private val INTERNAL_SCHEMES =
    setOf("about", "blob", "data", "javascript", "resource", "chrome", "moz-extension", "view-source")

/** Schemes an `intent:` must never be allowed to resolve to (R2-1/R3-3). */
private val INTENT_TARGET_DENY = setOf("jar", "file", "javascript", "data", "about", "content", "fido")

fun classifyExternal(url: String): ExternalLink {
    val u = url.trim()
    val colon = u.indexOf(':')
    if (colon <= 0) return ExternalLink.Refuse("no scheme")
    val scheme = u.substring(0, colon).lowercase()

    if (scheme in INTERNAL_SCHEMES) return ExternalLink.Internal
    // Never offer to launch these directly either, not only inside an intent: link.
    if (scheme in INTENT_TARGET_DENY) return ExternalLink.Refuse("$scheme link")

    // YouTube's own app scheme → the watch page, kept in Aki.
    if (scheme == "vnd.youtube") {
        val id = u.substringAfter(':').trimStart('/').substringBefore('?').substringBefore('&').trim()
        return if (id.isNotEmpty()) ExternalLink.StayInAki("https://www.youtube.com/watch?v=$id")
        else ExternalLink.Refuse("youtube link without a video id")
    }

    if (scheme == "intent") {
        val fields = u.substringAfter("#Intent;", "").split(';')
        val fallback = fields.firstOrNull { it.startsWith("S.browser_fallback_url=") }
            ?.substringAfter('=')
            ?.let { runCatching { java.net.URLDecoder.decode(it, "UTF-8") }.getOrNull() }
        if (fallback != null) {
            // The intent wanted to leave for an app but named a fallback. Only a
            // real web page is safe to follow; another intent:/custom scheme is
            // refused, never opened (this also keeps YouTube's links in Aki).
            return if (isLoadable(fallback)) ExternalLink.StayInAki(fallback)
            else ExternalLink.Refuse("intent fallback is not a web page")
        }
        val target = fields.firstOrNull { it.startsWith("scheme=") }?.substringAfter('=')?.lowercase().orEmpty()
        if (target in INTENT_TARGET_DENY) return ExternalLink.Refuse("intent targets $target")
        val host = u.substringAfter("intent://", "").substringBefore('/').substringBefore('#').ifBlank { "another app" }
        return ExternalLink.Confirm(target.ifEmpty { "intent" }, host)
    }

    // Any other non-web scheme is a real app launch: ask first, naming it.
    val host = u.substring(colon + 1).trimStart('/').substringBefore('?').substringBefore('/').ifBlank { "another app" }
    return ExternalLink.Confirm(scheme, host)
}
