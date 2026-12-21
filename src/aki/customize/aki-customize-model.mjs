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
 * (aki.sidebar.mode is new, shipped by this change). The Density and
 * Interface-text-size dials are withheld until something reads aki.density /
 * aki.ui-text-scale. UNVERIFIED until a build: each pref's runtime effect, the
 * enum value semantics (theme scheme ints are proposed), the accent contrast
 * clamp, and live-apply.
 */

// "text" is withheld with the Interface-text-size dial until a consumer reads
// aki.ui-text-scale; shipping a dial that does nothing fails the honesty bar.
export const GROUPS = ["look", "layout", "window"];

export const GROUP_LABELS = {
  look: "Look",
  layout: "Layout",
  window: "Window",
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
  // Ink: the maximum-contrast neutral, resolved to each surface's ink extreme
  // (near-ink on light, near-white on dark) so it clears 7:1 in BOTH schemes —
  // what the High-contrast preset needs. Graphite could only lighten to
  // #84818a (4.73) on dark; Ink's dark text is near-white (15.63).
  { id: "ink", label: "Ink", fill: "#2a2730", light: "#16131c", dark: "#f0edf5", ratioLight: 18.36, ratioDark: 15.63 },
];

// Nine dials in four groups (v2-customize.html). `pref` is the primary backing
// pref; `also` are siblings kept in step. `options` lists the stored values
// for enum/segmented dials in display order; bool dials omit it.
//
// Theme scheme ints are from Zen's code (ZenMenubar WINDOW_SCHEME_MAPPING
// {dark:0, light:1}, ZenUBGlobalActions, zen-theme.css): 0 dark, 1 light,
// 2 system (the pref default).
export const DIALS = [
  {
    id: "theme", group: "look", kind: "enum", pref: "zen.view.window.scheme",
    options: [
      { id: "system", label: "System", value: 2 },
      { id: "light", label: "Light", value: 1 },
      { id: "dark", label: "Dark", value: 0 },
    ],
  },
  {
    id: "accent", group: "look", kind: "swatch", pref: "zen.theme.accent-color",
    // options are ACCENTS; the stored value is the accent `fill`.
  },
  {
    // Rail vs Expanded is just zen.view.sidebar-expanded; aki.sidebar.mode
    // carries the same so a future "Auto" (responsive, build-only) has a home.
    // "Auto" is withheld until it actually folds to the rail.
    id: "sidebar", group: "layout", kind: "enum", pref: "aki.sidebar.mode",
    also: ["zen.view.sidebar-expanded"],
    options: [
      { id: "rail", label: "Rail" },
      { id: "expanded", label: "Expanded" },
    ],
  },
  {
    id: "compact", group: "layout", kind: "bool",
    pref: "zen.view.compact.enable-at-startup",
    // The REAL compact-mode toggle: gZenCompactModeManager reads this at startup
    // and writes it when toggled (ZenCompactMode.mjs). hide-tabbar/hide-toolbar
    // only choose what compact HIDES, not whether it's on — reading those showed
    // Compact "on" on a fresh profile (count theatre, #3/#4). A live flip from
    // the pane still needs the manager (build-only); this pref is the persisted
    // source of truth and reads back correctly.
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
    // One blur, not two: the dial owns the sidebar acrylic only. The urlbar
    // acrylic is left to its own default (off), so "On" is never two blurs.
    id: "blur", group: "window", kind: "bool",
    pref: "zen.theme.acrylic-sidebar",
  },
];

// The four presets, from v2-customize.html "What each preset sets". Each sets
// six dials; Window dots is independent and never set by a preset. "Reset all"
// returns to Quiet. Default accent is Violet (#8d7bff) — it matches v1.2's
// violet links/focus, where Coral would make Zen's primary coral while Aki
// links stayed violet (incoherent). Quiet's values equal the shipped defaults
// so a fresh profile reads 0 edited (see prefs/zen/aki-customize-defaults).
//
// High contrast (#11, Designer-corrected 2026-12-21): a preset must NEVER
// override the user's dark/light choice — yanking a dark-mode user into a
// bright window is a worse a11y outcome than the contrast dip. So Theme stays
// System and the accent is Ink, the scheme-adaptive maximum-contrast neutral
// (near-ink on light, near-white on dark; ≥7:1 both surfaces). Graphite was
// wrong here: it could only lighten to #84818a (4.73) on a dark surface — the
// wrong direction for "high contrast". A real "Increase contrast" lever
// (scheme-aware border/focus/separator boost) is a follow-up the Designer
// will spec; it is NOT Gecko forced-colors (that's the OS/user's setting).
export const PRESETS = {
  quiet: { theme: "system", sidebar: "expanded", compact: false, corners: "soft", blur: false, accent: "violet" },
  focus: { theme: "system", sidebar: "rail", compact: true, corners: "soft", blur: false, accent: "graphite" },
  roomy: { theme: "system", sidebar: "expanded", compact: false, corners: "round", blur: false, accent: "violet" },
  "high-contrast": { theme: "system", sidebar: "expanded", compact: false, corners: "sharp", blur: false, accent: "ink" },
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
