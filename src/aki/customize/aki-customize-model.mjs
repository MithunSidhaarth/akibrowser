/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at http://mozilla.org/MPL/2.0/. */

/**
 * Pure data model for the Aki v2 curated customization picker.
 *
 * Source of truth: the Designer's mockup
 * docs/upgrade/design/features/v2-customize.html (groups, dials, preset
 * values, copy, accent ratios) + docs/upgrade/research/v2/customization.md
 * (which prefs exist). CEO scope: curated presets, nine dials in four groups,
 * each with a reset, contrast-safe, presets over sliders, no custom CSS/JS.
 *
 * This file is pure data + validation (no chrome/Services imports) so it can
 * be unit-tested with `node --test`. The Settings pane reads it to build the
 * UI; applying/resetting prefs lives in the (build-only) controller, and per
 * the v2 north star every dial change applies live (no Apply button, no
 * dialog, compositor-only motion, no timers).
 *
 * VERIFIED here: every pref a dial touches is declared in prefs/zen/*.yaml
 * (aki.density / aki.sidebar.mode / aki.ui-text-scale are new, shipped by this
 * change). UNVERIFIED until a build: each pref's runtime effect, the enum
 * value semantics (theme scheme ints are proposed), the accent contrast clamp,
 * and live-apply.
 */

export const GROUPS = ["look", "layout", "window", "text"];

export const GROUP_LABELS = {
  look: "Look",
  layout: "Layout",
  window: "Window",
  text: "Text",
};

// Six accents, pre-clamped to AA by the Designer (ratios computed against the
// token surfaces #ffffff light / #17151c dark — see v2-customize.html). `fill`
// is what zen.theme.accent-color is set to; `light`/`dark` are the adjusted
// text colours the theme should resolve to on each surface. A free custom
// colour is a planned later exception, through the same clamp.
export const ACCENTS = [
  { id: "coral", label: "Coral", fill: "#ff9e7a", light: "#a3654e", dark: "#ff9e7a", ratioLight: 4.64, ratioDark: 8.98 },
  { id: "pink", label: "Pink", fill: "#ff7eb0", light: "#b3587b", dark: "#ff7eb0", ratioLight: 4.57, ratioDark: 7.64 },
  { id: "violet", label: "Violet", fill: "#8d7bff", light: "#7465d1", dark: "#8d7bff", ratioLight: 4.64, ratioDark: 5.52 },
  { id: "cyan", label: "Cyan", fill: "#59d0ff", light: "#357d99", dark: "#59d0ff", ratioLight: 4.62, ratioDark: 10.25 },
  { id: "moss", label: "Moss", fill: "#6aa07a", light: "#558062", dark: "#6aa07a", ratioLight: 4.52, ratioDark: 5.97 },
  { id: "graphite", label: "Graphite", fill: "#4a4553", light: "#4a4553", dark: "#84818a", ratioLight: 9.26, ratioDark: 4.73 },
];

