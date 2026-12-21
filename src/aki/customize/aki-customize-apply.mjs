/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at http://mozilla.org/MPL/2.0/. */

/**
 * Pure apply/reset/diff logic for the v2 customization picker.
 *
 * Turns a dial choice into the exact pref writes, expands a preset to its
 * writes, and computes which dials differ from the active preset (the
 * "edited" state). No Services/chrome here, so it unit-tests; the controller
 * executes the returned writes and applies tokens live (build-only).
 *
 * Reset semantics (per v2-customize.html): a per-dial Reset returns that dial
 * to the ACTIVE PRESET's value (not the Gecko default); "Reset all" applies
 * the Quiet preset. So reset is just re-applying a preset value — see
 * resetWrites / presetWrites.
 */

import { DIALS, ACCENTS, PRESETS, DEFAULT_PRESET, dial, dialPrefs } from "./aki-customize-model.mjs";

function boolish(v) {
  return v === true || v === "true" || v === "on";
}

/**
 * The pref writes for selecting `optionId` on `dialId`. Returns an array of
 * { pref, value }. Throws on an unknown dial or option so a typo can't quietly
 * write nothing.
 */
export function writesFor(dialId, optionId) {
  const d = dial(dialId);
  if (!d) {
    throw new Error(`unknown dial: ${dialId}`);
  }
  if (d.kind === "bool") {
    const on = boolish(optionId);
    return dialPrefs(d).map(pref => ({ pref, value: on }));
  }
  if (d.kind === "swatch") {
    const a = ACCENTS.find(x => x.id === optionId);
    if (!a) {
      throw new Error(`unknown accent: ${optionId}`);
    }
    return [{ pref: d.pref, value: a.fill }];
  }
  // enum
  const o = (d.options || []).find(x => x.id === optionId);
  if (!o) {
    throw new Error(`unknown option ${optionId} for dial ${dialId}`);
  }
  if (d.id === "windowDots") {
    return [
      { pref: d.pref, value: o.hide },
      { pref: d.also[0], value: o.left },
    ];
  }
  if (d.id === "sidebar") {
    // zen.view.sidebar-expanded is the real state; mirror it to aki.sidebar.mode
    // so a future "Auto" has a home. Expanded => true, Rail => false.
    return [
      { pref: d.pref, value: o.id },
      { pref: d.also[0], value: o.id === "expanded" },
    ];
  }
  // single-pref enum carrying `value` (theme / corners)
  return [{ pref: d.pref, value: "value" in o ? o.value : o.id }];
}

/**
 * A valid preset id: the stored one if it's a real preset, else the default.
 * Pref values are untrusted (hand-edited about:config, a renamed preset on
 * upgrade, a downgrade), so the controller MUST route the stored pref through
 * this before passing it to anything that throws on an unknown preset —
 * otherwise an unknown id throws in the synchronous watchPrefs callback and
 * blanks the whole Settings window.
 */
export function normalizePreset(id) {
  return Object.hasOwn(PRESETS, id) ? id : DEFAULT_PRESET;
}

/** All pref writes for a preset (flattened, in dial order). */
export function presetWrites(presetId) {
  const preset = PRESETS[presetId];
  if (!preset) {
    throw new Error(`unknown preset: ${presetId}`);
  }
  const writes = [];
  for (const d of DIALS) {
    if (d.id in preset) {
      writes.push(...writesFor(d.id, preset[d.id]));
    }
  }
  return writes;
}

/** Writes to reset one dial to the active preset's value for it. */
export function resetWrites(presetId, dialId) {
  const preset = PRESETS[presetId];
  if (!preset || !(dialId in preset)) {
    return []; // a dial the preset doesn't set (e.g. windowDots) has no reset
  }
  return writesFor(dialId, preset[dialId]);
}

/** Writes for "Reset all" — back to the default (Quiet) preset. */
export function resetAllWrites() {
  return presetWrites(DEFAULT_PRESET);
}

/**
 * Dial ids whose current selection differs from the active preset. `current`
 * is a { dialId: optionId } map of what the user has now. Only dials the
 * preset sets are compared (Window dots is never part of a preset).
 */
export function editedDials(presetId, current) {
  const preset = PRESETS[presetId];
  if (!preset) {
    throw new Error(`unknown preset: ${presetId}`);
  }
  return Object.keys(preset).filter(
    id => id in current && current[id] !== preset[id]
  );
}

/** How many dials differ from the active preset (for the "edited: N" label). */
export function countEdited(presetId, current) {
  return editedDials(presetId, current).length;
}

/**
 * The option id currently selected for a dial, read from live prefs. `get` is
 * a function pref-name -> value (the controller passes a Services.prefs reader
 * of the right type). Returns null when the prefs don't match any option (e.g.
 * a custom accent, or an experimental pref in an unexpected state) so the UI
 * can show "no preset option selected" rather than a wrong one. Inverse of
 * writesFor.
 */
export function optionFromPrefs(dialId, get) {
  const d = dial(dialId);
  if (!d) {
    throw new Error(`unknown dial: ${dialId}`);
  }
  if (d.kind === "bool") {
    return !!get(d.pref);
  }
  if (d.kind === "swatch") {
    const fill = get(d.pref);
    const a = ACCENTS.find(x => x.fill === fill);
    return a ? a.id : null;
  }
  if (d.id === "windowDots") {
    const hide = !!get(d.pref);
    const left = !!get(d.also[0]);
    const o = d.options.find(x => x.hide === hide && x.left === left);
    return o ? o.id : null;
  }
  if (d.id === "sidebar") {
    // Read the live Zen state, not the aki.sidebar.mode mirror, so a direct
    // Zen sidebar toggle (expand/collapse) isn't shown stale here. #13
    return get(d.also[0]) ? "expanded" : "rail";
  }
  const val = get(d.pref);
  const o = d.options.find(x => ("value" in x ? x.value : x.id) === val);
  return o ? o.id : null;
}
