/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at http://mozilla.org/MPL/2.0/. */

/**
 * AkiMedia — "now playing" for Aki, per browser window. Imported from
 * ZenPreloadedScripts.js with { global: "current" } once the window loads.
 *
 * Two pieces, both picked by the user from the 2026-12-06 mockups:
 *
 *  1. Tab waveform (pref aki.media.tab-waveform): a tab with media gets a
 *     small animated bar graph next to its title (click it to mute), a thin
 *     progress line along its bottom edge, and, on hover, inline controls:
 *     previous / play-pause / next / mute. Zen's own media card at the bottom
 *     of the sidebar is hidden while this is on (camera/mic sharing cards stay).
 *
 *  2. Address bar pill (pref aki.media.urlbar-pill): while anything in this
 *     window has media, a pill with a bar graph and the title sits in the
 *     address bar. Clicking it opens a panel listing every media tab with
 *     play/pause, mute, go to tab and picture-in-picture.
 *
 * Media state comes from each tab's MediaController (the same object Zen's
 * media card and the OS media keys use), so play/pause/next work for sites
 * that support media sessions; mute works for every tab.
 *
 * Short sounds (notification pings) are ignored: a tab only counts once its
 * audio has kept playing for a second, the same rule Zen's card uses.
 *
 * STATUS: written against the Zen/Firefox APIs in this tree; needs a build to
 * verify (CLAUDE.md §6).
 */

import {
  progressAt,
  formatTime,
  shortTitle,
  mediaTitle,
  orderEntries,
} from "chrome://browser/content/aki/aki-media-state.mjs";

const PREF_WAVE = "aki.media.tab-waveform";
const PREF_PILL = "aki.media.urlbar-pill";
const HTML = "http://www.w3.org/1999/xhtml";
const PING_MS = 1000;
const QUIET_DROP_MS = 3000;

function h(tag, cls, attrs) {
  const el = document.createElementNS(HTML, tag);
  if (cls) {
    el.className = cls;
  }
  for (const [k, v] of Object.entries(attrs || {})) {
    el.setAttribute(k, v);
  }
  return el;
}

function hostOf(tab) {
  try {
    return tab.linkedBrowser.currentURI.host.replace(/^www\./, "");
  } catch (e) {
    return "";
  }
}

class AkiMediaController {
  /** @type {Map<Element, object>} tab -> entry */
  #entries = new Map();
  #pending = new Map(); // tab -> timeout id (ping filter)
  #dropTimers = new Map(); // tab -> timeout id (sound stopped, no controller)
  #ticker = null;
  #pill = null;
  #panel = null;
  #pip = undefined;
  #prefObserver = null;

