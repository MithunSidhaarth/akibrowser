/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at http://mozilla.org/MPL/2.0/. */

/**
 * Command bar scope chips (design: features/commandbar.html, "Scoped to your
 * space"), per browser window. Imported from ZenPreloadedScripts.js with
 * { global: "current" }.
 *
 * The open-tab ordering itself lives in the urlbar provider
 * (ZenUBSidebarProvider), which reads aki.urlbar.scope. This controller adds
 * the three chips (this space / all spaces / history) at the top of the urlbar
 * results, cycles them with Tab while the panel is open, and keeps the chosen
 * scope for the session — reset to the default on each new window.
 *
 * Every DOM lookup is guarded: if a Firefox/Zen id has moved, the chips simply
 * do not appear and the urlbar still works.
 *
 * STATUS: written; the urlbar view DOM and Tab handling are unverified until a
 * build.
 */

const SCOPE_PREF = "aki.urlbar.scope";
const SCOPES = ["space", "all", "history"];
const LABELS = { space: "This space", all: "All spaces", history: "History" };

function normalize(scope) {
  return SCOPES.includes(scope) ? scope : "space";
}

class AkiCommandBarController {
  #row = null;

  init() {
    // "Kept for the session, reset on a new window" — each window starts at the
    // default scope rather than inheriting the last window's choice.
    try {
      Services.prefs.clearUserPref(SCOPE_PREF);
    } catch (e) {}

    const urlbar = window.gURLBar;
    if (!urlbar || !urlbar.inputField) {
      return;
    }
    // Tab cycles the scope while the results panel is open.
    urlbar.inputField.addEventListener("keydown", this.#onKey, true);
    // Draw the chips when the panel opens; the view reuses one DOM, so this is
    // cheap to call each time.
    const panel = urlbar.view?.panel || document.getElementById("urlbar-results");
    if (panel) {
      panel.addEventListener("popupshowing", () => this.#drawChips());
    }
    window.addEventListener(
      "unload",
      () => urlbar.inputField.removeEventListener("keydown", this.#onKey, true),
      { once: true }
    );
  }

  #scope() {
    return normalize(Services.prefs.getStringPref(SCOPE_PREF, "space"));
  }

  #setScope(scope) {
    Services.prefs.setStringPref(SCOPE_PREF, normalize(scope));
    this.#drawChips();
    // Re-run the current query so the new scope takes effect immediately.
    try {
      window.gURLBar.startQuery({ allowAutofill: false });
    } catch (e) {}
  }

  #onKey = event => {
    if (event.key !== "Tab" || event.shiftKey || event.altKey || event.ctrlKey || event.metaKey) {
      return;
    }
    if (!window.gURLBar.view?.isOpen) {
      return;
    }
    event.preventDefault();
    event.stopPropagation();
    const i = SCOPES.indexOf(this.#scope());
    this.#setScope(SCOPES[(i + 1) % SCOPES.length]);
  };

  #drawChips() {
    const view = window.gURLBar?.view;
    const body = view?.panel?.querySelector(".urlbarView-body-inner") || view?.panel;
    if (!body) {
      return;
    }
    if (!this.#row || !this.#row.isConnected) {
      this.#row = document.createElement("div");
      this.#row.id = "aki-urlbar-scope";
      this.#row.setAttribute("role", "group");
      this.#row.setAttribute("aria-label", "Scope");
      body.prepend(this.#row);
    }
    const active = this.#scope();
    this.#row.textContent = "";
    for (const scope of SCOPES) {
      const chip = document.createElement("button");
      chip.type = "button";
      chip.className = "aki-urlbar-chip";
      chip.textContent = LABELS[scope];
      chip.setAttribute("aria-pressed", String(scope === active));
      if (scope === active) {
        chip.setAttribute("data-active", "true");
      }
      chip.addEventListener("click", () => this.#setScope(scope));
      // The chips must not steal selection from the result list.
      chip.addEventListener("mousedown", e => e.preventDefault());
      this.#row.appendChild(chip);
    }
  }
}

export const gAkiCommandBar = new AkiCommandBarController();
gAkiCommandBar.init();
