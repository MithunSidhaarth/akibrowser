/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at http://mozilla.org/MPL/2.0/. */

/**
 * Pure data model for the Aki v2 curated customization picker.
 *
 * Scope: docs/upgrade/research/v2/customization.md (CEO-approved) — curated
 * presets, ~a dozen dials in four groups, each with a reset, contrast-safe,
 * presets over free sliders, no custom CSS/JS.
 *
 * This file is pure data + validation (no chrome/Services imports) so it can
 * be unit-tested with `node --test`. The Settings pane reads it to build the
 * UI; applying/resetting prefs lives in the (build-only) controller.
 *
 * VERIFIED: every `pref` below exists in prefs/zen/*.yaml (aki.density is new,
 * shipped in prefs/zen/aki-density.yaml by this change). UNVERIFIED until a
 * build: each pref's runtime effect, the enum value semantics (scheme ints,
 * density/radius tokens), and the preset VALUES — those are proposed and
 * pending the Designer's v2-customize.html.
 */

export const GROUPS = ["colour", "layout", "shape", "startpage"];

// Six pre-vetted accent swatches (already AA-safe on both light and dark
// chrome, per the Designer's design/contrast.md). A free "custom" colour needs
// the Designer's contrast clamp and is deliberately a follow-up, so the picker
// stays contrast-safe without shipping an unverified clamp here.
export const ACCENTS = [
  "#ff7eb0", // dawn pink (brand)
  "#8d7bff", // violet
  "#59d0ff", // cool blue
  "#53c08a", // green
  "#ffb020", // amber
  "#ff6a5a", // coral
];

// Each dial maps to exactly one primary pref (`pref`); `also` lists sibling
// prefs kept in step with it. `kind` tells the UI what control to draw.
export const DIALS = [
  { id: "accent", group: "colour", kind: "swatch", pref: "zen.theme.accent-color" },
  { id: "scheme", group: "colour", kind: "enum", pref: "zen.view.window.scheme" },
  { id: "blur", group: "colour", kind: "bool", pref: "zen.theme.acrylic-sidebar", also: ["zen.theme.acrylic-urlbar"] },
  { id: "layout", group: "layout", kind: "bool", pref: "zen.view.sidebar-expanded" },
  { id: "toolbar", group: "layout", kind: "bool", pref: "zen.view.use-single-toolbar" },
  { id: "controls", group: "layout", kind: "enum", pref: "zen.view.hide-window-controls", also: ["zen.view.experimental-force-window-controls-left"] },
  { id: "density", group: "shape", kind: "enum", pref: "aki.density" },
  { id: "radius", group: "shape", kind: "enum", pref: "zen.theme.border-radius" },
  { id: "startTheme", group: "startpage", kind: "enum", pref: "aki.newtab.theme" },
];

// Proposed preset bundles (dialId -> value). A preset sets only the dials
// listed; anything omitted is left at the user's current value. Values are
// PROPOSED, pending the Designer's v2-customize.html.
export const PRESETS = {
  quiet: { accent: "#ff7eb0", blur: false, layout: false, toolbar: true, density: "default", radius: "10" },
  focus: { blur: false, layout: false, toolbar: true, density: "compact", radius: "6" },
  roomy: { layout: true, toolbar: false, density: "roomy", radius: "14" },
  "high-contrast": { accent: "#59d0ff", blur: false, density: "default", radius: "6" },
};

export const PRESET_IDS = Object.keys(PRESETS);

/** Every pref a dial touches (primary + siblings), de-duplicated. */
export function dialPrefs(dial) {
  return [dial.pref, ...(dial.also || [])];
}

/** The dial with this id, or undefined. */
export function dial(id) {
  return DIALS.find(d => d.id === id);
}

/**
 * Validate a preset: every key must be a known dial id. Returns the list of
 * unknown ids (empty when the preset is valid).
 */
export function unknownDialsIn(preset) {
  const ids = new Set(DIALS.map(d => d.id));
  return Object.keys(preset).filter(id => !ids.has(id));
}
