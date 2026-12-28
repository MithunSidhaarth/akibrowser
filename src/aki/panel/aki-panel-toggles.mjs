/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at http://mozilla.org/MPL/2.0/. */

/**
 * Pure descriptor + state mapping for the Aki panel's toggles. No chrome
 * dependencies (no Services, no DOM), so it unit-tests in node and is reused
 * by a future Settings > Aki pane (v2.0.1) — the list is built once.
 *
 * ONLY features with a real backing pref are here. Booster, TL;DR and Ghost
 * space have no pref in prefs/zen yet, so they are intentionally ABSENT rather
 * than wired to a fake switch (see docs + the Dev 2 hand-off).
 */

/** AI ships OFF; AI rows (`ai: true`) only show when this pref is on. */
export const AI_PREF = "aki.ai.enabled";

export const TOGGLES = [
  {
    group: "Privacy & safety", icon: "shield", title: "Tracker shield",
    desc: "Blocks trackers and fingerprinting",
    pref: "privacy.trackingprotection.enabled",
  },
  {
    group: "Privacy & safety", icon: "cookie", title: "Hide cookie banners",
    desc: "Dismisses consent pop-ups for you",
    // Int pref: 0 = off, 1 = reject-all (the shipping "on" value). The private
    // -browsing mode pref is kept in step so the two never disagree.
    pref: "cookiebanners.service.mode", kind: "int", on: 1,
    also: ["cookiebanners.service.mode.privateBrowsing"],
  },
  {
    group: "Privacy & safety", icon: "link", title: "Clean links",
    desc: "Strips tracking bits from copied URLs",
    pref: "aki.links.unwrap",
  },
  {
    group: "Performance", icon: "moon", title: "Sleep Saver",
    desc: "Rests idle tabs to free memory",
    pref: "aki.sleep-saver.enabled",
  },
  {
    group: "Reading & AI", icon: "search", title: "Recall",
    desc: "Search pages you've seen, on-device",
    pref: "aki.ai.recall.enabled", ai: true,
  },
];

/**
 * Action rows — features you *do*, not toggle. Each `run` encodes how to fire
 * the existing action, so no new action code is written here:
 *   "ai:<mode>"   → window.gAkiAI.open(<mode>)         (Ask Aki, TL;DR, Tidy)
 *   "cmd:<id>"    → document.getElementById(<id>).doCommand()  (the v2 command
 *                   the keyboard shortcut already drives)
 *   no `run`      → no Open button; the row just shows its keys (a page-level
 *                   feature with no chrome action, e.g. Video tools S/D/R).
 * `keys` is the shortcut hint, shown where there is one.
 *
 * NOT here, by the same no-faking rule as the toggles: Ghost space has no
 * entry point in the tree (no command, no API), so it is omitted until there
 * is a real action to call.
 */
export const ACTIONS = [
  {
    group: "Reading & AI", icon: "sparkle", title: "Ask Aki",
    desc: "Ask about this page \u2014 never auto-sends",
    keys: ["Alt", "\u21E7", "A"], run: "ai:ask", ai: true,
  },
  {
    group: "Reading & AI", icon: "book", title: "TL;DR",
    desc: "One-tap summary of the page",
    keys: ["Alt", "\u21E7", "S"], run: "ai:tldr", ai: true,
  },
  {
    // The only "boost" in the tree is aki-boost.mjs — a per-tab VOLUME booster
    // (0–400%), which aki-v2-cmd-boost-open opens. Labelled for exactly that;
    // there is no startup/page-load "speed booster" to describe.
    group: "Performance", icon: "bolt", title: "Volume boost",
    desc: "Make a quiet tab louder \u2014 up to 400%, per tab",
    keys: ["Alt", "\u21E7", "V"], run: "cmd:aki-v2-cmd-boost-open",
  },
  {
    group: "Media & capture", icon: "media", title: "Media hub",
    desc: "All playing audio and video in one place",
    keys: ["Alt", "\u21E7", "M"], run: "cmd:aki-v2-cmd-media-hub",
  },
  {
    group: "Media & capture", icon: "shelf", title: "Shelf",
    desc: "Park links and snippets to use later",
    keys: ["Alt", "\u21E7", "B"], run: "cmd:aki-v2-cmd-shelf",
  },
  {
    group: "Media & capture", icon: "film", title: "Video tools",
    desc: "Picture-in-picture, speed and loop on any video",
    keys: ["S", "D", "R"], // page keys on a video; no chrome action to open
  },
  {
    group: "Tabs & spaces", icon: "sort", title: "Tidy tabs",
    desc: "Group and sort what's open",
    run: "ai:tidy", ai: true,
  },
  {
    group: "Tabs & spaces", icon: "camera", title: "Space snapshots",
    desc: "Save and restore a space's tab set",
    keys: ["Alt", "\u21E7", "Y"], run: "cmd:aki-v2-cmd-snapshots",
  },
];

/** The groups, in display order. */
export const GROUPS = ["Privacy & safety", "Performance", "Reading & AI", "Media & capture", "Tabs & spaces"];

/** Every row (toggle or action) in a group, so the panel can tell when a whole
 *  group is AI-only (and hides when AI is off). */
export function rowsInGroup(name) {
  return [...TOGGLES, ...ACTIONS].filter(r => r.group === name);
}

/** One muted line under Privacy, for the automatic (no-control) features. */
export const AUTO_NOTE =
  "Expiring permissions, safe downloads, password health and dead-link rescue run automatically in the background.";

/** Is this toggle currently on, given the pref's raw value? */
export function stateOf(toggle, value) {
  return toggle.kind === "int" ? value !== 0 : !!value;
}

/**
 * The pref writes that flip a toggle from its current state. Returns a list of
 * { pref, kind, value } so the caller only has to apply them — including any
 * `also` prefs kept in step.
 */
export function flipOps(toggle, currentlyOn) {
  const kind = toggle.kind === "int" ? "int" : "bool";
  const value = toggle.kind === "int" ? (currentlyOn ? 0 : toggle.on) : !currentlyOn;
  const ops = [{ pref: toggle.pref, kind, value }];
  for (const p of toggle.also || []) {
    ops.push({ pref: p, kind, value });
  }
  return ops;
}
