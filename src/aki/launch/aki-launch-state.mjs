/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at http://mozilla.org/MPL/2.0/. */

/**
 * Process-wide state for the launch animation. AkiLaunch.mjs imports this
 * WITHOUT { global: "current" }, so it is loaded once into the shared system
 * global and every browser window sees the same flag: only the first window
 * of an app session plays the animation.
 */

let claimed = false;

/** True the first time it is called in this process, false after. */
export function claimFirstWindow() {
  if (claimed) {
    return false;
  }
  claimed = true;
  return true;
}
