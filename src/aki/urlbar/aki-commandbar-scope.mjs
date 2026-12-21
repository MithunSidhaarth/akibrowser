/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at http://mozilla.org/MPL/2.0/. */

/**
 * Pure helpers for the Aki command bar's space scope (design:
 * features/commandbar.html, "Scoped to your space"). No browser globals, so
 * the ordering and the Tab-cycles-scope rule are unit-testable; the urlbar
 * provider and the chip controller reuse them.
 *
 * Scopes: "space" (this space, the default), "all" (every space), "history"
 * (no open tabs, history and search only). Scope only narrows tab and history
 * results; it never hides the search row (that rule lives in the provider).
 */

export const SCOPES = ["space", "all", "history"];

/** The next scope when Tab is pressed; wraps space -> all -> history -> space. */
export function nextScope(scope) {
  const i = SCOPES.indexOf(scope);
  // i is -1 for an unknown scope, so (i+1+len) is always >= len-? and the
  // modulo always lands on a valid 0..len-1 index (unknown -> "space").
  return SCOPES[(i + 1 + SCOPES.length) % SCOPES.length];
}

/** A stored scope value, or "space" for anything unknown (e.g. a removed id). */
export function normalizeScope(scope) {
  return SCOPES.includes(scope) ? scope : "space";
}

/** True when open tabs should appear at all (every scope but "history"). */
export function showsTabs(scope) {
  return normalizeScope(scope) !== "history";
}

/**
 * Order open tabs for a scope. Current-space tabs (and essentials, which
 * belong to every space) always come first; other-space tabs follow only when
 * the scope is "all". "history" yields none. Input order is otherwise kept.
 *
 * @param {Array<{space?: string, essential?: boolean}>} tabs
 * @param {string} activeSpace  the current space's id
 * @param {string} scope        space | all | history
 */
export function scopeTabs(tabs, activeSpace, scope) {
  scope = normalizeScope(scope);
  if (scope === "history") {
    return [];
  }
  const mine = [];
  const others = [];
  for (const tab of tabs || []) {
    if (tab.essential || tab.space === activeSpace) {
      mine.push(tab);
    } else if (scope === "all") {
      others.push(tab);
    }
  }
  return mine.concat(others);
}

/**
 * Whether the scope chips are shown at all. Hidden on a near-empty first run:
 * fewer than 5 history entries and no other open tabs (design: First run).
 */
export function showsChips({ historyCount = 0, otherTabCount = 0 } = {}) {
  return historyCount >= 5 || otherTabCount > 0;
}
