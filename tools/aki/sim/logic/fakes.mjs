// Fake Gecko pieces with failure injection, for the logic sims.
// Only what the sims need; add a method when a new scenario needs it.

/** Fake AddonManager. Set a flag, then call the code under test. */
export class FakeAddons {
  constructor() {
    this.list = new Map();          // id -> { id, version, userDisabled, privateAllowed }
    this.calls = [];                // every mutating call, in order
    this.failInstall = false;       // install() rejects
    this.failUpdate = false;        // update() rejects (offline)
    this.failEnable = false;        // enable() rejects
  }
  /** Put a healthy add-on in place. */
  seed(id, over = {}) { this.list.set(id, { id, version: "1.0.0", userDisabled: false, privateAllowed: true, ...over }); return this; }
  async get(id) { return this.list.get(id) || null; }
  async install(source) {
    this.calls.push(["install", source]);
    if (this.failInstall) throw new Error("install failed");
    const id = "uBlock0@raymondhill.net";
    this.list.set(id, { id, version: "1.0.0", userDisabled: false, privateAllowed: false });
    return this.list.get(id);
  }
  async enable(id) { this.calls.push(["enable", id]); if (this.failEnable) throw new Error("enable failed"); this.list.get(id).userDisabled = false; }
  async allowPrivate(id) { this.calls.push(["allowPrivate", id]); this.list.get(id).privateAllowed = true; }
  async update(id) { this.calls.push(["update", id]); if (this.failUpdate) throw new Error("offline"); }
  mutations() { return this.calls.filter(([n]) => n !== "update"); }
}

/** Fake Services.prefs: plain map. */
export class FakePrefs {
  constructor(init = {}) { this.m = new Map(Object.entries(init)); }
  getBool(k, d = false) { return this.m.has(k) ? this.m.get(k) : d; }
  setBool(k, v) { this.m.set(k, v); }
}
