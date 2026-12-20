/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at http://mozilla.org/MPL/2.0/. */

/**
 * Aki design features 1, 2 and 4, per browser window (3, the space pills,
 * is the sidebar work in src/aki/sidebar/). Imported from
 * ZenPreloadedScripts.js with { global: "current" }, so `window`, `document`,
 * `gBrowser` and `gZenWorkspaces` are this window's.
 *
 * Each feature reflects one boolean pref onto a :root attribute that
 * aki-design.css keys off, so any of them can be turned off on its own:
 *   aki.design.dawn            → aki-dawn-phase (+ aki-dawn-chrome)
 *   aki.design.floating-canvas → aki-floating-canvas
 *   aki.design.spring          → aki-spring
 *   aki.design.splash-frame    → aki-splash-frame (dawn ink in the window frame)
 *   aki.design.polish          → aki-polish (tab rhythm, quiet bar, space hues,
 *                                one depth, one spring, type; aki-polish.css)
 *
 * STATUS: written against this tree's Zen APIs; needs a build to verify.
 */

const { PrivateBrowsingUtils } = ChromeUtils.importESModule("resource://gre/modules/PrivateBrowsingUtils.sys.mjs");
import { DAWN_PHASES, dawnPhaseForHour, msUntilNextPhase } from "chrome://browser/content/aki/aki-dawn.mjs";

const FLAGS = {
  "aki.design.floating-canvas": "aki-floating-canvas",
  "aki.design.spring": "aki-spring",
  "aki.design.splash-frame": "aki-splash-frame",
  "aki.design.polish": "aki-polish",
};
const DAWN_PREF = "aki.design.dawn";

class AkiDesignController {
  #dawnTimer = null;
  #prefs = [];

  init() {
    const root = document.documentElement;
    this.#addSplashLayer();
    for (const [pref, attr] of Object.entries(FLAGS)) {
      const apply = () => root.toggleAttribute(attr, Services.prefs.getBoolPref(pref, true));
      this.#watch(pref, apply);
    }
    this.#watch(DAWN_PREF, () => this.#applyDawn());

    window.addEventListener("ZenWorkspacesUIUpdate", () => {
      this.#applyDawn();
      this.#applySpaceHue();
    });
    this.#applySpaceHue();
    window.matchMedia("(prefers-color-scheme: dark)").addEventListener("change", () => this.#applyDawn());
    window.addEventListener("unload", () => this.uninit(), { once: true });
  }

  uninit() {
    clearTimeout(this.#dawnTimer);
    for (const [pref, fn] of this.#prefs) {
      Services.prefs.removeObserver(pref, fn);
    }
  }

  // The dawn ink-splash layer behind the floating page. It sits inside
  // #zen-browser-background (above the space colour, below the sidebar and
  // page), so it only shows in the window frame around the page.
  #addSplashLayer() {
    const bg = document.getElementById("zen-browser-background");
    if (!bg || bg.querySelector(".aki-splash-frame")) {
      return;
    }
    const layer = document.createElement("div");
    layer.className = "aki-splash-frame";
    bg.appendChild(layer);
  }

  #watch(pref, fn) {
    Services.prefs.addObserver(pref, fn);
    this.#prefs.push([pref, fn]);
    fn();
  }

  // ---- 1. Dawn palette ---------------------------------------------------
  #applyDawn() {
    const root = document.documentElement;
    clearTimeout(this.#dawnTimer);
    // Private windows are ink (aki-private.css); the dawn tint stays off there.
    if (!Services.prefs.getBoolPref(DAWN_PREF, true) || PrivateBrowsingUtils.isWindowPrivate(window)) {
      root.removeAttribute("aki-dawn-phase");
      root.removeAttribute("aki-dawn-chrome");
      return;
    }
    const now = new Date();
    const phase = dawnPhaseForHour(now.getHours());
    const p = DAWN_PHASES[phase];
    root.setAttribute("aki-dawn-phase", phase);
    root.style.setProperty("--aki-dawn-accent", p.accent);
    root.style.setProperty("--aki-dawn-chrome-bg", p.chrome);
    // Text/icon ink tuned to contrast against this phase's chrome tint, so the
    // sidebar stays legible on any phase (see aki-design.css).
    root.style.setProperty("--aki-dawn-ink", p.ink);
    // Only tint the chrome when the active space has no theme of its own, and
    // only when the tint matches the light/dark scheme (Zen picks toolbar text
    // colours for that scheme, so a dark tint in light mode would be unreadable).
    const dark = window.matchMedia("(prefers-color-scheme: dark)").matches;
    const tintIsDark = phase === "night";
    root.toggleAttribute("aki-dawn-chrome", !this.#activeSpaceHasTheme() && dark === tintIsDark);
    this.#dawnTimer = setTimeout(() => this.#applyDawn(), msUntilNextPhase(now));
  }

  // Polish 3, space hues: expose the active space's own colour (its first
  // theme dot) as --aki-active-space-color for aki-polish.css and the
  // sidebar. Spaces without a theme fall back to the accent in CSS.
  #applySpaceHue() {
    const root = document.documentElement;
    let color = "";
    try {
      const dot = gZenWorkspaces.getActiveWorkspace()?.theme?.gradientColors?.find(c => c && c.c);
      if (dot) {
        color = Array.isArray(dot.c) ? `rgb(${dot.c.slice(0, 3).map(n => Math.round(Number(n) || 0)).join(", ")})` : String(dot.c);
      }
    } catch (e) {}
    if (color) {
      root.style.setProperty("--aki-active-space-color", color);
    } else {
      root.style.removeProperty("--aki-active-space-color");
    }
  }

  #activeSpaceHasTheme() {
    try {
      const ws = gZenWorkspaces.getActiveWorkspace();
      return !!(ws && ws.theme && ws.theme.gradientColors && ws.theme.gradientColors.length);
    } catch (e) {
      return false;
    }
  }
}

export const gAkiDesign = new AkiDesignController();
gAkiDesign.init();