// Nine dials in four groups (v2-customize.html). `pref` is the primary backing
// pref; `also` are siblings kept in step. `options` lists the stored values
// for enum/segmented dials in display order; bool dials omit it.
//
// Build-only value semantics are flagged inline. Theme scheme ints are
// PROPOSED (system=2 matches the current pref default; light/dark to confirm).
export const DIALS = [
  {
    id: "theme", group: "look", kind: "enum", pref: "zen.view.window.scheme",
    options: [
      { id: "system", label: "System", value: 2 },
      { id: "light", label: "Light", value: 0 }, // value build-only, to confirm
      { id: "dark", label: "Dark", value: 1 }, // value build-only, to confirm
    ],
  },
  {
    id: "accent", group: "look", kind: "swatch", pref: "zen.theme.accent-color",
    // options are ACCENTS; the stored value is the accent `fill`.
  },
  {
    id: "sidebar", group: "layout", kind: "enum", pref: "aki.sidebar.mode",
    also: ["zen.view.sidebar-expanded"],
    options: [
      { id: "auto", label: "Auto" }, // responsive: folds to the rail under 1440 px (new, build-only)
      { id: "rail", label: "Rail" },
      { id: "expanded", label: "Expanded" },
    ],
  },
  {
    id: "density", group: "layout", kind: "enum", pref: "aki.density",
    options: [
      { id: "compact", label: "Compact", row: 32 },
      { id: "comfortable", label: "Comfortable", row: 40 },
      { id: "roomy", label: "Roomy", row: 48 },
    ],
  },
  {
    id: "compact", group: "layout", kind: "bool",
    pref: "zen.view.compact.hide-tabbar", also: ["zen.view.compact.hide-toolbar"],
    // "Compact mode" is on when both hide-tabbar and hide-toolbar are true
    // (ZenCompactMode.mjs). Off clears both.
  },
  {
    id: "windowDots", group: "window", kind: "enum",
    pref: "zen.view.hide-window-controls",
    also: ["zen.view.experimental-force-window-controls-left"],
    options: [
      { id: "right", label: "Right", hide: false, left: false },
      { id: "left", label: "Left", hide: false, left: true },
      { id: "hidden", label: "Hidden", hide: true, left: false },
    ],
  },
  {
    id: "corners", group: "window", kind: "enum", pref: "zen.theme.border-radius",
    options: [
      { id: "sharp", label: "Sharp", value: 6 },
      { id: "soft", label: "Soft", value: 10 },
      { id: "round", label: "Round", value: 14 },
    ],
  },
  {
    id: "blur", group: "window", kind: "bool",
    pref: "zen.theme.acrylic-sidebar", also: ["zen.theme.acrylic-urlbar"],
  },
  {
    id: "textSize", group: "text", kind: "enum", pref: "aki.ui-text-scale",
    options: [
      { id: "100", label: "100%", value: 100 },
      { id: "110", label: "110%", value: 110 },
      { id: "125", label: "125%", value: 125 },
    ],
  },
];

// The four presets, from v2-customize.html "What each preset sets". Each sets
// eight dials; Window dots is independent and never set by a preset. "Reset
// all" returns to Quiet. High contrast forces colours and ignores the accent
// at render time (build-only), though it still records graphite.
export const PRESETS = {
  quiet: { theme: "system", sidebar: "auto", density: "comfortable", compact: false, corners: "soft", blur: false, accent: "coral", textSize: "100" },
  focus: { theme: "system", sidebar: "rail", density: "compact", compact: true, corners: "soft", blur: false, accent: "graphite", textSize: "100" },
  roomy: { theme: "system", sidebar: "expanded", density: "roomy", compact: false, corners: "round", blur: false, accent: "coral", textSize: "110" },
  "high-contrast": { theme: "system", sidebar: "expanded", density: "comfortable", compact: false, corners: "sharp", blur: false, accent: "graphite", textSize: "125" },
};

export const PRESET_IDS = Object.keys(PRESETS);
export const DEFAULT_PRESET = "quiet";

/** Every pref a dial touches (primary + siblings), de-duplicated in order. */
export function dialPrefs(dial) {
  return [dial.pref, ...(dial.also || [])];
}

/** The dial with this id, or undefined. */
export function dial(id) {
  return DIALS.find(d => d.id === id);
}

/** The option ids a dial offers (swatch dials use the accent ids). */
export function optionIds(dial) {
  if (dial.kind === "swatch") {
    return ACCENTS.map(a => a.id);
  }
  if (dial.kind === "bool") {
    return [true, false];
  }
  return (dial.options || []).map(o => o.id);
}

/** Unknown dial ids in a preset (empty when valid). */
export function unknownDialsIn(preset) {
  const ids = new Set(DIALS.map(d => d.id));
  return Object.keys(preset).filter(id => !ids.has(id));
}
