/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at http://mozilla.org/MPL/2.0/. */

/**
 * Aki update check — Phase 1, notify-only. Aki NEVER downloads or installs
 * anything here: it checks the GitHub releases list once a day and, if a
 * strictly-newer version exists, shows a quiet badge on the Aki mark and a row
 * in Settings → About. A human clicks Download, which opens the release page.
 *
 * Imported per window from ZenPreloadedScripts.js with { global: "current" }.
 * The daily network call is gated on the `aki.update.check.last` timestamp, so
 * across many windows only the first one past 24 h actually fetches. Private
 * windows never check. All DOM lookups are guarded: if a Zen/Aki id has moved,
 * the badge simply does not draw and nothing else breaks.
 *
 * Security (docs/research/auto-updates.md §4): HTTPS only, host pinned in code
 * (api.github.com), credentials omitted, strictly-newer compare (no
 * downgrade), and a kill switch (aki.update.check.enabled). The compare and
 * host pinning live in the pure, unit-tested aki-update-logic.mjs.
 *
 * STATUS: written; needs a build to verify (the fetch, the badge draw, the
 * pref observer and the Settings/About rows are all unverified without a run).
 */

import {
  RELEASES_URL,
  isAllowedApiUrl,
  isNewer,
  pickUpdate,
  takeSetupOptOut,
} from "chrome://browser/content/aki/aki-update-logic.mjs";

const PREF_ENABLED = "aki.update.check.enabled";
// Exactly-one-of invariant: the notify-only GitHub check and the real Gecko
// MAR updater must never both be live, or a user sees two update flows. When
// the Gecko updater is on this module stands down completely — no check, no
// badge — regardless of PREF_ENABLED. Today the Gecko updater is off (dead
// .invalid URL, docs/research/mar-updates.md), so this changes nothing in a
// build; it is the safety belt for the 2.0.2 build that flips the updater on.
const PREF_GECKO_UPDATER = "aki.update.gecko-updater.enabled";
const PREF_PRERELEASES = "aki.update.check.prereleases";
const PREF_LAST = "aki.update.check.last";
const PREF_AVAILABLE = "aki.update.check.available";
const PREF_DISMISSED = "aki.update.check.dismissed";

const DAY_SECONDS = 24 * 60 * 60;
const STARTUP_DELAY_MS = 60 * 1000; // 60 s after window load, never at first paint
const MARK_ID = "aki-panel-entry-button"; // the Aki mark the badge sits on

class AkiUpdateController {
  #observing = false;

  init() {
    this.#applySetupChoice();

    // Stand down entirely when the real Gecko MAR updater is on, so the two
    // update flows are never both live (exactly-one-of). Fail safe: on any
    // error reading the pref, assume off and keep the notify-only path.
    try {
      if (Services.prefs.getBoolPref(PREF_GECKO_UPDATER, false)) {
        return;
      }
    } catch (e) {}

    // Never check from a private window, and never badge one.
    try {
      const { PrivateBrowsingUtils } = ChromeUtils.importESModule(
        "resource://gre/modules/PrivateBrowsingUtils.sys.mjs"
      );
      if (PrivateBrowsingUtils.isWindowPrivate(window)) {
        return;
      }
    } catch (e) {}

    // Draw from whatever the last check already found, and keep the badge in
    // step if another window's check updates the pref while this one is open.
    this.#drawBadge();
    if (!this.#observing) {
      Services.prefs.addObserver(PREF_AVAILABLE, this);
      Services.prefs.addObserver(PREF_DISMISSED, this);
      this.#observing = true;
      window.addEventListener(
        "unload",
        () => {
          try {
            Services.prefs.removeObserver(PREF_AVAILABLE, this);
            Services.prefs.removeObserver(PREF_DISMISSED, this);
          } catch (e) {}
        },
        { once: true }
      );
    }

    // Schedule the once-a-day check well after first paint.
    window.setTimeout(() => this.maybeCheck(), STARTUP_DELAY_MS);
  }

