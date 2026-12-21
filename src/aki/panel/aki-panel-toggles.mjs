/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at http://mozilla.org/MPL/2.0/. */

/**
 * Pure descriptor + state mapping for the Aki panel's toggles. No chrome
 * dependencies (no Services, no DOM), so it unit-tests in node and is reused
 * by the Settings > Aki pane (increment 2) — the list is built once.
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

/** The groups, in display order. */
export const GROUPS = ["Privacy & safety", "Performance", "Reading & AI"];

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
