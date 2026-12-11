/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at http://mozilla.org/MPL/2.0/. */

/**
 * Volume booster (S1), Media hub (F1) and Video tools (F7).
 *
 *  - Booster: 0–400% per tab with a limiter and Voice/Bass presets. Open it
 *    from the % badge on a tab, the tab's right-click menu or Alt+Shift+V;
 *    Alt+Shift+Up / Alt+Shift+Down step the current tab by 10%. The level is
 *    remembered per site (aki-boost.json) unless you untick Remember.
 *  - Media hub: Alt+Shift+M lists every tab making sound in this window with
 *    play/pause, mute, its own volume slider, "Only this" (mute the rest),
 *    speed and Skip silence.
 *  - Video tools: S / D / R on a page change speed (handled in the page
 *    actor); Skip silence speeds through quiet parts; videos pop out to
 *    picture-in-picture when you switch tabs (pref in aki-v2.yaml).
 *
 * Booster limit: media served from another site without CORS cannot be
 * routed through Web Audio (the engine returns silence), so those stay at
 * 100% and the panel says so. YouTube, Netflix, Spotify and most streaming
 * sites use same-origin streams and boost fine.
 */

import { clampBoost, stepBoost } from "chrome://browser/content/aki/aki-v2-logic.mjs";

const { AkiStore } = ChromeUtils.importESModule("resource:///modules/aki/AkiStore.sys.mjs");

