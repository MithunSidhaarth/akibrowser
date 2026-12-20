/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at http://mozilla.org/MPL/2.0/. */

/**
 * AkiShield — the ad-blocking shield in the address field and the panel
 * behind it (docs/upgrade/design/features/adblock.html). One per window.
 *
 * The honesty-critical decisions live in aki-v2-logic.mjs (adblockView); this
 * module only reads what it can and paints the result:
 *   - health comes from the shared ad-block health check (bus "adblockHealth")
 *   - the 7-day figure comes from Enhanced Tracking Protection's own log
 *     (nsITrackingDBService), named as tracking protection
 *   - the per-page blocked count, the per-site pause state and the filter-list
 *     age come from uBlock Origin itself and CANNOT be read without a build
 *     (the extension-messaging path is unverified, design "Needs a build"), so
 *     they are null here and the view hides them — never estimated.
 *
 * STATUS: written against the Zen/Firefox APIs in this tree; the button
 * placement, the popup and the uBO reads all need a build to verify
 * (CLAUDE.md §6).
 */

import { adblockView } from "chrome://browser/content/aki/aki-v2-logic.mjs";
import { sumTrackerRows } from "chrome://browser/content/aki/aki-sleep-stats.mjs";

const UBO_ID = "uBlock0@raymondhill.net";
const WEEK_MS = 7 * 24 * 60 * 60 * 1000;
const SVGNS = "http://www.w3.org/2000/svg";

// Shield outline + the per-state inner glyph. Built as DOM (no innerHTML),
// from constants only — no page data ever reaches here.
const SHIELD = "M9 2.6 14 4.5v4c0 3.2-2.1 5.4-5 6.9-2.9-1.5-5-3.7-5-6.9v-4z";
const GLYPH_PATHS = {
  on: ["m6.7 8.8 1.7 1.7 3.1-3.5"],
  paused: ["m3.5 3.5 11 11"],
  "turned-off": ["m3.5 3.5 11 11"],
  "lists-stale": ["M9 6.4v3.1"],
  "not-running": ["m6.9 6.9 4.2 4.2M11.1 6.9 6.9 11.1"],
};

function svgNode(doc, name, attrs) {
  const el = doc.createElementNS(SVGNS, name);
  for (const [k, v] of Object.entries(attrs)) {
    el.setAttribute(k, String(v));
  }
  return el;
}

function shieldEl(doc, state, filled, size = 14) {
  const svg = svgNode(doc, "svg", {
    class: "aki-shield-ic" + (filled ? " filled" : ""),
    width: size,
    height: size,
    viewBox: "0 0 18 18",
    fill: "none",
    stroke: "currentColor",
    "stroke-width": "1.5",
    "stroke-linecap": "round",
    "stroke-linejoin": "round",
    "aria-hidden": "true",
  });
  svg.appendChild(svgNode(doc, "path", { class: "aki-shield-body", d: SHIELD }));
  for (const d of GLYPH_PATHS[state] || []) {
    svg.appendChild(svgNode(doc, "path", { d }));
  }
  if (state === "lists-stale") {
    svg.appendChild(svgNode(doc, "circle", { cx: 9, cy: 11.6, r: 0.5, fill: "currentColor", stroke: "none" }));
  }
  return svg;
}

