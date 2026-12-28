/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at http://mozilla.org/MPL/2.0/. */

/**
 * The Aki panel — one calm place to find and toggle Aki's features, opened
 * from the Aki mark in the sidebar. (A dedicated Settings > Aki pane that reuses
 * aki-panel-toggles.mjs is deferred to v2.0.1; the footer just opens Settings.)
 * Imported per window from
 * ZenPreloadedScripts.js with { global: "current" }, so window/document/
 * Services are this window's.
 *
 * Increment 1: the entry mark + the panel shell + the backed toggle rows. The
 * shell is a native XUL <panel>, so Esc, outside-click dismiss and focus
 * containment come from the platform rather than a hand-rolled overlay. Only
 * features with a real pref are wired (aki-panel-toggles.mjs); Booster, TL;DR
 * and Ghost space are deferred, not faked. The "Open" action rows and the
 * "Open Settings" link land in increment 2.
 *
 * STATUS: written against this tree's Zen APIs; needs a build to verify.
 */

import {
  AI_PREF, TOGGLES, ACTIONS, GROUPS, AUTO_NOTE, rowsInGroup, stateOf, flipOps,
} from "chrome://browser/content/aki/aki-panel-toggles.mjs";

const HTML = "http://www.w3.org/1999/xhtml";
const SVG = "http://www.w3.org/2000/svg";

// Simple 24×24 stroke glyphs (currentColor). Decorative — every row is also
// labelled, so a missing glyph never hides meaning.
const ICONS = {
  shield: "M12 3l7 3v5c0 4.5-3 7.6-7 9-4-1.4-7-4.5-7-9V6l7-3z",
  cookie: "M12 3a9 9 0 1 0 9 9 4 4 0 0 1-4-4 4 4 0 0 1-4-4 .5.5 0 0 0-1-1z",
  link: "M9.5 14.5l5-5M8 13l-1.5 1.5a3 3 0 0 0 4.2 4.2L12 17M16 11l1.5-1.5a3 3 0 0 0-4.2-4.2L12 7",
  moon: "M20 14.5A7.5 7.5 0 0 1 9.5 4 7.5 7.5 0 1 0 20 14.5z",
  search: "M11 4a7 7 0 1 0 0 14 7 7 0 0 0 0-14zM20 20l-4.3-4.3",
  close: "M6 6l12 12M18 6L6 18",
  sparkle: "M12 3l1.8 5.2L19 10l-5.2 1.8L12 17l-1.8-5.2L5 10l5.2-1.8z",
  book: "M5 5a2 2 0 0 1 2-2h11v16H7a2 2 0 0 0-2 2zM18 3v16",
  bolt: "M13 3L5 13h5l-1 8 8-10h-5z",
  media: "M4 6h16v10H4zM10 9l5 2.5-5 2.5z",
  shelf: "M4 14l2-9h12l2 9M4 14h16v4H4z",
  film: "M5 5h14v14H5zM5 9h14M9 5v14",
  sort: "M4 7h16M6 12h12M9 17h6",
  camera: "M4 8h3l1.5-2h7L17 8h3v11H4zM12 16a3 3 0 1 0 0-6 3 3 0 0 0 0 6z",
  chev: "M9 6l6 6-6 6",
};

class AkiPanelController {
  #panel = null;
  #button = null;
  #switches = new Map(); // pref -> { el, toggle }
  #observers = []; // [pref, observer]
  #boundUnload = null;