export async function initBoost(U, bus) {
  const { win, doc, h, xul } = U;
  const gBrowser = win.gBrowser;
  const store = await AkiStore.open("boost", { sites: {} });
  const levels = new WeakMap(); // browser -> {pct, preset, skipped}
  const skipOn = new WeakSet();

  const levelOf = b => levels.get(b) || { pct: 100, preset: "off", skipped: 0 };

  async function setLevel(browser, pct, preset, remember = true) {
    pct = clampBoost(pct);
    preset = preset || levelOf(browser).preset || "off";
    const res = await U.ask(browser, "AkiPage:Boost", { pct, preset });
    levels.set(browser, { pct, preset, skipped: res?.skipped || 0 });
    const host = U.hostOf(browser);
    if (remember && host) {
      if (pct === 100 && preset === "off") {
        delete store.data.sites[host];
      } else {
        store.data.sites[host] = { pct, preset };
      }
      store.save();
    }
    badge(gBrowser.getTabForBrowser(browser));
    return res;
  }

  // ---------------------------------------------------------------- badge

  function badge(tab) {
    if (!tab) {
      return;
    }
    const { pct } = levelOf(tab.linkedBrowser);
    let b = tab.querySelector(".aki-boost-badge");
    if (pct === 100) {
      b?.remove();
      tab.removeAttribute("aki-boosted");
      return;
    }
    if (!b) {
      b = h("span", "aki-boost-badge", { role: "button", tabindex: "-1" });
      b.addEventListener("mousedown", e => e.stopPropagation());
      b.addEventListener("click", e => {
        e.stopPropagation();
        openBooster(tab.linkedBrowser, b);
      });
      (tab.querySelector(".tab-content") || tab).appendChild(b);
    }
    b.textContent = pct + "%";
    b.title = `Volume ${pct}% · click to change`;
    tab.setAttribute("aki-boosted", pct > 100 ? "up" : "down");
  }

  // -------------------------------------------------------------- booster

  const { panel, body } = U.panel("aki-boost-panel", "Tab volume");
  let current = null;

  function renderBooster(browser) {
    current = browser;
    const st = levelOf(browser);
    const big = h("div", "aki-boost-big", {}, st.pct + "%");
    const range = h("input", "aki-boost-range", {
      type: "range",
      min: "0",
      max: "400",
      step: "5",
      value: String(st.pct),
      "aria-label": "Volume",
    });
    const presets = h("div", "aki-v2-chips");
    for (const [id, label] of [
      ["off", "Off"],
      ["voice", "Voice"],
      ["bass", "Bass"],
    ]) {
      const c = h("button", "aki-v2-chip", { type: "button", "aria-pressed": String(st.preset === id) }, label);
      c.addEventListener("click", async () => {
        await setLevel(browser, levelOf(browser).pct, id, remember.checked);
        renderBooster(browser);
      });
      presets.appendChild(c);
    }
    const rememberRow = h("label", "aki-v2-check");
    const remember = h("input", "", { type: "checkbox" });
    remember.checked = true;
    rememberRow.append(remember, h("span", "", {}, `Remember for ${U.hostOf(browser) || "this site"}`));
    const marks = h("div", "aki-boost-marks");
    for (const v of [0, 100, 200, 300, 400]) {
      const m = h("button", "aki-boost-mark", { type: "button" }, v + "%");
      m.addEventListener("click", async () => {
        await setLevel(browser, v, null, remember.checked);
        renderBooster(browser);
      });
      marks.appendChild(m);
    }
    let pending = 0;
    range.addEventListener("input", () => {
      big.textContent = range.value + "%";
      win.clearTimeout(pending);
      pending = win.setTimeout(() => setLevel(browser, +range.value, null, remember.checked).then(r => note(r)), 40);
    });
    const info = h("p", "aki-v2-note", {}, "A limiter keeps loud parts clean above 100%.");
    const note = r => {
      if (r && r.skipped && !r.applied) {
        info.textContent = "This site's audio comes from another server that blocks boosting, so it stays at 100%.";
      } else if (r && r.skipped) {
        info.textContent = "Some audio on this page can't be boosted; the rest is.";
      }
    };
    note(st.skipped ? { skipped: st.skipped, applied: 1 } : null);
    body.replaceChildren(big, range, marks, presets, rememberRow, info);
    win.requestAnimationFrame(() => range.focus());
  }

  function openBooster(browser, anchor) {
    renderBooster(browser || gBrowser.selectedBrowser);
    U.open(panel, anchor || gBrowser.selectedTab);
  }

  // ------------------------------------------------------------ media hub

  const hub = U.panel("aki-media-hub", "Media hub");

  function audibleTabs() {
    return gBrowser.tabs.filter(
      t => t.hasAttribute("soundplaying") || t.hasAttribute("muted") || t.hasAttribute("activemedia-blocked") || levels.has(t.linkedBrowser)
    );
  }

  function renderHub() {
    const tabs = audibleTabs();
    const rows = [];
    if (!tabs.length) {
      rows.push(h("p", "aki-v2-empty", {}, "Nothing is playing in this window."));
    }
    for (const tab of tabs) {
      const b = tab.linkedBrowser;
      const st = levelOf(b);
      const row = h("div", "aki-hub-row");
      const title = h("button", "aki-hub-title", { type: "button", title: "Go to tab" });
      title.append(h("b", "", {}, tab.label || "Tab"), h("span", "", {}, U.hostOf(b)));
      title.addEventListener("click", () => {
        gBrowser.selectedTab = tab;
        hub.panel.hidePopup();
      });
      const ctl = h("div", "aki-hub-ctl");
      const playing = tab.hasAttribute("soundplaying");
      const pp = h("button", "aki-v2-iconbtn", { type: "button", "aria-label": playing ? "Pause" : "Play" }, playing ? "❚❚" : "▶");
      pp.addEventListener("click", () => {
        const mc = b.browsingContext?.mediaController;
        try {
          if (playing) {
            mc?.pause();
          } else {
            mc?.play();
          }
        } catch (e) {}
        win.setTimeout(renderHub, 300);
      });
      const mute = h("button", "aki-v2-iconbtn", { type: "button", "aria-pressed": String(tab.muted) }, tab.muted ? "Unmute" : "Mute");
      mute.addEventListener("click", () => {
        tab.toggleMuteAudio();
        renderHub();
      });
      const only = h("button", "aki-v2-iconbtn", { type: "button", title: "Mute every other tab" }, "Only this");
      only.addEventListener("click", () => {
        for (const t of audibleTabs()) {
          if (t !== tab && !t.muted) {
            t.toggleMuteAudio();
          }
        }
        if (tab.muted) {
          tab.toggleMuteAudio();
        }
        renderHub();
      });
      const vol = h("input", "aki-boost-range small", { type: "range", min: "0", max: "400", step: "5", value: String(st.pct), "aria-label": "Volume for " + tab.label });
      const pct = h("span", "aki-hub-pct", {}, st.pct + "%");
      vol.addEventListener("input", () => {
        pct.textContent = vol.value + "%";
        setLevel(b, +vol.value);
      });
      const speedSel = h("select", "aki-hub-speed", { "aria-label": "Speed" });
      for (const r of [0.75, 1, 1.25, 1.5, 2, 3]) {
        const o = h("option", "", { value: String(r) }, r + "×");
        if (r === 1) {
          o.selected = true;
        }
        speedSel.appendChild(o);
      }
      speedSel.addEventListener("change", () => U.ask(b, "AkiPage:Speed", { rate: +speedSel.value }));
      const skip = h("button", "aki-v2-iconbtn", { type: "button", "aria-pressed": String(skipOn.has(b)) }, "Skip silence");
      skip.addEventListener("click", async () => {
        const on = !skipOn.has(b);
        if (on) {
          skipOn.add(b);
        } else {
          skipOn.delete(b);
        }
        await U.ask(b, "AkiPage:SkipSilence", { on });
        renderHub();
      });
      ctl.append(pp, mute, only, vol, pct, speedSel, skip);
      row.append(title, ctl);
      rows.push(row);
    }
    hub.body.replaceChildren(...rows);
  }

  function openHub() {
    renderHub();
    U.open(hub.panel, doc.getElementById("aki-media-pill") || doc.getElementById("urlbar"));
  }

  // ----------------------------------------------------------- wiring

  U.key("boost-open", "V", "alt,shift", () => openBooster());
  U.key("boost-up", "VK_UP", "alt,shift", async () => {
    const b = gBrowser.selectedBrowser;
    const n = stepBoost(levelOf(b).pct, 1);
    await setLevel(b, n);
    U.toast(`Volume ${n}%`);
  });
  U.key("boost-down", "VK_DOWN", "alt,shift", async () => {
    const b = gBrowser.selectedBrowser;
    const n = stepBoost(levelOf(b).pct, -1);
    await setLevel(b, n);
    U.toast(`Volume ${n}%`);
  });
  U.key("media-hub", "M", "alt,shift", openHub);

  const tabMenu = doc.getElementById("tabContextMenu");
  if (tabMenu) {
    const it = xul("menuitem", { id: "aki-boost-tabmenu", label: "Volume…", class: "aki-v2-menuitem" });
    it.addEventListener("command", () => openBooster(win.TabContextMenu?.contextTab?.linkedBrowser));
    tabMenu.appendChild(it);
  }

  bus.on("AkiPage:Shown", async browser => {
    const host = U.hostOf(browser);
    const saved = store.data.sites[host];
    const st = levels.get(browser);
    if (saved) {
      await setLevel(browser, saved.pct, saved.preset, false);
    } else if (st && (st.pct !== 100 || st.preset !== "off")) {
      // New site in a boosted tab: back to normal.
      levels.delete(browser);
      badge(gBrowser.getTabForBrowser(browser));
    }
    if (skipOn.has(browser)) {
      U.ask(browser, "AkiPage:SkipSilence", { on: true });
    }
  });
  bus.on("AkiPage:SpeedShown", (_b, d) => U.toast(`Speed ${d.rate}×`, [], 1200));

  return { openBooster, openHub };
}
