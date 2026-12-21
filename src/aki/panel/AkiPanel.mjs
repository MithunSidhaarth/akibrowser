/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at http://mozilla.org/MPL/2.0/. */

/**
 * The Aki panel — one calm place to find and toggle Aki's features, opened
 * from the Aki mark in the sidebar. The same list becomes the Settings > Aki
 * pane (increment 2, reusing aki-panel-toggles.mjs). Imported per window from
 * ZenPreloadedScripts.js with { global: "current" }, so window/document/
 * Services are this window's.
 *
 * Increment 1: the entry mark + the panel shell + the backed toggle rows. The
 * shell is a native XUL <panel>, so Esc, outside-click dismiss and focus
 * containment come from the platform rather than a hand-rolled overlay. Only
 * features with a real pref are wired (aki-panel-toggles.mjs); Booster, TL;DR
 * and Ghost space are deferred, not faked. The "Open" action rows and the
 * "Settings > Aki" link land in increment 2.
 *
 * STATUS: written against this tree's Zen APIs; needs a build to verify.
 */

import {
  AI_PREF, TOGGLES, GROUPS, AUTO_NOTE, stateOf, flipOps,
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
    // Dev 3 leaves #aki-panel-entry in the sidebar top area (the contract). Until
    // that lands, fall back to the sidebar foot so the panel is reachable in a
    // build. ponytail: temporary mount, the top slot wins once it exists.
    const host =
      document.getElementById("aki-panel-entry") ||
      document.getElementById("zen-sidebar-foot-buttons");
    if (!host) return;
    const btn = this.#h("button", "aki-entry", {
      id: "aki-panel-entry-button",
      type: "button",
      title: "Aki — features & controls",
      "aria-haspopup": "dialog",
      "aria-expanded": "false",
    });
    btn.appendChild(this.#h("span", "mark"));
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
      const rows = TOGGLES.filter(t => t.group === name);
      if (!rows.length) continue;
      const group = this.#h("section", "pn-group", { "data-group": name });
      // an AI-only group hides when AI is off
      if (rows.every(t => t.ai)) group.classList.add("pn-ai-group");
      group.appendChild(this.#h("h3", null, {}, name));
      for (const t of rows) group.appendChild(this.#row(t));
      if (name === "Privacy & safety") group.appendChild(this.#h("p", "pn-note", {}, AUTO_NOTE));
      body.appendChild(group);
    }
    card.appendChild(body);

    // footer (pinned) — the link is wired in increment 2
    const foot = this.#h("div", "pn-foot", {}, "The same controls live in Settings \u203A Aki.");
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
