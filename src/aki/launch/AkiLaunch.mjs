/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at http://mozilla.org/MPL/2.0/. */

/**
 * AkiLaunch: the Apple-style launch animation, per browser window.
 * Imported from ZenPreloadedScripts.js with { global: "current" } as early
 * as possible (before the window's first paint), so the overlay is the
 * first thing the user sees instead of a half-built window.
 *
 *  1. Intro (~0.55 s): the Dawn Line "a" and "aki" fade and settle in over a
 *     dawn glow — a quick, compositor-only reveal (opacity/transform, no
 *     stroke draw-on, no blur), so the first frame never stutters.
 *  2. Hold until the window is ready (gZenStartup.promiseInitialized, i.e.
 *     layout + session restore done), capped at 0.8 s.
 *  3. Exit (~0.4 s): the overlay fades as the browser settles in behind it.
 *
 * Click or press any key to skip. Prefs (prefs/zen/aki-launch.yaml):
 *   aki.launch.enabled       on/off (default on)
 *   aki.launch.every-window  play for every new window, not just the first
 *
 * Skipped for the first-run welcome (it has its own intro), popups,
 * headless/automation runs and kiosk mode. Under prefers-reduced-motion it
 * shows the finished mark and crossfades, with no movement.
 *
 * STATUS: written against the Zen/Firefox APIs in this tree; the motion is
 * previewed in tools/aki/launch-preview.html. Needs a build to verify
 * (CLAUDE.md §6).
 */

import {
  createLaunchOverlay,
  playTracks,
} from "chrome://browser/content/aki/aki-launch-player.mjs";
import {
  TIMING,
  exitTracks,
  introSpeed,
  introTracks,
  reducedTracks,
  revealAt,
  shouldPlay,
} from "chrome://browser/content/aki/aki-launch-motion.mjs";

const PREF_ENABLED = "aki.launch.enabled";
const PREF_EVERY = "aki.launch.every-window";
// Must match kAkiWelcomeVersion in src/zen/common/modules/ZenStartup.mjs.
const AKI_WELCOME_VERSION = 2;

function welcomePending() {
  const P = Services.prefs;
  if (P.getBoolPref("zen.welcome-screen.always-show", false)) {
    return true;
  }
  let seenVersion = P.getIntPref("aki.welcome.version-seen", 0);
  if (!seenVersion && P.getBoolPref("aki.welcome.replayed-v1", false)) {
    seenVersion = 1;
  }
  return (
    seenVersion < AKI_WELCOME_VERSION ||
    !P.getBoolPref("zen.welcome-screen.seen", false)
  );
}

function isPopup() {
  if (document.documentElement.hasAttribute("zen-little-window")) {
    return true;
  }
  const hidden = document.documentElement.getAttribute("chromehidden") || "";
  return /\b(toolbar|menubar)\b/.test(hidden);
}

function isKiosk() {
  try {
    return !!window.BrowserHandler?.kiosk;
  } catch (e) {
    return false;
  }
}

function claimFirstWindow() {
  try {
    // Shared system global: one flag for the whole process.
    const { claimFirstWindow: claim } = ChromeUtils.importESModule(
      "chrome://browser/content/aki/aki-launch-state.mjs"
    );
    return claim();
  } catch (e) {
    console.error("AkiLaunch: state module failed, assuming first window", e);
    return true;
  }
}

function windowReady() {
  return new Promise(resolve => {
    const viaZen = () => {
      if (window.gZenStartup?.promiseInitialized) {
        window.gZenStartup.promiseInitialized.then(resolve, resolve);
        return true;
      }
      return false;
    };
    if (viaZen()) {
      return;
    }
    // gZenStartup is created by a later script; fall back to the window's
    // load + delayed startup if it never appears.
    window.addEventListener(
      "load",
      () => {
        if (viaZen()) {
          return;
        }
        if (window.gBrowserInit?.delayedStartupFinished) {
          resolve();
          return;
        }
        const obs = (subject, topic) => {
          if (subject == window) {
            Services.obs.removeObserver(obs, topic);
            resolve();
          }
        };
        Services.obs.addObserver(obs, "browser-delayed-startup-finished");
      },
      { once: true }
    );
  });
}

class AkiLaunchController {
  #overlay = null;
  #intro = null;
  #skipped = false;
  #skip = null;

  start() {
    let play = false;
    try {
      const firstWindow = claimFirstWindow();
      play = shouldPlay({
        enabled: Services.prefs.getBoolPref(PREF_ENABLED, true),
        everyWindow: Services.prefs.getBoolPref(PREF_EVERY, false),
        firstWindow,
        welcomePending: welcomePending(),
        headless: !!Services.env.get("MOZ_HEADLESS"),
        automation: !!(Cu.isInAutomation || navigator.webdriver),
        kiosk: isKiosk(),
        popup: isPopup(),
      });
    } catch (e) {
      console.error("AkiLaunch: could not decide, skipping", e);
    }
    if (!play) {
      return;
    }
    const mount = () => this.#run().catch(e => {
      console.error("AkiLaunch: animation failed", e);
      this.#remove();
    });
    if (document.body) {
      mount();
    } else {
      document.addEventListener("DOMContentLoaded", mount, { once: true });
    }
  }

  async #run() {
    const reduced = window.matchMedia(
      "(prefers-reduced-motion: reduce)"
    ).matches;
    const tracks = reduced
      ? reducedTracks()
      : { intro: introTracks(), exit: exitTracks() };
    const overlay = createLaunchOverlay(document, { reduced });
    this.#overlay = overlay;
    (document.body || document.documentElement).appendChild(overlay.root);
    document.documentElement.setAttribute("aki-launching", "true");

    const started = performance.now();
    this.#intro = playTracks(overlay.parts, tracks.intro, {
      speed: introSpeed(tracks.intro),
    });

    // Skip on any click or key.
    const skipped = new Promise(resolve => {
      this.#skip = () => {
        this.#skipped = true;
        resolve();
      };
    });
    overlay.root.addEventListener("pointerdown", this.#skip, { once: true });
    window.addEventListener("keydown", this.#skip, {
      once: true,
      capture: true,
    });

    let readyAt = null;
    const ready = windowReady().then(() => {
      readyAt = (performance.now() - started) / 1000;
    });

    // Wait for the intro to end and the window to be ready, whichever is
    // later, but never past maxWait.
    const minHold = reduced ? TIMING.reducedHold : TIMING.introEnd;
    await Promise.race([
      Promise.all([ready, delay(minHold)]),
      delay(TIMING.maxWait),
      skipped,
    ]);
    if (!this.#skipped) {
      const wait = revealAt(readyAt, { reduced }) -
        (performance.now() - started) / 1000;
      if (wait > 0) {
        await Promise.race([delay(wait), skipped]);
      }
    }
    window.removeEventListener("keydown", this.#skip, { capture: true });

    this.#intro.finish();
    const parts = {
      ...overlay.parts,
      window: document.getElementById("browser"),
    };
    await playTracks(parts, tracks.exit, {
      speed: this.#skipped ? 1.6 : 1,
    }).done;
    this.#remove();
  }

  #remove() {
    document.documentElement.removeAttribute("aki-launching");
    this.#overlay?.root.remove();
    this.#overlay = null;
  }
}

function delay(seconds) {
  return new Promise(resolve => setTimeout(resolve, seconds * 1000));
}

new AkiLaunchController().start();
