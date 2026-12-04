/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at http://mozilla.org/MPL/2.0/. */

/**
 * AkiSleepSaver — "a tab that sets like the sun" (design feature 5), per
 * browser window. Imported from ZenPreloadedScripts.js with
 * { global: "current" }.
 *
 * Aki already unloads background tabs under memory pressure
 * (browser.tabs.unloadOnLowMemory, prefs/zen/aki-features.yaml). This makes
 * that visible:
 *   Awake → Setting (600 ms violet wash, aki-unload="setting")
 *         → Resting (greyed icon, italic title, dusk arc, aki-resting="true").
 *   A quiet note at the bottom of the sidebar, once per batch, gone after 4 s:
 *   "3 tabs resting · 312 MB freed  Undo". Undo reloads (wakes) that batch.
 *
 * It also publishes window.AkiStats.summary() for the start page: memory
 * rested today and trackers blocked today.
 *
 * Memory per tab is an ESTIMATE (the tab's process is gone by the time the
 * discard event fires); see ESTIMATED_MB_PER_TAB. Needs a build to verify.
 */

import { accumulate, formatSaved } from "chrome://browser/content/aki/aki-sleep-stats.mjs";

const PREF_ENABLED = "aki.sleep-saver.enabled";
const PREF_STATE = "aki.sleep-saver.state"; // JSON {dayKey, mb, count}
const ESTIMATED_MB_PER_TAB = 100;
const SETTING_MS = 600;
const BATCH_MS = 1500;
const NOTE_MS = 4000;

function todayKey() {
  const d = new Date();
  return d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0");
}

class AkiSleepSaverController {
  #state = null;
  #batch = [];
  #batchTimer = null;
  #noteTimer = null;
  #trackersToday = 0;
  #trackerTimer = null;

  init() {
    this.#load();
    const container = gBrowser.tabContainer;
    container.addEventListener("TabBrowserDiscarded", e => this.#onDiscarded(e.target));
    // A resting tab wakes when it gets a browser again (selected or reloaded).
    container.addEventListener("TabBrowserInserted", e => this.#onWoke(e.target));
    container.addEventListener("TabSelect", e => this.#onWoke(e.target));

    window.AkiStats = { summary: () => this.summary() };
    this.#refreshTrackers();
    this.#trackerTimer = setInterval(() => this.#refreshTrackers(), 5 * 60 * 1000);
    window.addEventListener("unload", () => {
      clearInterval(this.#trackerTimer);
      clearTimeout(this.#batchTimer);
      clearTimeout(this.#noteTimer);
    }, { once: true });
  }

  summary() {
    const s = this.#state && this.#state.dayKey === todayKey() ? this.#state : { mb: 0, count: 0 };
    return {
      megabytesSavedBySleep: s.mb,
      savedLabel: formatSaved(s.mb),
      tabsSlept: s.count,
      trackersBlocked: this.#trackersToday,
    };
  }

  #onDiscarded(tab) {
    if (!Services.prefs.getBoolPref(PREF_ENABLED, true) || !tab) {
      return;
    }
    const mb = ESTIMATED_MB_PER_TAB;
    this.#state = accumulate(this.#state, mb, todayKey());
    this.#save();

    // Awake → Setting → Resting.
    tab.setAttribute("aki-unload", "setting");
    setTimeout(() => {
      if (tab.getAttribute("aki-unload") !== "setting") {
        return;
      }
      tab.removeAttribute("aki-unload");
      tab.setAttribute("aki-resting", "true");
      tab.querySelector(".tab-label")?.setAttribute("aki-saved-label", "Resting · saved ~" + mb + " MB");
    }, SETTING_MS);

    this.#batch.push({ tab, mb });
    clearTimeout(this.#batchTimer);
    this.#batchTimer = setTimeout(() => this.#showNote(), BATCH_MS);
  }

  #onWoke(tab) {
    if (!tab || !(tab.hasAttribute("aki-resting") || tab.hasAttribute("aki-unload"))) {
      return;
    }
    tab.removeAttribute("aki-resting");
    tab.removeAttribute("aki-unload");
    tab.querySelector(".tab-label")?.removeAttribute("aki-saved-label");
  }

  // Quiet note at the bottom of the sidebar, once per batch.
  #showNote() {
    const batch = this.#batch.splice(0);
    if (!batch.length) {
      return;
    }
    const total = batch.reduce((a, b) => a + b.mb, 0);
    let note = document.getElementById("aki-sleep-note");
    if (!note) {
      note = document.createXULElement("hbox");
      note.id = "aki-sleep-note";
      note.setAttribute("role", "status");
      note.setAttribute("aria-live", "polite");
      const text = document.createXULElement("label");
      text.className = "aki-sleep-note-text";
      const undo = document.createXULElement("button");
      undo.className = "aki-sleep-note-undo";
      undo.setAttribute("label", "Undo");
      note.append(text, undo);
      // Bottom of the sidebar, just above the footer buttons.
      const foot = document.getElementById("zen-sidebar-foot-buttons");
      if (foot) {
        foot.before(note);
      } else {
        document.getElementById("navigator-toolbox").appendChild(note);
      }
    }
    note.querySelector(".aki-sleep-note-text").setAttribute(
      "value",
      batch.length + (batch.length === 1 ? " tab" : " tabs") + " resting · ~" + formatSaved(total) + " freed"
    );
    note.querySelector(".aki-sleep-note-undo").onclick = () => {
      const tabs = batch.map(b => b.tab).filter(t => t.isConnected);
      tabs.forEach(t => this.#onWoke(t));
      try {
        gBrowser.reloadTabs(tabs);
      } catch (e) {
        console.error("Aki Sleep Saver: could not wake tabs", e);
      }
      note.hidden = true;
    };
    note.hidden = false;
    clearTimeout(this.#noteTimer);
    this.#noteTimer = setTimeout(() => (note.hidden = true), NOTE_MS);
  }

  async #refreshTrackers() {
    try {
      const db = Cc["@mozilla.org/tracking-db-service;1"].getService(Ci.nsITrackingDBService);
      const start = new Date();
      start.setHours(0, 0, 0, 0);
      const rows = await db.getEventsByDateRange(start.getTime(), Date.now());
      let n = 0;
      for (const row of rows) {
        n += row.getResultByName("count") || 0;
      }
      this.#trackersToday = n;
    } catch (e) {
      // Stats are a nicety; keep the last value.
    }
  }

  #load() {
    try {
      this.#state = JSON.parse(Services.prefs.getStringPref(PREF_STATE, "")) || null;
    } catch (_) {
      this.#state = null;
    }
  }

  #save() {
    try {
      Services.prefs.setStringPref(PREF_STATE, JSON.stringify(this.#state));
    } catch (_) {}
  }
}

export const gAkiSleepSaver = new AkiSleepSaverController();
gAkiSleepSaver.init();