  /** Setup's switch, before any check can run. Windows only; fails quietly. */
  #applySetupChoice() {
    if (Services.appinfo.OS !== "WINNT") {
      return;
    }
    const key = Cc["@mozilla.org/windows-registry-key;1"].createInstance(
      Ci.nsIWindowsRegKey
    );
    try {
      key.open(
        Ci.nsIWindowsRegKey.ROOT_KEY_CURRENT_USER,
        "Software\\AkiBrowser",
        Ci.nsIWindowsRegKey.ACCESS_ALL
      );
    } catch (e) {
      return; // no such key: setup left no choice
    }
    try {
      if (takeSetupOptOut(key)) {
        Services.prefs.setBoolPref(PREF_ENABLED, false);
      }
    } catch (e) {
      console.error("Aki: couldn't read setup's update choice", e);
    } finally {
      key.close();
    }
  }

  observe() {
    this.#drawBadge();
  }

  get currentVersion() {
    try {
      return Services.appinfo.version;
    } catch (e) {
      return "";
    }
  }

  /** The tag to surface, or "" — available, newer than us, and not dismissed. */
  #pending() {
    const available = Services.prefs.getStringPref(PREF_AVAILABLE, "");
    if (!available) {
      return "";
    }
    const dismissed = Services.prefs.getStringPref(PREF_DISMISSED, "");
    if (available === dismissed) {
      return "";
    }
    return isNewer(this.currentVersion, available) ? available : "";
  }

  #drawBadge() {
    const mark = document.getElementById(MARK_ID);
    if (!mark) {
      return;
    }
    if (this.#pending()) {
      mark.setAttribute("aki-update", "true");
      // Literal string, matching AkiPanel's own chrome tooltips ("Aki"); the
      // localized sentence lives in the Settings/About row.
      mark.setAttribute("tooltiptext", "Update available");
    } else {
      mark.removeAttribute("aki-update");
      mark.setAttribute("tooltiptext", "Aki");
    }
  }

  async maybeCheck() {
    try {
      if (!Services.prefs.getBoolPref(PREF_ENABLED, true)) {
        return;
      }
      // Offline? Try again next window/day, never error out.
      if (Services.io.offline) {
        return;
      }
      const now = Math.floor(Date.now() / 1000);
      const last = Services.prefs.getIntPref(PREF_LAST, 0);
      if (last && now - last < DAY_SECONDS) {
        return;
      }
      // Claim the slot BEFORE the network call so other open windows see a
      // fresh timestamp and don't also fetch (keeps us to ~1 call/day/IP).
      Services.prefs.setIntPref(PREF_LAST, now);

      if (!isAllowedApiUrl(RELEASES_URL)) {
        return; // belt and braces; RELEASES_URL is a constant
      }
      const resp = await fetch(RELEASES_URL, {
        method: "GET",
        credentials: "omit", // no cookies, no identifiers beyond the default UA
        cache: "no-store",
        redirect: "error", // a redirect off api.github.com must never be followed
        headers: { Accept: "application/vnd.github+json" },
      });
      if (!resp.ok) {
        return;
      }
      // Belt to the redirect:"error" braces: if anything still landed us on a
      // host other than the pinned API, drop the response unread.
      if (!isAllowedApiUrl(resp.url)) {
        return;
      }
      const releases = await resp.json();
      const prereleases = Services.prefs.getBoolPref(PREF_PRERELEASES, true);
      const hit = pickUpdate(releases, this.currentVersion, { prereleases });
      // Store the tag (or clear it if we're already current). The pref observer
      // redraws the badge in every open window.
      Services.prefs.setStringPref(PREF_AVAILABLE, hit ? hit.tag : "");
    } catch (e) {
      // A failed check is never user-visible and never throws into startup.
      console.error("Aki: update check failed", e);
    }
  }
}

export const gAkiUpdate = new AkiUpdateController();
gAkiUpdate.init();