  init() {
    const root = document.documentElement;
    const syncPrefs = () => {
      root.toggleAttribute("aki-tab-waveform", Services.prefs.getBoolPref(PREF_WAVE, true));
      root.toggleAttribute("aki-media-pill", Services.prefs.getBoolPref(PREF_PILL, true));
      this.#renderPill();
    };
    this.#prefObserver = syncPrefs;
    Services.prefs.addObserver(PREF_WAVE, syncPrefs);
    Services.prefs.addObserver(PREF_PILL, syncPrefs);

    this.#buildPill();
    syncPrefs();

    window.addEventListener("TabAttrModified", e => this.#onAttr(e));
    window.addEventListener("TabClose", e => this.#drop(e.target));
    window.addEventListener("TabBrowserDiscarded", e => this.#drop(e.target));
    window.addEventListener("TabSelect", () => this.#renderPill());
    // A tab dragged in from another window brings its sound with it.
    window.addEventListener("TabOpen", e => {
      const tab = e.target;
      setTimeout(() => {
        if (tab.isConnected && tab.hasAttribute("soundplaying")) this.#consider(tab);
      }, PING_MS + 500);
    });

    // Tabs already making sound when the window finished loading.
    for (const tab of gBrowser.tabs) {
      if (tab.hasAttribute("soundplaying")) {
        this.#consider(tab);
      }
    }

    window.addEventListener(
      "unload",
      () => {
        Services.prefs.removeObserver(PREF_WAVE, this.#prefObserver);
        Services.prefs.removeObserver(PREF_PILL, this.#prefObserver);
        clearInterval(this.#ticker);
        for (const id of this.#pending.values()) clearTimeout(id);
        for (const id of this.#dropTimers.values()) clearTimeout(id);
        for (const tab of [...this.#entries.keys()]) this.#drop(tab);
      },
      { once: true }
    );
  }

  // ---------------------------------------------------------------- tracking

  #onAttr(event) {
    const tab = event.target;
    const changed = (event.detail && event.detail.changed) || [];
    if (changed.includes("soundplaying")) {
      if (tab.hasAttribute("soundplaying")) {
        clearTimeout(this.#dropTimers.get(tab));
        this.#dropTimers.delete(tab);
        this.#consider(tab);
      } else if (this.#entries.has(tab)) {
        // Paused media keeps its controller active; a tab with no controller
        // (plain <audio> without a session) goes away once it stays quiet.
        this.#refreshController(tab);
        const entry = this.#entries.get(tab);
        if (entry && !entry.ctrl) {
          entry.playing = false;
          this.#render(tab);
          this.#dropTimers.set(tab, setTimeout(() => {
            this.#dropTimers.delete(tab);
            if (!tab.hasAttribute("soundplaying")) this.#drop(tab);
          }, QUIET_DROP_MS));
        }
      }
    }
    if (this.#entries.has(tab) && (changed.includes("muted") || changed.includes("label") || changed.includes("image"))) {
      this.#render(tab);
    }
  }

  // Wait a second before treating a tab as "playing" so pings never show.
  #consider(tab) {
    const known = this.#entries.get(tab);
    if (known) {
      this.#refreshController(tab);
      if (!known.ctrl) known.playing = tab.hasAttribute("soundplaying");
      this.#render(tab);
      return;
    }
    if (this.#pending.has(tab)) {
      return;
    }
    this.#pending.set(tab, setTimeout(() => {
      this.#pending.delete(tab);
      if (!tab.isConnected || tab.closing) {
        return;
      }
      const ctrl = this.#controllerFor(tab);
      if (tab.hasAttribute("soundplaying") || (ctrl && ctrl.isPlaying)) {
        this.#add(tab);
      }
    }, PING_MS));
  }

  #controllerFor(tab) {
    try {
      const c = tab.linkedBrowser && tab.linkedBrowser.browsingContext && tab.linkedBrowser.browsingContext.mediaController;
      return c && c.isActive ? c : null;
    } catch (e) {
      return null;
    }
  }

  #add(tab) {
    const entry = {
      tab,
      ctrl: null,
      listeners: null,
      playing: tab.hasAttribute("soundplaying"),
      meta: null,
      position: 0,
      duration: 0,
      rate: 1,
      at: 0,
      since: Date.now(),
      els: null,
    };
    this.#entries.set(tab, entry);
    this.#refreshController(tab);
    this.#ensureTabUI(entry);
    this.#render(tab);
    this.#tick();
  }

  // The controller belongs to the tab's top browsing context, which is
  // replaced on some navigations, so re-resolve it whenever state changes.
  #refreshController(tab) {
    const entry = this.#entries.get(tab);
    if (!entry) {
      return;
    }
    const ctrl = this.#controllerFor(tab);
    if (ctrl === entry.ctrl) {
      return;
    }
    this.#detach(entry);
    entry.ctrl = ctrl;
    if (!ctrl) {
      return;
    }
    const L = {
      playbackstatechange: () => {
        entry.playing = !!ctrl.isPlaying;
        entry.position = this.#estimate(entry);
        entry.at = Date.now();
        if (entry.playing) entry.since = Date.now();
        this.#render(tab);
        this.#tick();
      },
      positionstatechange: e => {
        entry.position = Number(e.position) || 0;
        entry.duration = Number(e.duration) || 0;
        entry.rate = Number(e.playbackRate) || 1;
        entry.at = Date.now();
        this.#render(tab);
      },
      metadatachange: () => {
        entry.meta = this.#readMeta(ctrl);
        this.#render(tab);
      },
      supportedkeyschange: () => this.#render(tab),
      deactivated: () => {
        this.#detach(entry);
        entry.ctrl = null;
        if (!tab.hasAttribute("soundplaying")) {
          this.#drop(tab);
        } else {
          this.#render(tab);
        }
      },
    };
    for (const [type, fn] of Object.entries(L)) {
      ctrl.addEventListener(type, fn);
    }
    entry.listeners = L;
    entry.playing = !!ctrl.isPlaying || tab.hasAttribute("soundplaying");
    entry.meta = this.#readMeta(ctrl);
    try {
      const p = ctrl.getPositionState();
      entry.position = Number(p.position) || 0;
      entry.duration = Number(p.duration) || 0;
      entry.rate = Number(p.playbackRate) || 1;
      entry.at = Date.now();
    } catch (e) {
      entry.duration = 0;
    }
  }

  #detach(entry) {
    if (entry.ctrl && entry.listeners) {
      for (const [type, fn] of Object.entries(entry.listeners)) {
        try {
          entry.ctrl.removeEventListener(type, fn);
        } catch (e) {}
      }
    }
    entry.listeners = null;
  }

