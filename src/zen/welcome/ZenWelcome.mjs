// This Source Code Form is subject to the terms of the Mozilla Public
// License, v. 2.0. If a copy of the MPL was not distributed with this
// file, You can obtain one at http://mozilla.org/MPL/2.0/.

/**
 * Aki first run: four short cards, ads / import / spaces / look
 * (docs/upgrade/design/features/firstrun.html, "First dawn"). Replaces Zen's
 * long welcome (splash, crystal, scrambled title, essentials, search, default
 * browser). Anything else moves to Settings or the Start page.
 *
 *  - One question per card; each says what it does; no tour, no account.
 *  - Skippable: Esc finishes at any time with nothing changed beyond the
 *    choices already made. Skipping a step never blocks the next one.
 *  - Motion is 140-220 ms, opacity and transform only, and off under reduced
 *    motion. No timers, no idle work after the flow ends.
 *  - Honest: the ad step says what uBlock Origin does; "No" says tracking
 *    protection stays on. Import reads local data and sends nothing.
 *
 * Loaded by ZenStartup#checkForWelcomePage with loadSubScript(..., window), so
 * `window`, `document`, `gZenWorkspaces`, `MigrationUtils` etc. are this
 * window's.
 *
 * STATUS: written; needs a build to verify (Zen's welcome hooks, the
 * migration wizard, spaces removal, theme switching).
 */

