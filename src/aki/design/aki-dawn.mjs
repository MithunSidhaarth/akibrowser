/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at http://mozilla.org/MPL/2.0/. */

/**
 * Dawn palette + time-of-day phases (design feature 1). Pure data and
 * functions, no browser globals, so tools/aki/tests can unit-test them.
 *
 * Phases follow the mockup's arc: 6 AM sunrise, noon, 6 PM dusk, midnight.
 */
export const DAWN_PHASES = {
  // chrome = the sidebar/chrome base: a near-paper surface with only a whisper
  // of the hour's accent, so Dawn reads as an accent, not a pink fill.
  morning: { chrome: "#f6efe9", panel: "#fffaf6", accent: "#ff9e7a", ink: "#5a3226", line: "#f2cdbd" },
  afternoon: { chrome: "#f5edf0", panel: "#fffafc", accent: "#ff7eb0", ink: "#5a2640", line: "#f1c9da" },
  dusk: { chrome: "#eceaf3", panel: "#fbfaff", accent: "#8d7bff", ink: "#2f2760", line: "#d3caf5" },
  night: { chrome: "#17131f", panel: "#211c2c", accent: "#8d7bff", ink: "#c9c0ff", line: "#342c45" },
};

/** Phase name for a local hour 0–23. */
export function dawnPhaseForHour(hour) {
  const h = ((Math.floor(Number(hour)) % 24) + 24) % 24;
  if (h >= 6 && h < 12) return "morning";
  if (h >= 12 && h < 17) return "afternoon";
  if (h >= 17 && h < 21) return "dusk";
  return "night";
}

/** Milliseconds from `date` until the next phase boundary (6, 12, 17, 21). */
export function msUntilNextPhase(date) {
  const bounds = [6, 12, 17, 21];
  const next = new Date(date.getTime());
  const h = date.getHours();
  const nextHour = bounds.find((b) => b > h);
  if (nextHour === undefined) {
    next.setDate(next.getDate() + 1);
    next.setHours(bounds[0], 0, 0, 0);
  } else {
    next.setHours(nextHour, 0, 0, 0);
  }
  return Math.max(1000, next.getTime() - date.getTime());
}
