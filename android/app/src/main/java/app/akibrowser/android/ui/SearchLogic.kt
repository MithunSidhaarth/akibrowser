/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at http://mozilla.org/MPL/2.0/. */
package app.akibrowser.android.ui

/**
 * Whether to ask the search engine for live suggestions for [query]. Pure, so
 * the privacy rule is unit-tested (SearchLogicTest).
 *
 * The one that matters for privacy: [inPrivate] turns it off. A suggestion
 * request sends every keystroke to the search engine, which would leak what a
 * private tab is looking at. The rest are the ordinary gates: the feature is on,
 * the engine has a suggestions endpoint, the query is long enough, and it is not
 * just the current page's own URL or a plain address the user is typing.
 */
fun shouldFetchSuggestions(
    query: String,
    inPrivate: Boolean,
    suggestionsOn: Boolean,
    hasApi: Boolean,
    isEditingCurrentUrl: Boolean,
    looksLikeUrl: Boolean,
): Boolean =
    !inPrivate && suggestionsOn && hasApi && !isEditingCurrentUrl && !looksLikeUrl && query.length >= 2
