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
 *   aki.design.space-light     → a faint wash of the active space's colour
 *                                over the window (two .aki-space-light layers)
 *
 * STATUS: written against this tree's Zen APIs; needs a build to verify.
 */

const { PrivateBrowsingUtils } = ChromeUtils.importESModule("resource://gre/modules/PrivateBrowsingUtils.sys.mjs");
import { DAWN_PHASES, dawnPhaseForHour, msUntilNextPhase } from "chrome://browser/content/aki/aki-dawn.mjs";
import { spaceLightPercent, spaceEdgeColor } from "chrome://browser/content/aki/aki-v2-logic.mjs";

const FLAGS = {
  "aki.design.floating-canvas": "aki-floating-canvas",
  "aki.design.spring": "aki-spring",
  "aki.design.splash-frame": "aki-splash-frame",
  "aki.design.polish": "aki-polish",
};
const DAWN_PREF = "aki.design.dawn";
const SPACE_LIGHT_PREF = "aki.design.space-light";
// Designer's chrome tokens (tokens-chrome.css), used until the chrome ships
// --aki-bg itself.
const PAPER = { light: "#f4f2ee", dark: "#100f14", private: "#0a090e" };

class AkiDesignController {
  #dawnTimer = null;
  #prefs = [];
  #wash = "";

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
      this.#applySpaceLight();
    });
    this.#applySpaceHue();
    this.#watch(SPACE_LIGHT_PREF, () => this.#applySpaceLight());
    window.matchMedia("(prefers-color-scheme: dark)").addEventListener("change", () => {
      this.#applyDawn();
      this.#applySpaceLight();
    });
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
      // AA-clamp a copy for the rail's 3px space edge: a thin UI accent needs
      // 3:1 against the chrome it sits on, which a pale theme colour can fail.
      const cs = getComputedStyle(root);
      const isPrivate = PrivateBrowsingUtils.isWindowPrivate(window);
      const dark = isPrivate || window.matchMedia("(prefers-color-scheme: dark)").matches;
      const bg = cs.getPropertyValue("--aki-bg").trim() || (isPrivate ? PAPER.private : dark ? PAPER.dark : PAPER.light);
      const ink = cs.getPropertyValue("--aki-text").trim() || (dark ? "#f2eff6" : "#17131f");
      const edge = spaceEdgeColor({ space: color, bg, ink });
      if (edge) {
        root.style.setProperty("--aki-active-space-edge", edge);
      } else {
        root.style.removeProperty("--aki-active-space-edge");
      }
    } else {
      root.style.removeProperty("--aki-active-space-color");
      root.style.removeProperty("--aki-active-space-edge");
    }
  }

  // ---- Space light ------------------------------------------------------
  // The window takes a 7% wash (6% dark/private) of the active space's
  // colour. Two stacked layers in #zen-browser-background: the new wash is
  // put on top and faded in by opacity (aki-design.css), so background-color
  // is never transitioned. Decoration only; nothing reads it as a status.
  #applySpaceLight() {
    const bgEl = document.getElementById("zen-browser-background");
    if (!bgEl) {
      return;
    }
    let layers = [...bgEl.querySelectorAll(":scope > .aki-space-light")];
    const root = document.documentElement;
    const space = root.style.getPropertyValue("--aki-active-space-color");
    let wash = "";
    if (space && Services.prefs.getBoolPref(SPACE_LIGHT_PREF, true)) {
      const isPrivate = PrivateBrowsingUtils.isWindowPrivate(window);
      const dark = isPrivate || window.matchMedia("(prefers-color-scheme: dark)").matches;
      const cs = getComputedStyle(root);
      const bg = cs.getPropertyValue("--aki-bg").trim() || (isPrivate ? PAPER.private : dark ? PAPER.dark : PAPER.light);
      // ponytail: falls back to the toolbar's main text colour, which is more
      // lenient than faint text; the token takes over once the chrome ships it.
      const toolbox = document.getElementById("navigator-toolbox");
      const textFaint = cs.getPropertyValue("--aki-text-faint").trim() || (toolbox ? getComputedStyle(toolbox).color : "");
      // Safety clamp: 7% → 3% → 0 so faint text stays at 4.5:1 or better.
      const p = spaceLightPercent({ space, bg, textFaint, start: dark ? 0.06 : 0.07 });
      if (p > 0) {
        wash = `color-mix(in srgb, ${bg} ${100 - p * 100}%, ${space} ${p * 100}%)`;
      }
    }
    if (!wash) {
      for (const l of layers) {
        l.removeAttribute("on");
      }
      this.#wash = "";
      return;
    }
    if (wash === this.#wash) {
      return;
    }
    this.#wash = wash;
    while (layers.length < 2) {
      const l = document.createElement("div");
      l.className = "aki-space-light";
      bgEl.prepend(l);
      layers.unshift(l);
    }
    // Reuse the lower layer: move it on top (still under the splash layer,
    // which has a higher z-index) and fade it in.
    const next = layers[0];
    next.removeAttribute("on");
    // A custom property, not background-color, so CSS can shape it
    // (aki-rail.css draws it as a radial from the rail edge).
    next.style.setProperty("--aki-wash", wash);
    layers[1].after(next);
    window.requestAnimationFrame(() => next.setAttribute("on", ""));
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
