/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at http://mozilla.org/MPL/2.0/. */

/**
 * Private windows only: ink theme, the night line, the Private pill and the
 * once-per-profile banner (docs/upgrade/design/features/private.html).
 * Imported from ZenPreloadedScripts.js with { global: "current" }. In a normal
 * window this module does nothing.
 *
 * Honesty: the banner never says private tabs are anonymous and keeps the
 * "not private from sites/network" caveat (the honesty bar outranks brevity).
 * Two short sentences (~4 lines in the narrow card), shortened from
 * strings-rc1.md section 7's paragraph, which wrapped to ~10 lines.
 *
 * STATUS: written; needs a build to verify (element ids below are Firefox/Zen's
 * and were not checked against a running window).
 */

const { PrivateBrowsingUtils } = ChromeUtils.importESModule(
  "resource://gre/modules/PrivateBrowsingUtils.sys.mjs"
);

const SEEN_PREF = "aki.private.intro-seen";
const SVG = "http://www.w3.org/2000/svg";
// Host needs this many characters before the pill may keep its label.
const MIN_HOST_CHARS = 6;

function maskIcon() {
  const svg = document.createElementNS(SVG, "svg");
  svg.setAttribute("viewBox", "0 0 18 18");
  svg.setAttribute("fill", "none");
  svg.setAttribute("stroke", "currentColor");
  svg.setAttribute("stroke-width", "1.5");
  svg.setAttribute("stroke-linecap", "round");
  svg.setAttribute("stroke-linejoin", "round");
  svg.setAttribute("aria-hidden", "true");
  const body = document.createElementNS(SVG, "path");
  body.setAttribute("d", "M2.5 6.2c2-1.3 4-1.3 6.5 0 2.5-1.3 4.5-1.3 6.5 0v2.6c0 2.3-1.7 3.9-3.4 3.9-1.2 0-2-.9-3.1-.9s-1.9.9-3.1.9C4.2 12.7 2.5 11.1 2.5 8.8z");
  svg.appendChild(body);
  return svg;
}

class AkiPrivateController {
  init() {
    if (!PrivateBrowsingUtils.isWindowPrivate(window)) {
      return;
    }
    document.documentElement.setAttribute("aki-theme", "private");
    this.#addNightLine();
    this.#addPill();
    this.#maybeShowBanner();
  }

  // 2 px line, first child of the toolbox: above the address field, not in the tab list.
  #addNightLine() {
    const box = document.getElementById("navigator-toolbox");
    if (!box || document.getElementById("aki-night-line")) {
      return;
    }
    const line = document.createElement("div");
    line.id = "aki-night-line";
    line.setAttribute("aria-hidden", "true");
    box.prepend(line);
  }

  // Order in the field: lock, host, Private pill, shield. The pill sits before
  // the page actions. When there is no room for MIN_HOST_CHARS of host it drops
  // its word and keeps the mask (its accessible name stays "Private window").
  #addPill() {
    const field = document.querySelector("#urlbar .urlbar-input-container");
    if (!field || document.getElementById("aki-private-pill")) {
      return;
    }
    const pill = document.createElement("span");
    pill.id = "aki-private-pill";
    pill.setAttribute("role", "img");
    pill.setAttribute("aria-label", "Private window");
    const label = document.createElement("span");
    label.className = "aki-private-label";
    label.textContent = "Private";
    pill.append(maskIcon(), label);
    field.insertBefore(pill, document.getElementById("page-action-buttons"));

    const fit = () => {
      // Widths in em of the field's own font, so 125% / 150% text scales the threshold too.
      const em = parseFloat(getComputedStyle(field).fontSize) || 14;
      const fixed = 16 /* lock */ + 24 /* shield */ + 24 /* padding and gaps */;
      // Estimated, not measured: a hidden label measures 0 and would make the pill flicker.
      const need = fixed + 14 + 7 * 0.6 * em + MIN_HOST_CHARS * 0.6 * em;
      pill.toggleAttribute("compact", field.clientWidth < need);
    };
    new ResizeObserver(fit).observe(field);
    fit();
  }

  #maybeShowBanner() {
    if (Services.prefs.getBoolPref(SEEN_PREF, false) || document.getElementById("aki-private-banner")) {
      return;
    }
    // "Once per profile": mark it seen now, so a second private window never repeats it.
    Services.prefs.setBoolPref(SEEN_PREF, true);
    const banner = document.createElement("div");
    banner.id = "aki-private-banner";
    banner.setAttribute("role", "region");
    banner.setAttribute("aria-label", "Private window");
    const title = document.createElement("b");
    title.textContent = "Private window";
    const body = document.createElement("p");
    body.textContent =
      "Aki does not save history, cookies or form entries from private windows. Downloads and bookmarks you make are kept. Your network and the sites you visit can still see what you do.";
    const close = document.createElement("button");
    close.type = "button";
    close.setAttribute("aria-label", "Close");
    close.textContent = "\u00d7";
    close.addEventListener("click", () => banner.remove());
    banner.append(title, body, close);
    const anchor = document.getElementById("TabsToolbar") || document.getElementById("navigator-toolbox");
    if (anchor.id === "TabsToolbar") {
      anchor.after(banner);
    } else {
      anchor.appendChild(banner);
    }
  }
}

export const gAkiPrivate = new AkiPrivateController();
gAkiPrivate.init();
