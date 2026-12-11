/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at http://mozilla.org/MPL/2.0/. */

/**
 * AkiV2 — entry point for the Aki v2 features, one per browser window.
 * Imported from ZenPreloadedScripts.js with { global: "current" } once the
 * window has loaded. Each feature lives in its own module; this file wires
 * them together with a tiny event bus and exposes window.AkiV2 for the page
 * actor (AkiPageParent) and the editor/library pages.
 *
 * Everything is gated on aki.v2.enabled (default true). Shortcuts are all
 * Alt+Shift+<key> so they never clash with page shortcuts; see
 * docs/aki-features.md §12 for the full list.
 *
 * STATUS: written against the Zen/Firefox APIs in this tree; needs a build to
 * verify (CLAUDE.md §6).
 */

import { ui } from "chrome://browser/content/aki/aki-v2-ui.mjs";
import { initBoost } from "chrome://browser/content/aki/aki-boost.mjs";
import { initPrivacy } from "chrome://browser/content/aki/aki-privacy.mjs";
import { initSpaces } from "chrome://browser/content/aki/aki-spaces-plus.mjs";
import { initTools } from "chrome://browser/content/aki/aki-tools.mjs";
import { initCapture, takeCapture } from "chrome://browser/content/aki/aki-capture.mjs";
import { initRewind } from "chrome://browser/content/aki/aki-rewind.mjs";
import { initBeam } from "chrome://browser/content/aki/aki-beam.mjs";
import { initLooks } from "chrome://browser/content/aki/aki-looks.mjs";

function makeBus() {
  const handlers = new Map();
  const exposed = new Map();
  return {
    on(name, fn) {
      (handlers.get(name) || handlers.set(name, []).get(name)).push(fn);
    },
    emit(name, ...args) {
      let last = null;
      for (const fn of handlers.get(name) || []) {
        try {
          const r = fn(...args);
          if (r !== undefined) {
            last = r;
          }
        } catch (e) {
          console.error("AkiV2 handler failed: " + name, e);
        }
      }
      return last;
    },
    expose(name, fn) {
      exposed.set(name, fn);
    },
    call(name, ...args) {
      const fn = exposed.get(name);
      return fn ? fn(...args) : undefined;
    },
  };
}

async function start() {
  if (!Services.prefs.getBoolPref("aki.v2.enabled", true) || window.AkiV2) {
    return;
  }
  const U = ui(window);
  const bus = makeBus();
  const others = [...Services.wm.getEnumerator("navigator:browser")].filter(w => w !== window && w.AkiV2);
  const ctx = { firstWindow: others.length === 0 };

  window.AkiV2 = {
    pageEvent(name, browser, data) {
      return bus.emit(name, browser, data);
    },
    takeCapture,
    call: (name, ...args) => bus.call(name, ...args),
  };

  // Looks first so the window paints in the right look as early as possible.
  const steps = [
    ["looks", () => initLooks(U, bus)],
    ["privacy", () => initPrivacy(U, bus, ctx)],
    ["boost", () => initBoost(U, bus)],
    ["spaces", () => initSpaces(U, bus, ctx)],
    ["tools", () => initTools(U, bus, ctx)],
    ["capture", () => initCapture(U, bus)],
    ["rewind", () => initRewind(U, bus, ctx)],
    ["beam", () => initBeam(U, bus)],
  ];
  for (const [name, fn] of steps) {
    try {
      window.AkiV2[name] = await fn();
    } catch (e) {
      console.error("AkiV2: failed to start " + name, e);
    }
  }
}

start();
