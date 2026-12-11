/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at http://mozilla.org/MPL/2.0/. */

/**
 * AkiStore — small JSON files in the profile for the Aki v2 features, shared
 * by every window: aki-<name>.json. Writes are batched and flushed at quit.
 * Clearing history (browser:purge-session-history) empties the stores that
 * hold browsing traces (rewind, undo-text, watch history), not your own notes.
 *
 * Text you typed (Universal undo) is encrypted with the OS key store before
 * it touches disk and kept for one hour at most.
 */

const lazy = {};
ChromeUtils.defineESModuleGetters(lazy, {
  OSKeyStore: "resource://gre/modules/OSKeyStore.sys.mjs",
});

const SAVE_DELAY_MS = 2000;
const TRACE_STORES = new Set(["rewind", "undo-text", "watch"]);

class Store {
  constructor(name, fallback) {
    this.name = name;
    this.fallback = fallback;
    this.data = null;
    this._loading = null;
    this._timer = null;
    this._listeners = new Set();
  }

  get path() {
    return PathUtils.join(PathUtils.profileDir, `aki-${this.name}.json`);
  }

  async load() {
    if (this.data) {
      return this.data;
    }
    this._loading ??= (async () => {
      try {
        this.data = await IOUtils.readJSON(this.path);
      } catch (e) {
        this.data = structuredClone(this.fallback);
      }
      return this.data;
    })();
    return this._loading;
  }

  save() {
    clearTimeout(this._timer);
    this._timer = setTimeout(() => this.flush(), SAVE_DELAY_MS);
    for (const fn of this._listeners) {
      try {
        fn(this.data);
      } catch (e) {}
    }
  }

  async flush() {
    clearTimeout(this._timer);
    if (!this.data) {
      return;
    }
    try {
      await IOUtils.writeJSON(this.path, this.data, { tmpPath: this.path + ".tmp" });
    } catch (e) {
      console.error("AkiStore: could not write " + this.name, e);
    }
  }

  onChange(fn) {
    this._listeners.add(fn);
    return () => this._listeners.delete(fn);
  }

  async clear() {
    this.data = structuredClone(this.fallback);
    this.save();
  }
}

const stores = new Map();
let observing = false;

function observe() {
  if (observing) {
    return;
  }
  observing = true;
  Services.obs.addObserver(
    () => {
      for (const [name, s] of stores) {
        if (TRACE_STORES.has(name)) {
          s.clear();
        }
      }
      IOUtils.remove(PathUtils.join(PathUtils.profileDir, "aki-rewind"), { recursive: true, ignoreAbsent: true }).catch(
        () => {}
      );
    },
    "browser:purge-session-history"
  );
  Services.obs.addObserver(() => {
    for (const s of stores.values()) {
      s.flush();
    }
  }, "quit-application-granted");
}

export const AkiStore = {
  /** Get (and lazily load) a named store. `fallback` is its empty shape. */
  async open(name, fallback = {}) {
    observe();
    let s = stores.get(name);
    if (!s) {
      s = new Store(name, fallback);
      stores.set(name, s);
    }
    await s.load();
    return s;
  },

  async encrypt(text) {
    try {
      return await lazy.OSKeyStore.encrypt(text);
    } catch (e) {
      return null; // no key store: we simply do not keep it on disk
    }
  },

  async decrypt(cipher) {
    try {
      return await lazy.OSKeyStore.decrypt(cipher, false);
    } catch (e) {
      return null;
    }
  },

  /** Ask the OS (Windows Hello / PIN / password) to confirm it is you. */
  async verifyUser(message) {
    try {
      return await lazy.OSKeyStore.ensureLoggedIn(message, "Aki", null, true).then(r => !!r.authenticated);
    } catch (e) {
      return false;
    }
  },
};
