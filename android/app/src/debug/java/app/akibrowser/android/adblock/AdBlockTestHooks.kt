/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at http://mozilla.org/MPL/2.0/. */
package app.akibrowser.android.adblock

import app.akibrowser.android.BuildConfig

/**
 * Debug-only test hooks for the ad blocker. This file is in `src/debug`, so it
 * exists only in the debug build; `src/release` has a copy that returns nothing.
 * That is why `BuildConfig.GATE_TIMEOUT_MS_OVERRIDE` can be read here but never
 * reaches a release build (CI asserts it is absent).
 */
object AdBlockTestHooks {
    /**
     * How long the gate should wait for uBlock Origin, when a test set it with
     * `-PtestGateTimeoutMs`, or null to use the real [GATE_TIMEOUT_MS]. Lets the
     * smoke test force a late start (value 0) to check the reload path.
     */
    val gateTimeoutMsOverride: Long?
        get() = BuildConfig.GATE_TIMEOUT_MS_OVERRIDE.takeIf { it >= 0L }
}
