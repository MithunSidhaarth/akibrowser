/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at http://mozilla.org/MPL/2.0/. */

// The shipped copy lives with the Sleep Saver so the browser can load it from
// chrome://; re-exported here so the Node tests keep one source of truth.
export * from "../../src/aki/sleep-saver/aki-sleep-stats.mjs";
