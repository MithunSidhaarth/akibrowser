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

import {
  SCOPES,
  nextScope,
  normalizeScope,
  showsChips,
} from "chrome://browser/content/aki/aki-commandbar-scope.mjs";

const SCOPE_PREF = "aki.urlbar.scope";
const LABELS = { space: "This space", all: "All spaces", history: "History" };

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
    return normalizeScope(Services.prefs.getStringPref(SCOPE_PREF, "space"));
  }

  #setScope(scope) {
    Services.prefs.setStringPref(SCOPE_PREF, normalizeScope(scope));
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
    this.#setScope(nextScope(this.#scope()));
  };

  // Tabs open in spaces other than the active one (essentials show in every
  // space, so they don't count). Reliable from the DOM.
  #otherTabCount() {
    try {
      const active = window.gZenWorkspaces?.activeWorkspace;
      const activeId = active?.uuid ?? active;
      if (!activeId) {
        return 0;
      }
      let n = 0;
      for (const tab of window.gBrowser?.tabs || []) {
        if (
          tab.hasAttribute("zen-empty-tab") ||
          tab.hasAttribute("zen-essential")
        ) {
          continue;
        }
        const ws = tab.getAttribute("zen-workspace-id");
        if (ws && ws !== activeId) {
          n++;
        }
      }
      return n;
    } catch (e) {
      return 0;
    }
  }

  // Best-effort, build-only: the view's visible-result count stands in for
  // "this profile has history to scope". When it can't be read we return 5 so
  // showsChips() never HIDES the row wrongly — we only hide when we positively
  // see a near-empty profile (few results AND no other-space tabs). Exact
  // history counting needs a real build.
  #historyCount() {
    try {
      const n = window.gURLBar?.view?.visibleResults?.length;
      return Number.isInteger(n) ? n : 5;
    } catch (e) {
      return 5;
    }
  }

  #drawChips() {
    const view = window.gURLBar?.view;
    const body = view?.panel?.querySelector(".urlbarView-body-inner") || view?.panel;
    if (!body) {
      return;
    }
    // First-run / empty-profile hiding (design: chips are pointless when
    // there's nothing to scope). See #historyCount for the build-only caveat.
    if (
      !showsChips({
        historyCount: this.#historyCount(),
        otherTabCount: this.#otherTabCount(),
      })
    ) {
      this.#row?.remove();
      this.#row = null;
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
