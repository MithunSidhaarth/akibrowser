/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at http://mozilla.org/MPL/2.0/. */

/**
 * AkiRecallStore — the on-device index behind Recall ("that recipe I saw
 * yesterday"). One JSON file in the profile, aki-recall.json, holding the
 * title, URL, time and the first ~2500 characters of readable text of pages
 * you visited (see AkiAIChild). Newest 3000 pages are kept. It never leaves
 * the device; clearing history or turning Recall off clears it.
 *
 * Recall is OFF by default and opt-in (C-08); the pref fallbacks here are
 * false so an undefined pref never indexes.
 *
 * Search is plain-words BM25 with time words (recallSearch in aki-ai-text).
 */

const lazy = {};
ChromeUtils.defineLazyGetter(lazy, "text", () =>
  ChromeUtils.importESModule("chrome://browser/content/aki/aki-ai-text.mjs")
);
ChromeUtils.defineESModuleGetters(lazy, {
  AsyncShutdown: "resource://gre/modules/AsyncShutdown.sys.mjs",
});

const FILE = "aki-recall.json";
const MAX = 3000;
const SAVE_DELAY_MS = 4000;
const PREF = "aki.ai.recall.enabled";

class RecallStore {
  #entries = null; // Map normalUrl -> {url,title,text,t}
  #loading = null;
  #saveTimer = null;
  #dirty = false;
  #observing = false;

  get #path() {
    return PathUtils.join(PathUtils.profileDir, FILE);
  }

  #observe() {
    if (this.#observing) {
      return;
    }
    this.#observing = true;
    Services.obs.addObserver(this, "browser:purge-session-history");
    Services.prefs.addObserver(PREF, this);
    // Flush through an AsyncShutdown blocker, not a quit-application-granted
    // observer (C-09): the blocker is awaited, so the last few seconds of
    // entries are not lost if the write is still in flight at exit.
    lazy.AsyncShutdown.profileBeforeChange.addBlocker(
      "Aki Recall: flush index",
      () => this.#flush()
    );
  }

  observe(subject, topic) {
    if (topic === "browser:purge-session-history") {
      this.clear();
    } else if (topic === "nsPref:changed" && !Services.prefs.getBoolPref(PREF, false)) {
      this.clear();
    }
  }

  async #load() {
    this.#observe();
    if (this.#entries) {
      return this.#entries;
    }
    if (!this.#loading) {
      this.#loading = (async () => {
        const map = new Map();
        try {
          const data = await IOUtils.readJSON(this.#path);
          for (const e of Array.isArray(data?.entries) ? data.entries : []) {
            if (e && typeof e.url === "string" && Number.isFinite(e.t)) {
              map.set(lazy.text.normalUrl(e.url), e);
            }
          }
        } catch (e) {
          // No file yet, or unreadable: start fresh.
        }
        // A clear() may have run while we were reading.
        if (!this.#entries) {
          this.#entries = map;
        }
        return this.#entries;
      })();
    }
    return this.#loading;
  }

  async add({ url, title, text }) {
    if (!Services.prefs.getBoolPref(PREF, false)) {
      return;
    }
    const map = await this.#load();
    const key = lazy.text.normalUrl(url);
    map.delete(key); // re-insert so Map order stays oldest -> newest
    map.set(key, { url, title, text, t: Date.now() });
    while (map.size > MAX) {
      map.delete(map.keys().next().value);
    }
    this.#scheduleSave();
  }

  async search(query, k = 8) {
    const map = await this.#load();
    return lazy.text.recallSearch([...map.values()], query, Date.now(), k);
  }

  async count() {
    return (await this.#load()).size;
  }

  async clear() {
    this.#entries = new Map();
    this.#loading = Promise.resolve(this.#entries);
    clearTimeout(this.#saveTimer);
    this.#saveTimer = null;
    this.#dirty = false;
    try {
      await IOUtils.remove(this.#path, { ignoreAbsent: true });
    } catch (e) {
      console.error("Aki Recall: could not remove", e);
    }
  }

  #scheduleSave() {
    this.#dirty = true;
    if (this.#saveTimer) {
      return;
    }
    this.#saveTimer = setTimeout(() => {
      this.#saveTimer = null;
      this.#flush();
    }, SAVE_DELAY_MS);
  }

  #flush() {
    if (!this.#dirty || !this.#entries) {
      return Promise.resolve();
    }
    this.#dirty = false;
    clearTimeout(this.#saveTimer);
    this.#saveTimer = null;
    return IOUtils.writeJSON(
      this.#path,
      { version: 1, entries: [...this.#entries.values()] },
      { tmpPath: this.#path + ".tmp" }
    ).catch(e => console.error("Aki Recall: could not save", e));
  }
}

export const AkiRecallStore = new RecallStore();