{
  const lazy = {};
  ChromeUtils.defineESModuleGetters(lazy, {
    AddonManager: "resource://gre/modules/AddonManager.sys.mjs",
  });

  const kAdBlockerId = "uBlock0@raymondhill.net";
  const kDonePref = "aki.firstrun.done";
  const kThemes = {
    system: "default-theme@mozilla.org",
    light: "firefox-compact-light@mozilla.org",
    dark: "firefox-compact-dark@mozilla.org",
  };
  const kEase = "cubic-bezier(.16, 1, .3, 1)";
  const kIn = 220; // ms
  const kOut = 140; // ms
  const kZenElementsToIgnore = ["zen-browser-background", "zen-toast-container"];

  const reduced = () =>
    window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  // Opacity + transform only, so it stays on the compositor. 0 ms when reduced.
  function fade(element, from, to, duration, lift = 0) {
    if (!element?.isConnected) {
      return Promise.resolve();
    }
    const d = reduced() ? 0 : duration;
    const frames = [
      { opacity: from, transform: `translateY(${from < to ? lift : 0}px)` },
      { opacity: to, transform: `translateY(${from < to ? 0 : lift}px)` },
    ];
    return element.animate(frames, { duration: d, easing: kEase, fill: "both" })
      .finished.catch(() => {});
  }

  // ---- ad blocker (bundled; this flow only turns it on or off) -------------
  let gAdBlocker;
  async function fetchAdBlocker() {
    if (gAdBlocker !== undefined) {
      return gAdBlocker;
    }
    try {
      gAdBlocker = (await lazy.AddonManager.getAddonByID(kAdBlockerId)) || null;
    } catch (ex) {
      console.error(ex);
      gAdBlocker = null;
    }
    return gAdBlocker;
  }
  // The question only exists if the answer does something.
  const canToggleAdBlocker = () =>
    !!(gAdBlocker && gAdBlocker.permissions & lazy.AddonManager.PERM_CAN_DISABLE);

  // ---- state ---------------------------------------------------------------
  const gState = { note: "", look: "system" };

  async function applyLook(look) {
    if (look === "system" || !kThemes[look]) {
      return; // already following the system; nothing to change
    }
    try {
      const theme = await lazy.AddonManager.getAddonByID(kThemes[look]);
      await theme?.enable();
    } catch (ex) {
      console.error("Aki first run: could not switch look", ex);
    }
  }

  async function keepOnlyActiveSpace() {
    try {
      const active = gZenWorkspaces.activeWorkspace;
      for (const space of gZenWorkspaces.getWorkspaces()) {
        if (space.uuid !== active) {
          await gZenWorkspaces.removeWorkspace(space.uuid);
        }
      }
    } catch (ex) {
      console.error("Aki first run: could not start empty", ex);
    }
  }

  async function hasOtherBrowser() {
    try {
      const keys = MigrationUtils.availableMigratorKeys;
      for (const key of keys) {
        const migrator = await MigrationUtils.getMigrator(key);
        if (migrator?.enabled && (await migrator.hasPermissions())) {
          return true;
        }
      }
    } catch (ex) {
      console.error(ex);
    }
    return false;
  }

  // ---- steps ---------------------------------------------------------------
  // Each step: title/description l10n ids, buttons (the first is primary), an
  // optional skip() and render(body). A button's run() may return false to stay.
  const kSteps = [
    {
      id: "ads",
      title: "zen-welcome-block-ads-title",
      description: "zen-welcome-block-ads-description",
      skip: () => gAdBlocker !== undefined && !canToggleAdBlocker(),
      buttons: [
        {
          l10n: "zen-welcome-block-ads-yes",
          run() {
            canToggleAdBlocker() && gAdBlocker.enable().catch(console.error);
          },
        },
        {
          l10n: "zen-welcome-block-ads-no",
          run() {
            canToggleAdBlocker() && gAdBlocker.disable().catch(console.error);
            gState.note = "zen-welcome-block-ads-no-note";
          },
        },
      ],
    },
    {
      id: "import",
      title: "aki-firstrun-import-title",
      description: "aki-firstrun-import-description",
      async render(body, flow) {
        if (!(await hasOtherBrowser()) && body.isConnected) {
          flow.setDescription("aki-firstrun-import-none");
          flow.setButtons([{ l10n: "aki-firstrun-continue" }]);
        }
      },
      buttons: [
        {
          l10n: "aki-firstrun-import-choose",
          run() {
            // The wizard lists the browsers it can read. It reads them here and sends nothing.
            MigrationUtils.showMigrationWizard(window, {
              entrypoint: MigrationUtils.MIGRATION_ENTRYPOINTS.FIRSTRUN,
              isStartupMigration: true,
            });
          },
        },
        { l10n: "aki-firstrun-skip" },
      ],
    },
    {
      id: "spaces",
      title: "aki-firstrun-spaces-title",
      description: "aki-firstrun-spaces-description",
      render(body) {
        const list = document.createElement("ul");
        list.className = "aki-fr-chips";
        for (const space of gZenWorkspaces.getWorkspaces()) {
          const item = document.createElement("li");
          item.textContent = space.name;
          list.appendChild(item);
        }
        body.appendChild(list);
      },
      buttons: [
        { l10n: "aki-firstrun-continue" },
        { l10n: "aki-firstrun-spaces-empty", run: keepOnlyActiveSpace },
      ],
    },
    {
      id: "look",
      title: "aki-firstrun-look-title",
      description: "aki-firstrun-look-description",
      render(body) {
        const group = document.createElement("div");
        group.className = "aki-fr-radios";
        group.setAttribute("role", "radiogroup");
        group.setAttribute("aria-labelledby", "aki-fr-title");
        for (const value of ["system", "light", "dark"]) {
          const label = document.createElement("label");
          const input = document.createElement("input");
          input.type = "radio";
          input.name = "aki-fr-look";
          input.value = value;
          input.checked = gState.look === value;
          input.addEventListener("change", () => {
            gState.look = value;
          });
          const text = document.createElement("span");
          document.l10n.setAttributes(text, "aki-firstrun-look-" + value);
          label.append(input, text);
          group.appendChild(label);
        }
        body.appendChild(group);
      },
      buttons: [
        { l10n: "aki-firstrun-open", run: () => applyLook(gState.look) },
        { l10n: "aki-firstrun-look-later" },
      ],
      last: true,
    },
  ];

  // ---- the flow ------------------------------------------------------------
  class AkiFirstRun {
    #index = -1;
    #busy = false;
    #root;
    #body;
    #actions;
    #back;

    start() {
      document.documentElement.setAttribute("zen-welcome-stage", "true");
      for (const element of document.getElementById("browser").children) {
        if (!kZenElementsToIgnore.includes(element.id)) {
          element.style.display = "none";
        }
      }
      window.MozXULElement.insertFTLIfNeeded("browser/zen-welcome.ftl");
      const fragment = window.MozXULElement.parseXULToFragment(`
        <html:div id="zen-welcome" role="dialog" aria-labelledby="aki-fr-title">
          <html:div id="aki-fr-glow" aria-hidden="true"></html:div>
          <html:div id="aki-fr-card">
            <html:div id="aki-fr-progress" role="progressbar" aria-valuemin="1" aria-valuemax="4">
              <html:span><html:i></html:i></html:span>
              <html:span><html:i></html:i></html:span>
              <html:span><html:i></html:i></html:span>
              <html:span><html:i></html:i></html:span>
            </html:div>
            <html:div id="aki-fr-body"></html:div>
            <html:div id="aki-fr-actions"></html:div>
            <html:div id="aki-fr-foot">
              <html:button id="aki-fr-back" data-l10n-id="zen-welcome-back"></html:button>
              <html:button id="aki-fr-skipall" data-l10n-id="aki-firstrun-skip-setup"></html:button>
            </html:div>
          </html:div>
        </html:div>`);
      document.getElementById("browser").appendChild(fragment);
      this.#root = document.getElementById("zen-welcome");
      this.#body = document.getElementById("aki-fr-body");
      this.#actions = document.getElementById("aki-fr-actions");
      this.#back = document.getElementById("aki-fr-back");
      this.#back.addEventListener("click", () => this.#go(this.#index - 1, -1));
      // Skip setup: keeps the choices made so far, applies the defaults, same as Esc.
      document
        .getElementById("aki-fr-skipall")
        .addEventListener("click", () => this.finish());
      window.addEventListener("keydown", this.#onKey, true);
      fade(document.getElementById("aki-fr-card"), 0, 1, kIn, 8);
      this.#go(0, 1);
    }

    // Esc finishes now. Nothing already chosen is undone.
    #onKey = event => {
      if (event.key === "Escape" && !event.repeat) {
        event.preventDefault();
        this.finish();
      }
    };

    setDescription(id) {
      const p = this.#body.querySelector("p.aki-fr-desc");
      if (p) {
        document.l10n.setAttributes(p, id);
      }
    }

    setButtons(buttons) {
      this.#actions.replaceChildren();
      buttons.forEach((button, i) => {
        const element = document.createElement("button");
        element.className = i === 0 ? "aki-fr-primary" : "aki-fr-secondary";
        document.l10n.setAttributes(element, button.l10n);
        element.addEventListener("click", () => this.#press(button));
        this.#actions.appendChild(element);
      });
    }

    async #press(button) {
      if (this.#busy) {
        return; // one activation per step: a double click must not skip a card
      }
      this.#busy = true;
      try {
        if ((await button.run?.()) === false) {
          return;
        }
        const step = kSteps[this.#index];
        if (step.last) {
          await this.finish();
        } else {
          await this.#go(this.#index + 1, 1);
        }
      } finally {
        this.#busy = false;
      }
    }

    async #go(index, direction) {
      await fetchAdBlocker();
      while (kSteps[index]?.skip?.()) {
        index += direction;
      }
      if (index < 0) {
        return;
      }
      if (index >= kSteps.length) {
        await this.finish();
        return;
      }
      const old = this.#body.firstElementChild;
      if (old) {
        await fade(old, 1, 0, kOut);
      }
      this.#index = index;
      const step = kSteps[index];
      const wrap = document.createElement("div");
      wrap.id = "aki-fr-step-" + step.id;
      const title = document.createElement("h1");
      title.id = "aki-fr-title";
      title.tabIndex = -1;
      document.l10n.setAttributes(title, step.title);
      const desc = document.createElement("p");
      desc.className = "aki-fr-desc";
      document.l10n.setAttributes(desc, step.description);
      wrap.append(title, desc);
      if (gState.note) {
        const note = document.createElement("p");
        note.className = "aki-fr-note";
        note.setAttribute("role", "status");
        document.l10n.setAttributes(note, gState.note);
        wrap.appendChild(note);
        gState.note = "";
      }
      this.#body.replaceChildren(wrap);
      this.setButtons(step.buttons);
      step.render?.(wrap, this);
      this.#back.hidden = index < 1;
      this.#progress(index);
      await document.l10n.translateFragment(this.#root);
      fade(wrap, 0, 1, kIn, direction * 8);
      title.focus({ preventScroll: true });
    }

    #progress(index) {
      const bar = document.getElementById("aki-fr-progress");
      bar.setAttribute("aria-valuenow", String(index + 1));
      document.l10n.setAttributes(bar, "aki-firstrun-step", {
        n: index + 1,
        total: kSteps.length,
      });
      [...bar.children].forEach((segment, i) => {
        segment.toggleAttribute("filled", i <= index); // CSS: scaleX, 220 ms
      });
    }

    async finish() {
      if (!this.#root) {
        return;
      }
      window.removeEventListener("keydown", this.#onKey, true);
      Services.prefs.setBoolPref(kDonePref, true);
      this.#seedStarterFolder();
      const root = this.#root;
      this.#root = null;
      gZenWorkspaces.reorganizeTabsAfterWelcome();
      await fade(root, 1, 0, kOut);
      root.remove();
      document.documentElement.removeAttribute("zen-welcome-stage");
      for (const element of document.getElementById("browser").children) {
        if (!kZenElementsToIgnore.includes(element.id)) {
          element.style.removeProperty("display");
        }
      }
      window.requestAnimationFrame(() => {
        window.dispatchEvent(new window.Event("resize")); // recalculate the layout
      });
      gZenFolders.relayoutCollapsedFolders();
      for (const element of document.getElementById("browser").children) {
        if (!kZenElementsToIgnore.includes(element.id)) {
          fade(element, 0, 1, kIn);
        }
      }
      gAdBlocker = undefined;
    }

    // One "Getting started" folder in the sidebar, created ONCE per profile.
    // The first run can replay (kAkiWelcomeVersion bump or always-show), so
    // this is gated on aki.welcome.seeded, set before creating so a replay or
    // a re-entrant call can't add a second folder. ZenStartup pre-sets the
    // flag for profiles that already went through an earlier first run, so an
    // upgrade never surprises an existing user with a folder.
    //
    // Contents are lazy tabs to Aki's OWN surfaces only — no partner/ad links,
    // no placeholders, no dead links. It's a normal folder the user can delete.
    // Copy ("Getting started" + the item list) is pending Designer confirmation.
    #seedStarterFolder() {
      const kSeededPref = "aki.welcome.seeded";
      if (Services.prefs.getBoolPref(kSeededPref, false)) {
        return;
      }
      Services.prefs.setBoolPref(kSeededPref, true);
      // Only destinations that exist in the build. Import and keyboard
      // shortcuts have no standalone page, so they are deliberately left out.
      const items = [
        { url: "about:preferences", label: "Settings" },
        { url: "about:preferences#privacy", label: "What Aki keeps private" },
      ];
      const tabs = items.map(({ url, label }) => {
        const tab = gBrowser.addTrustedTab(url, {
          inBackground: true,
          createLazyBrowser: true,
        });
        // A lazy tab otherwise shows the raw URL until clicked, and once
        // loaded both about:preferences URLs resolve to document.title
        // "Settings" (the #privacy anchor doesn't change the title in Gecko).
        // An explicit label keeps the folder readable before and after click.
        gBrowser.setInitialTabTitle(tab, label, { isContentTitle: true });
        return tab;
      });
      gZenFolders.createFolder(tabs, {
        renameFolder: false,
        label: "Getting started",
      });
    }
  }

  fetchAdBlocker();
  new AkiFirstRun().start();
}
