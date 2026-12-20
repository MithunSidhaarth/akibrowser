/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at http://mozilla.org/MPL/2.0/. */
package app.akibrowser.android.adblock

/**
 * Release build of [AdBlockTestHooks]: no test hooks at all. The debug copy in
 * `src/release`'s sibling `src/debug` can force a late ad-block start; this one
 * never can, and it does not reference the debug-only BuildConfig field.
 */
object AdBlockTestHooks {
    val gateTimeoutMsOverride: Long? get() = null
}
