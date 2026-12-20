/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at http://mozilla.org/MPL/2.0/. */
package app.akibrowser.android.ui

/**
 * Whether the window should be marked secure (FLAG_SECURE) right now: true
 * whenever anything private could be on screen, so it is kept out of
 * screenshots, screen recording and the Recents thumbnail. Pure, so the rule is
 * unit-tested (PrivacyLogicTest).
 *
 * Private content is on screen when the open tab is private, a private link is
 * being peeked, or the tab switcher is open with at least one private tab in it.
 */
fun secureWindowNeeded(
    currentPrivate: Boolean,
    peekPrivate: Boolean,
    tabsOverlayOpen: Boolean,
    anyPrivateTab: Boolean,
): Boolean = currentPrivate || peekPrivate || (tabsOverlayOpen && anyPrivateTab)
