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

/** Human label, e.g. "1.2 GB" or "320 MB". */
export function formatSaved(mb) {
  mb = Math.max(0, Math.round(mb) || 0);
  return mb >= 1024 ? `${(mb / 1024).toFixed(1)} GB` : `${mb} MB`;
}