  #readMeta(ctrl) {
    try {
      return ctrl.getMetadata();
    } catch (e) {
      return null;
    }
  }

  #estimate(entry) {
    const p = progressAt(entry, Date.now());
    return p == null ? entry.position : p * entry.duration;
  }

  #drop(tab) {
    clearTimeout(this.#pending.get(tab));
    this.#pending.delete(tab);
    clearTimeout(this.#dropTimers.get(tab));
    this.#dropTimers.delete(tab);
    const entry = this.#entries.get(tab);
    if (!entry) {
      return;
    }
    this.#detach(entry);
    this.#entries.delete(tab);
    if (entry.els) {
      for (const el of Object.values(entry.els)) el.remove();
    }
    tab.removeAttribute("aki-media");
    tab.removeAttribute("aki-media-playing");
    tab.removeAttribute("aki-media-progress");
    this.#renderPill();
    this.#tick();
  }

  // One 1 s ticker for every progress line, only while something plays.
  #tick() {
    const anyPlaying = [...this.#entries.values()].some(e => e.playing && e.duration);
    if (anyPlaying && !this.#ticker) {
      this.#ticker = setInterval(() => {
        for (const e of this.#entries.values()) this.#renderProgress(e);
        if (this.#panel && this.#panel.state === "open") this.#renderPanel();
      }, 1000);
    } else if (!anyPlaying && this.#ticker) {
      clearInterval(this.#ticker);
      this.#ticker = null;
    }
  }

  // ----------------------------------------------------------- tab waveform

  #ensureTabUI(entry) {
    const tab = entry.tab;
    const content = tab.querySelector(".tab-content");
    if (!content || entry.els) {
      return;
    }
    const wave = h("button", "aki-wave", { type: "button", tabindex: "-1" });
    for (let i = 0; i < 4; i++) wave.appendChild(h("i"));
    const controls = h("span", "aki-wave-controls");
    const mk = (act, label) => {
      const b = h("button", "aki-wave-btn", { type: "button", tabindex: "-1", "data-act": act, title: label, "aria-label": label });
      controls.appendChild(b);
      return b;
    };
    mk("prev", "Previous");
    mk("toggle", "Play or pause");
    mk("next", "Next");
    mk("mute", "Mute tab");
    const progress = h("span", "aki-wave-progress", { "aria-hidden": "true" });
    progress.appendChild(h("span"));

    // Keep clicks on our controls from selecting, dragging or closing the tab.
    for (const el of [wave, controls]) {
      for (const type of ["mousedown", "mouseup", "pointerdown", "dblclick", "auxclick", "dragstart"]) {
        el.addEventListener(type, ev => {
          ev.stopPropagation();
          if (type === "mousedown" || type === "dragstart") ev.preventDefault();
        });
      }
    }
    wave.addEventListener("click", ev => {
      ev.stopPropagation();
      this.#act(tab, "mute");
    });
    controls.addEventListener("click", ev => {
      ev.stopPropagation();
      const b = ev.target.closest("[data-act]");
      if (b && !b.disabled) this.#act(tab, b.dataset.act);
    });

    const close = content.querySelector(".tab-close-button");
    content.insertBefore(wave, close);
    content.insertBefore(controls, close);
    content.appendChild(progress);
    entry.els = { wave, controls, progress };
  }

  #act(tab, act) {
    const entry = this.#entries.get(tab);
    if (!entry) {
      return;
    }
    const ctrl = entry.ctrl;
    const keys = (ctrl && ctrl.supportedKeys) || [];
    try {
      if (act === "mute") {
        tab.toggleMuteAudio();
      } else if (act === "toggle" && ctrl) {
        if (ctrl.isPlaying) ctrl.pause("user");
        else ctrl.play();
      } else if (act === "prev" && keys.includes("previoustrack")) {
        ctrl.prevTrack();
      } else if (act === "next" && keys.includes("nexttrack")) {
        ctrl.nextTrack();
      } else if (act === "goto") {
        if (window.gZenWorkspaces && gZenWorkspaces.switchTabIfNeeded) gZenWorkspaces.switchTabIfNeeded(tab);
        else gBrowser.selectedTab = tab;
        if (this.#panel) this.#panel.hidePopup();
      } else if (act === "pip") {
        tab.linkedBrowser.browsingContext.currentWindowGlobal
          .getActor("PictureInPictureLauncher")
          .sendAsyncMessage("PictureInPicture:KeyToggle");
        if (this.#panel) this.#panel.hidePopup();
      }
    } catch (e) {
      console.error("AkiMedia: " + act, e);
    }
    // Mute changes arrive through TabAttrModified; render now as well so the
    // button flips without waiting.
    this.#render(tab);
  }

  #render(tab) {
    const entry = this.#entries.get(tab);
    if (!entry) {
      return;
    }
    tab.setAttribute("aki-media", "true");
    tab.toggleAttribute("aki-media-playing", !!entry.playing);
    const muted = tab.hasAttribute("muted");
    if (entry.els) {
      const { wave, controls } = entry.els;
      const title = mediaTitle(entry.meta, tab.label);
      wave.setAttribute("title", (muted ? "Unmute · " : "Mute · ") + title);
      wave.setAttribute("aria-label", muted ? "Unmute tab" : "Mute tab");
      const keys = (entry.ctrl && entry.ctrl.supportedKeys) || [];
      for (const b of controls.querySelectorAll("[data-act]")) {
        const a = b.dataset.act;
        if (a === "prev") b.disabled = !keys.includes("previoustrack");
        if (a === "next") b.disabled = !keys.includes("nexttrack");
        if (a === "toggle") {
          b.disabled = !entry.ctrl;
          b.setAttribute("state", entry.playing ? "pause" : "play");
          b.setAttribute("title", entry.playing ? "Pause" : "Play");
        }
        if (a === "mute") {
          b.setAttribute("state", muted ? "muted" : "on");
          b.setAttribute("title", muted ? "Unmute tab" : "Mute tab");
        }
      }
    }
    this.#renderProgress(entry);
    this.#renderPill();
  }

  #renderProgress(entry) {
    if (!entry.els) {
      return;
    }
    const p = progressAt(entry, Date.now());
    entry.tab.toggleAttribute("aki-media-progress", p != null);
    entry.els.progress.firstChild.style.transform = "scaleX(" + (p == null ? 0 : p.toFixed(4)) + ")";
  }

  // -------------------------------------------------------- address bar pill

  #buildPill() {
    const host =
      document.getElementById("page-action-buttons") ||
      document.querySelector("#urlbar .urlbar-input-container");
    if (!host) {
      return;
    }
    const pill = h("button", "aki-media-pill", { id: "aki-media-pill", type: "button", hidden: "true" });
    const eq = h("span", "aki-wave aki-pill-eq", { "aria-hidden": "true" });
    for (let i = 0; i < 4; i++) eq.appendChild(h("i"));
    pill.append(eq, h("span", "aki-media-pill-label"));
    pill.addEventListener("mousedown", e => e.stopPropagation());
    pill.addEventListener("click", e => {
      e.stopPropagation();
      this.#togglePanel();
    });
    host.prepend(pill);
    this.#pill = pill;
  }

  #sorted() {
    return orderEntries([...this.#entries.values()]);
  }

  #renderPill() {
    const pill = this.#pill;
    if (!pill) {
      return;
    }
    const on = Services.prefs.getBoolPref(PREF_PILL, true);
    const list = this.#sorted();
    const front = list[0];
    if (!on || !front) {
      pill.hidden = true;
      if (this.#panel && this.#panel.state === "open") this.#panel.hidePopup();
      return;
    }
    pill.hidden = false;
    pill.toggleAttribute("playing", !!front.playing && !front.tab.hasAttribute("muted"));
    const title = mediaTitle(front.meta, front.tab.label);
    const more = list.length > 1 ? " +" + (list.length - 1) : "";
    pill.querySelector(".aki-media-pill-label").textContent = shortTitle(title) + more;
    pill.setAttribute("title", "Now playing: " + title + (more ? " and " + (list.length - 1) + " more" : ""));
    pill.setAttribute("aria-label", pill.getAttribute("title"));
    if (this.#panel && this.#panel.state === "open") this.#renderPanel();
  }

  #togglePanel() {
    if (!this.#panel) {
      const panel = document.createXULElement("panel");
      panel.id = "aki-media-panel";
      panel.setAttribute("type", "arrow");
      panel.setAttribute("role", "dialog");
      panel.setAttribute("aria-label", "Now playing");
      panel.setAttribute("noautofocus", "true");
      panel.appendChild(h("div", "aki-media-panel-body"));
      panel.addEventListener("click", e => {
        const b = e.target.closest("[data-act]");
        if (!b || b.disabled) return;
        const entry = [...this.#entries.values()].find(x => String(x.id) === b.dataset.id);
        if (entry) this.#act(entry.tab, b.dataset.act);
      });
      (document.getElementById("mainPopupSet") || document.documentElement).appendChild(panel);
      this.#panel = panel;
    }
    if (this.#panel.state === "open" || this.#panel.state === "showing") {
      this.#panel.hidePopup();
      return;
    }
    this.#renderPanel();
    this.#panel.openPopup(this.#pill, "bottomright topright", 0, 4, false, false);
  }

  #canPip(tab) {
    if (this.#pip === undefined) {
      try {
        this.#pip = ChromeUtils.importESModule(
          "moz-src:///toolkit/components/pictureinpicture/PictureInPicture.sys.mjs"
        ).PictureInPicture;
      } catch (e) {
        this.#pip = null;
      }
    }
    try {
      return !!this.#pip && this.#pip.getEligiblePipVideoCount(tab.linkedBrowser).totalPipCount > 0;
    } catch (e) {
      return false;
    }
  }

  #renderPanel() {
    const body = this.#panel.querySelector(".aki-media-panel-body");
    body.textContent = "";
    const list = this.#sorted();
    const head = h("div", "aki-media-panel-head");
    head.textContent = list.length === 1 ? "Playing in 1 tab" : "Playing in " + list.length + " tabs";
    body.appendChild(head);
    let n = 0;
    for (const entry of list) {
      entry.id = entry.id || ++AkiMediaController.nextId;
      const tab = entry.tab;
      const muted = tab.hasAttribute("muted");
      const row = h("div", "aki-media-row");
      row.toggleAttribute("playing", !!entry.playing);
      const icon = h("img", "aki-media-row-icon", { alt: "" });
      const src = tab.getAttribute("image");
      if (src) icon.src = src;
      const text = h("div", "aki-media-row-text");
      const t1 = h("div", "aki-media-row-title");
      t1.textContent = mediaTitle(entry.meta, tab.label);
      const t2 = h("div", "aki-media-row-sub");
      const bits = [];
      if (entry.meta && entry.meta.artist) bits.push(entry.meta.artist);
      bits.push(hostOf(tab));
      const p = progressAt(entry, Date.now());
      if (p != null) bits.push(formatTime(p * entry.duration) + " / " + formatTime(entry.duration));
      if (!entry.playing) bits.push("paused");
      t2.textContent = bits.filter(Boolean).join(" · ");
      text.append(t1, t2);
      const btn = (act, label, extra) => {
        const b = h("button", "aki-media-row-btn", { type: "button", "data-act": act, "data-id": String(entry.id), title: label, "aria-label": label, ...(extra || {}) });
        return b;
      };
      const toggle = btn("toggle", entry.playing ? "Pause" : "Play", { state: entry.playing ? "pause" : "play" });
      toggle.disabled = !entry.ctrl;
      row.append(icon, text, toggle);
      const actions = h("div", "aki-media-row-actions");
      const mute = btn("mute", muted ? "Unmute" : "Mute");
      mute.textContent = muted ? "Unmute" : "Mute";
      const go = btn("goto", "Go to tab");
      go.textContent = "Go to tab";
      actions.append(mute, go);
      if (this.#canPip(tab)) {
        const pip = btn("pip", "Pop out (picture in picture)");
        pip.textContent = "Pop out";
        actions.append(pip);
      }
      const wrap = h("div", "aki-media-item");
      wrap.append(row, actions);
      body.appendChild(wrap);
      n++;
    }
    if (!n) {
      this.#panel.hidePopup();
    }
  }
}
AkiMediaController.nextId = 0;

new AkiMediaController().init();
