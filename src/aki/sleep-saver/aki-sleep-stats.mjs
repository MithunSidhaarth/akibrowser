/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at http://mozilla.org/MPL/2.0/. */

/**
 * Pure helpers for AkiBrowser's Sleep Saver counter. No browser globals, so
 * they are unit-testable; AkiSleepSaver.sys.mjs reuses them.
 */

/** Rough memory a discarded (slept) tab frees, in MB, from its process RSS. */
export function estimateSavedMB(processBytes) {
  if (!Number.isFinite(processBytes) || processBytes <= 0) return 0;
  return Math.round(processBytes / (1024 * 1024));
}

/** Accumulate saved MB for "today", resetting when the date key changes. */
export function accumulate(state, addMB, todayKey) {
  const s = state && state.dayKey === todayKey ? { ...state } : { dayKey: todayKey, mb: 0, count: 0 };
  s.mb += Math.max(0, Math.round(addMB) || 0);
  s.count += 1;
  return s;
}

/**
 * Sleep Saver needs browser.tabs.unloadOnLowMemory=true to do anything (it only
 * reacts to the engine's TabBrowserDiscarded). Our default-pref value for it
 * (prefs/zen/aki-features.yaml) is overridden at runtime by an upstream default
 * — it reads false in real builds (verified over Marionette on build 5826f8f:
 * default branch false, no user value, not locked). So the feature re-asserts
 * it at window init. This decides whether to correct and warn.
 * We only warn in the genuine upstream-override case: if the user set the pref
 * to false themselves (hasUserValue), that is their choice, not a bug — stay
 * quiet. The default-branch re-assert still runs (harmless: a user value wins
 * over it).
 * @param {boolean} enabled       aki.sleep-saver.enabled
 * @param {boolean} unloadOn      effective browser.tabs.unloadOnLowMemory
 * @param {boolean} hasUserValue  user explicitly set browser.tabs.unloadOnLowMemory
 * @returns {{correct: boolean, warn: boolean}}
 */
export function unloadPrefCorrection(enabled, unloadOn, hasUserValue = false) {
  const needed = enabled === true && unloadOn !== true;
  return { correct: needed, warn: needed && !hasUserValue };
}

/** Human label, e.g. "1.2 GB" or "320 MB". */
export function formatSaved(mb) {
  mb = Math.max(0, Math.round(mb) || 0);
  return mb >= 1024 ? `${(mb / 1024).toFixed(1)} GB` : `${mb} MB`;
}

/** ms timestamp of 00:00 UTC on the same UTC date as `now`. */
export function utcDayStart(now) {
  const d = new Date(now);
  return Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate());
}

/**
 * Sum the "count" of tracking-database rows whose "type" is in `types`.
 * Rows are nsITrackingDBService results: row.getResultByName(column).
 */
export function sumTrackerRows(rows, types) {
  let n = 0;
  for (const row of rows || []) {
    if (types.includes(row.getResultByName("type"))) {
      n += row.getResultByName("count") || 0;
    }
  }
  return n;
}

/** The batch note: "1 tab is resting." / "3 tabs are resting." No MB: it cannot be measured. */
export function restingNote(n) {
  return n === 1 ? "1 tab is resting." : `${n} tabs are resting.`;
}