  init() {
    this.#mountEntry();
    this.#boundUnload = () => this.destroy();
    window.addEventListener("unload", this.#boundUnload, { once: true });
  }

  destroy() {
    for (const [pref, obs] of this.#observers) {
      try {
        Services.prefs.removeObserver(pref, obs);
      } catch (e) {}
    }
    this.#observers = [];
  }

  // -- small DOM helpers (no side effects; not the v2 ui() factory, which also
  //    appends a keyset/commandset) -------------------------------------------
  #h(tag, cls, attrs, text) {
    const el = document.createElementNS(HTML, tag);
    if (cls) el.className = cls;
    for (const [k, v] of Object.entries(attrs || {})) el.setAttribute(k, v);
    if (text !== undefined) el.textContent = text;
    return el;
  }
  #icon(name) {
    const svg = document.createElementNS(SVG, "svg");
    svg.setAttribute("viewBox", "0 0 24 24");
    svg.setAttribute("aria-hidden", "true");
    const path = document.createElementNS(SVG, "path");
    path.setAttribute("d", ICONS[name] || "");
    svg.appendChild(path);
    return svg;
  }

  // -- the entry mark ----------------------------------------------------------
  #mountEntry() {
    if (document.getElementById("aki-panel-entry-button")) return;
    // The Aki mark sits at the RIGHT END of the sidebar SEARCH row (#nav-bar),
    // just after the address bar: appended to #nav-bar, the flexible
    // urlbar-container shrinks to make room, so a 32px mark fits at every
    // sidebar width (measured: fits with no overflow at 176 and 236; the nav
    // row — #zen-sidebar-top-buttons — already overflows at 176, so it is not
    // used). Developer 1 owns this mount — Dev 3 must NOT add another entry.
    // Fall back to the foot toolbar only if the search row is somehow absent.
    const host =
      document.getElementById("nav-bar") ||
      document.getElementById("zen-sidebar-foot-buttons");
    if (!host) return;
    const btn = this.#h("button", "aki-entry", {
      id: "aki-panel-entry-button",
      type: "button",
      title: "Aki",
      tooltiptext: "Aki", // XUL tooltip; HTML title is unreliable in chrome
      "aria-label": "Aki",
      "aria-haspopup": "dialog",
      "aria-expanded": "false",
    });
    // The Aki "a" mark inside the dawn circle, so it reads as a control (the
    // Aki button) rather than a stray coloured dot.
    btn.appendChild(this.#h("span", "mark", { "aria-hidden": "true" }, "a"));
    btn.addEventListener("click", () => this.#open());
    host.appendChild(btn);
    this.#button = btn;
  }

  // -- the panel ---------------------------------------------------------------
  #build() {
    if (this.#panel) return;
    const panel = document.createXULElement("panel");
    panel.id = "aki-panel";
    panel.className = "aki-panel";
    panel.setAttribute("role", "dialog");
    panel.setAttribute("aria-label", "Aki — features and controls");
    panel.setAttribute("consumeoutsideclicks", "true");
    panel.setAttribute("aria-modal", "true");

    const card = this.#h("div", "aki-panel-card");

    // header (pinned)
    const top = this.#h("div", "pn-top");
    top.appendChild(this.#h("span", "mark"));
    const titles = this.#h("div", "pn-titles");
    titles.appendChild(this.#h("h2", null, {}, "Aki"));
    titles.appendChild(this.#h("p", null, {}, "Everything Aki does, in one place"));
    top.appendChild(titles);
    const close = this.#h("button", "x", { type: "button", title: "Close (Esc)", "aria-label": "Close" });
    close.appendChild(this.#icon("close"));
    close.addEventListener("click", () => panel.hidePopup());
    top.appendChild(close);
    card.appendChild(top);

    // body (scrolls)
    const body = this.#h("div", "pn-body");
    for (const name of GROUPS) {
      const all = rowsInGroup(name);
      if (!all.length) continue;
      const group = this.#h("section", "pn-group", { "data-group": name });
      // a group that is entirely AI rows hides when AI is off
      if (all.every(r => r.ai)) group.classList.add("pn-ai-group");
      group.appendChild(this.#h("h3", null, {}, name));
      for (const t of TOGGLES.filter(t => t.group === name)) group.appendChild(this.#row(t));
      for (const a of ACTIONS.filter(a => a.group === name)) group.appendChild(this.#actionRow(a));
      if (name === "Privacy & safety") group.appendChild(this.#h("p", "pn-note", {}, AUTO_NOTE));
      body.appendChild(group);
    }
    card.appendChild(body);

    // footer (pinned): a plain "Open Settings" link. There is no dedicated Aki
    // settings pane in v2.0 (it's v2.0.1), so the label is honest — it opens
    // Settings via the same call cmd_akiOpenSettings uses (openPreferences with
    // no arg provably resolves — no silent #pane redirect).
    const foot = this.#h("div", "pn-foot");
    const link = this.#h("a", "pn-link", { href: "#", role: "link", tabindex: "0", title: "Open Settings" }, "Open Settings");
    const openSettings = () => {
      try {
        window.openPreferences();
      } catch (e) {
        console.error("Aki: could not open Settings", e);
      }
      panel.hidePopup();
    };
    link.addEventListener("click", e => {
      e.preventDefault();
      openSettings();
    });
    link.addEventListener("keydown", e => {
      if (e.key === "Enter" || e.key === " ") {
        e.preventDefault();
        openSettings();
      }
    });
    foot.appendChild(link);
    card.appendChild(foot);

    panel.appendChild(card);
    panel.addEventListener("keydown", e => {
      if (e.key === "Escape") panel.hidePopup();
    });
    panel.addEventListener("popupshown", () => {
      this.#button?.setAttribute("aria-expanded", "true");
      (card.querySelector(".sw") || close).focus();
    });
    panel.addEventListener("popuphidden", () => {
      this.#button?.setAttribute("aria-expanded", "false");
    });

    (document.getElementById("mainPopupSet") || document.documentElement).appendChild(panel);
    this.#panel = panel;

    this.#applyAiVisibility();
    this.#watch(AI_PREF, () => this.#applyAiVisibility());
  }

  #row(toggle) {
    const row = this.#h("div", "pn-item");
    // An AI row inside a MIXED group must hide too when AI is off, not only
    // whole AI-only groups (see #applyAiVisibility).
    if (toggle.ai) row.classList.add("pn-ai-row");
    const ic = this.#icon(toggle.icon);
    ic.classList.add("ic");
    row.appendChild(ic);
    const txt = this.#h("span", "txt");
    txt.appendChild(this.#h("div", "t", {}, toggle.title));
    txt.appendChild(this.#h("div", "d", {}, toggle.desc));
    row.appendChild(txt);

    const sw = this.#h("button", "sw", {
      type: "button",
      role: "switch",
      "aria-label": toggle.title,
    });
    const on = stateOf(toggle, this.#read(toggle));
    sw.setAttribute("aria-checked", String(on));
    sw.addEventListener("click", () => this.#flip(toggle, sw));
    row.appendChild(sw);

    this.#switches.set(toggle.pref, { el: sw, toggle });
    this.#watch(toggle.pref, () => this.#sync(toggle));
    return row;
  }

  #actionRow(action) {
    const row = this.#h("div", "pn-item");
    if (action.ai) row.classList.add("pn-ai-row");
    const ic = this.#icon(action.icon);
    ic.classList.add("ic");
    row.appendChild(ic);
    const txt = this.#h("span", "txt");
    txt.appendChild(this.#h("div", "t", {}, action.title));
    txt.appendChild(this.#h("div", "d", {}, action.desc));
    row.appendChild(txt);

    if (action.keys?.length) {
      const keys = this.#h("span", "keys", { "aria-hidden": "true" });
      for (const k of action.keys) keys.appendChild(this.#h("kbd", null, {}, k));
      row.appendChild(keys);
    }
    // A page-level feature with no chrome action (e.g. Video tools) shows its
    // keys but no Open button — we never wire a button to nothing.
    if (action.run) {
      const btn = this.#h("button", "open", { type: "button", "aria-label": "Open " + action.title });
      btn.appendChild(this.#h("span", null, {}, "Open"));
      btn.appendChild(this.#icon("chev"));
      btn.addEventListener("click", () => this.#runAction(action.run));
      row.appendChild(btn);
    }
    return row;
  }

  // Fire an existing action. "ai:<mode>" → the AI controller; "cmd:<id>" → the
  // v2 command the keyboard shortcut already drives. No new action code here.
  #runAction(run) {
    const sep = run.indexOf(":");
    const kind = run.slice(0, sep);
    const arg = run.slice(sep + 1);
    try {
      if (kind === "ai") {
        window.gAkiAI?.open(arg);
      } else if (kind === "cmd") {
        document.getElementById(arg)?.doCommand();
      }
    } catch (e) {
      console.error("Aki panel: action failed (" + run + ")", e);
    }
    this.#panel?.hidePopup();
  }

  // -- pref plumbing -----------------------------------------------------------
  #read(toggle) {
    return toggle.kind === "int"
      ? Services.prefs.getIntPref(toggle.pref, 0)
      : Services.prefs.getBoolPref(toggle.pref, false);
  }
  #flip(toggle, sw) {
    const on = sw.getAttribute("aria-checked") === "true";
    for (const op of flipOps(toggle, on)) {
      if (op.kind === "int") Services.prefs.setIntPref(op.pref, op.value);
      else Services.prefs.setBoolPref(op.pref, op.value);
    }
    // The observer will sync aria-checked, but set it now for instant feedback.
    sw.setAttribute("aria-checked", String(!on));
  }
  #sync(toggle) {
    const entry = this.#switches.get(toggle.pref);
    if (entry) entry.el.setAttribute("aria-checked", String(stateOf(toggle, this.#read(toggle))));
  }
  #watch(pref, apply) {
    const obs = { observe: () => apply() };
    Services.prefs.addObserver(pref, obs);
    this.#observers.push([pref, obs]);
  }

  #applyAiVisibility() {
    if (!this.#panel) return;
    const aiOn = Services.prefs.getBoolPref(AI_PREF, false);
    for (const g of this.#panel.querySelectorAll(".pn-ai-group")) g.hidden = !aiOn;
    // Also hide AI rows that live in a mixed group (e.g. Tidy tabs under
    // "Tabs & spaces"), so no AI row shows an Open button that no-ops when
    // AI is off.
    for (const r of this.#panel.querySelectorAll(".pn-ai-row")) r.hidden = !aiOn;
  }

  #open() {
    this.#build();
    const anchor = this.#button;
    if (anchor?.isConnected && anchor.getBoundingClientRect().width) {
      this.#panel.openPopup(anchor, "after_start", 0, 6, false, false);
    } else {
      this.#panel.openPopupAtScreen(window.screenX + 60, window.screenY + 90, false);
    }
  }
}

const controller = new AkiPanelController();
if (window.addEventListener) {
  if (document.readyState === "complete") {
    controller.init();
  } else {
    window.addEventListener("load", () => controller.init(), { once: true });
  }
}
window.AkiPanel = controller;