export function initShield(U, bus) {
  const { win, doc, h } = U;
  const gBrowser = win.gBrowser;

  const host = doc.getElementById("page-action-buttons") || doc.querySelector("#urlbar .urlbar-input-container");
  if (!host) {
    return null;
  }

  const btn = h("button", "aki-shield", {
    id: "aki-shield-button",
    type: "button",
    "aria-haspopup": "dialog",
    "aria-label": "Ad blocking",
  });
  const ic = h("span", "aki-shield-glyph");
  ic.appendChild(shieldEl(doc, "unknown", false));
  const count = h("span", "aki-shield-n");
  count.hidden = true;
  btn.append(ic, count);
  btn.addEventListener("mousedown", e => e.stopPropagation());
  btn.addEventListener("click", e => {
    e.stopPropagation();
    openPanel();
  });
  host.append(btn);

  let view = null;

  async function readHealth() {
    try {
      return await bus.call("adblockHealth");
    } catch (e) {
      return { state: "unknown", privateWindows: false };
    }
  }

  // Tracking protection's own 7-day count. Hidden in private windows (nothing
  // is logged there) and on any read failure.
  async function readTrackers7d(browser) {
    if (browser?.browsingContext?.usePrivateBrowsing) {
      return null;
    }
    try {
      const db = Cc["@mozilla.org/tracking-db-service;1"].getService(Ci.nsITrackingDBService);
      const rows = await db.getEventsByDateRange(Date.now() - WEEK_MS, Date.now());
      const T = Ci.nsITrackingDBService;
      return sumTrackerRows(rows, [T.TRACKERS_ID, T.CRYPTOMINERS_ID, T.FINGERPRINTERS_ID, T.SOCIAL_ID]);
    } catch (e) {
      return null;
    }
  }

  // uBlock Origin's own data. Unreadable without a build, so null → hidden.
  // ponytail: wire these to the extension once the messaging path is verified
  // on a build; until then the view honestly shows no number.
  const readBlocked = () => null;
  const readPaused = () => false;
  const readListsStale = () => false;
  const readFilterUpdated = () => null;
  const readStaleDays = () => null;

  async function compute(browser) {
    const health = await readHealth();
    return adblockView({
      health,
      host: U.hostOf(browser),
      paused: readPaused(browser),
      listsStale: readListsStale(),
      blocked: readBlocked(browser),
      trackers7d: await readTrackers7d(browser),
      filterUpdated: readFilterUpdated(),
      staleDays: readStaleDays(),
      privateWindows: !!health.privateWindows,
      fmt: n => n.toLocaleString(),
    });
  }

  async function refresh() {
    const browser = gBrowser.selectedBrowser;
    const v = await compute(browser);
    if (browser !== gBrowser.selectedBrowser) {
      return; // the tab changed while we were reading
    }
    view = v;
    btn.setAttribute("data-state", v.state);
    btn.classList.toggle("filled", !!v.shield.filled);
    btn.setAttribute("aria-label", v.shield.label);
    ic.replaceChildren(shieldEl(doc, v.state, v.shield.filled));
    if (v.shield.count != null) {
      count.textContent = String(v.shield.count);
      count.hidden = false;
    } else {
      count.textContent = "";
      count.hidden = true;
    }
    if (panel && panel.state === "open") {
      renderPanel(v);
    }
  }

  // ---- panel ----

  let panel = null;
  let panelBody = null;

  function ensurePanel() {
    if (panel) {
      return;
    }
    panel = U.xul("panel", {
      id: "aki-shield-panel",
      class: "aki-shield-panel",
      role: "dialog",
      "aria-label": "Ad blocking",
      orient: "vertical",
    });
    panelBody = h("div", "aki-shield-wrap");
    panel.appendChild(panelBody);
    panel.addEventListener("keydown", e => {
      if (e.key === "Escape") {
        panel.hidePopup();
      }
    });
    panel.addEventListener("popuphidden", e => {
      if (e.target === panel) {
        btn.focus();
      }
    });
    (doc.getElementById("mainPopupSet") || doc.documentElement).appendChild(panel);
  }

  function renderPanel(v) {
    const tone = { on: "ok", "lists-stale": "warn", "not-running": "danger" }[v.state] || "";
    const head = h("div", "aki-shield-head");
    const icon = h("span", "aki-shield-head-ic " + tone);
    icon.appendChild(shieldEl(doc, v.state, v.state === "on", 20));
    head.append(icon, h("b", "", {}, v.header));

    const bodyWrap = h("div", "aki-shield-body");
    if (v.shield.count != null && (v.state === "on" || v.state === "lists-stale")) {
      bodyWrap.append(h("div", "aki-shield-big", {}, v.shield.count.toLocaleString()));
    }
    if (v.body) {
      bodyWrap.append(h("div", "aki-shield-lbl", {}, v.body));
    }

    const frag = [head, bodyWrap];
    if (v.rows.length) {
      const dl = h("dl", "aki-shield-rows");
      for (const [dt, dd] of v.rows) {
        const row = h("div");
        row.append(h("dt", "", {}, dt), h("dd", "", {}, String(dd)));
        dl.append(row);
      }
      frag.push(dl);
    }

    const foot = h("div", "aki-shield-foot");
    const action = h("button", "aki-shield-btn primary", { type: "button" }, v.button);
    action.addEventListener("click", () => runAction(v.state));
    const link = h("button", "aki-shield-lnk", { type: "button" }, v.link);
    link.addEventListener("click", () => runLink(v.link));
    foot.append(action, link);
    frag.push(foot);

    panelBody.replaceChildren(...frag);
  }

  function openPanel() {
    ensurePanel();
    renderPanel(view || { state: "unknown", header: "Ad blocking", body: null, rows: [], button: "Settings", link: "Settings", shield: { count: null } });
    panel.openPopup(btn, "after_start", 0, 6, false, false);
  }

  // Actions that Aki can honestly do without uBlock Origin messaging. The
  // build-gated ones (pause/resume/update) fall back to the extension's own
  // management surface rather than pretending to act.
  function runAction(state) {
    panel.hidePopup();
    if (state === "turned-off" || state === "not-running") {
      enableUbo();
      return;
    }
    // Pause / resume / update live inside uBlock Origin; open its page.
    openUboManagement();
  }

  function runLink(label) {
    panel.hidePopup();
    if (label === "Blocker settings") {
      openUboManagement();
    } else {
      win.openTrustedLinkIn("about:preferences#privacy", "tab");
    }
  }

  async function enableUbo() {
    try {
      const { AddonManager } = ChromeUtils.importESModule("resource://gre/modules/AddonManager.sys.mjs");
      const addon = await AddonManager.getAddonByID(UBO_ID);
      if (addon && addon.userDisabled) {
        await addon.enable();
      } else {
        openUboManagement();
      }
    } catch (e) {
      openUboManagement();
    }
    refresh();
  }

  function openUboManagement() {
    win.BrowserAddonUI
      ? win.BrowserAddonUI.openAddonsMgr("addons://detail/" + encodeURIComponent(UBO_ID))
      : win.openTrustedLinkIn("about:addons", "tab");
  }

  // Refresh when the page or the blocker changes. No polling (event-driven).
  gBrowser.tabContainer.addEventListener("TabSelect", () => refresh());
  bus.on("AkiPage:Shown", () => refresh());
  win.addEventListener("unload", () => panel?.remove(), { once: true });

  refresh();
  return { refresh, openPanel };
}
