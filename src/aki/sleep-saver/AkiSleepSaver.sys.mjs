/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at http://mozilla.org/MPL/2.0/. */

/**
 * AkiSleepSaver — branded tab-unload ("sleep") micro-interaction + counter.
 *
 * STATUS: engine integration is UNBUILT/UNTESTED (the Firefox source is not in
 * this repo). The pure accounting logic is implemented and tested in
 * tools/aki/aki-sleep-stats.mjs; this module is the wire-up sketch.
 *
 * AkiBrowser already auto-unloads background tabs under memory pressure
 * (browser.tabs.unloadOnLowMemory, see prefs/zen/aki-features.yaml). This turns
 * that invisible event into a visible, branded one:
 *   - when a tab is discarded, mark it "resting" (a small dawn glyph via CSS),
 *   - estimate the MB freed and add it to a per-day counter,
 *   - expose the counter to the Dawn Start Page as window.AkiStats so it can
 *     show "N MB saved by sleeping tabs".
 *
 * Remaining work to make it real: register in ZenComponents.manifest / startup,
 * hook the actual TabBrowserDiscarded event, and read real process memory.
 */

import { estimateSavedMB, accumulate, formatSaved } from "resource://aki/aki-sleep-stats.mjs";

const PREF_STATE = "aki.sleep-saver.state"; // JSON {dayKey, mb, count}

export const AkiSleepSaver = {
  _state: null,

  init(window) {
    this._load();
    // TODO(engine): window.gBrowser.tabContainer.addEventListener(
    //   "TabBrowserDiscarded", (e) => this.onTabSlept(e.target), false);
    this._expose(window);
  },

  onTabSlept(tab) {
    // TODO(engine): get real RSS for the tab's process.
    const bytes = this._tabProcessBytes(tab);
    const addMB = estimateSavedMB(bytes);
    const today = new Date().toISOString().slice(0, 10);
    this._state = accumulate(this._state, addMB, today);
    this._save();
    tab?.setAttribute?.("aki-resting", "true"); // styled in aki-sleep-saver.css
  },

  summary() {
    const today = new Date().toISOString().slice(0, 10);
    const s = this._state && this._state.dayKey === today ? this._state : { mb: 0, count: 0 };
    return { megabytesSavedBySleep: s.mb, savedLabel: formatSaved(s.mb), tabsSlept: s.count };
  },

  _expose(window) {
    try { window.AkiStats = Object.assign(window.AkiStats || {}, this.summary()); } catch (_) {}
  },

  _tabProcessBytes(_tab) { return 0; /* TODO(engine) */ },

  _load() {
    try { this._state = JSON.parse(Services.prefs.getStringPref(PREF_STATE, "")) || null; }
    catch (_) { this._state = null; }
  },
  _save() {
    try { Services.prefs.setStringPref(PREF_STATE, JSON.stringify(this._state)); } catch (_) {}
  },
};
