/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at http://mozilla.org/MPL/2.0/. */

import { ZenSettingsCustomize } from "./ZenSettingsCustomize.mjs";

const kSingleToolbarPref = "zen.view.use-single-toolbar";
const kExpandedSidebarPref = "zen.view.sidebar-expanded";
const kBackdropPref = "widget.windows.mica.toplevel-backdrop";
const kAkiStartPagePref = "aki.newtab.theme";
const kAkiStartPageURL = "chrome://browser/content/aki-newtab/aki-newtab.html";

export class ZenSettingsAppearance {
  constructor(settings) {
    this.settings = settings;
    this.#initLayout();
    this.#initBackdrop();
    this.#initAkiStartPage();
    this.#initAkiAI();
    // v2 curated customization picker (presets + dials). No-ops if its
    // container isn't in the pane.
    this.customize = new ZenSettingsCustomize(settings);
  }

  // Aki AI: "Clear Recall" forgets the on-device page index.
  #initAkiAI() {
    const button = document.getElementById("aki-settings-ai-recall-clear");
    button?.addEventListener("click", async () => {
      try {
        const { AkiRecallStore } = ChromeUtils.importESModule(
          "resource:///modules/aki/AkiRecallStore.sys.mjs"
        );
        await AkiRecallStore.clear();
        document.l10n.setAttributes(button, "aki-settings-ai-recall-cleared");
        button.disabled = true;
        setTimeout(() => {
          document.l10n.setAttributes(button, "aki-settings-ai-recall-clear");
          button.disabled = false;
        }, 2500);
      } catch (e) {
        console.error("Aki: could not clear Recall", e);
      }
    });
  }

  // Aki: start-page theme picker. Thumbnails choose the theme (writes
  // aki.newtab.theme, which open start pages pick up live); the preview below
  // renders the real page for the hovered/focused or selected theme.
  #initAkiStartPage() {
    const group = document.getElementById("aki-settings-startpage");
    if (!group) {
      return;
    }
    const options = [...group.querySelectorAll(".aki-startpage-option")];
    const box = document.getElementById("aki-startpage-preview");
    const frame = document.getElementById("aki-startpage-preview-frame");
    // An unknown stored id (e.g. a removed theme) shows as Quiet, like the page.
    const current = () => {
      const v = Services.prefs.getStringPref(kAkiStartPagePref, "quiet");
      return options.some(o => o.dataset.theme == v) ? v : "quiet";
    };
    const preview = theme => {
      const src = kAkiStartPageURL + "?theme=" + encodeURIComponent(theme);
      if (frame.getAttribute("src") !== src) {
        frame.setAttribute("src", src);
      }
    };
    const fit = () => {
      const width = box.getBoundingClientRect().width;
      if (width) {
        frame.style.transform = `scale(${width / 1040})`;
      }
    };
    new ResizeObserver(fit).observe(box);

    this.settings.watchPrefs([kAkiStartPagePref], () => {
      const theme = current();
      group.dataset.value = theme;
      for (const option of options) {
        const isSelected = option.dataset.theme == theme;
        option.setAttribute("aria-checked", isSelected);
        option.tabIndex = isSelected ? 0 : -1;
      }
      preview(theme);
    });

    group.addEventListener("click", event => {
      const option = event.target.closest(".aki-startpage-option");
      if (option) {
        Services.prefs.setStringPref(kAkiStartPagePref, option.dataset.theme);
      }
    });
    // Live preview on hover/focus, back to the chosen theme when leaving.
    group.addEventListener("mouseover", event => {
      const option = event.target.closest(".aki-startpage-option");
      if (option) {
        preview(option.dataset.theme);
      }
    });
    group.addEventListener("mouseleave", () => preview(current()));
    group.addEventListener("keydown", event => {
      const columns = 3;
      const offset = {
        ArrowRight: 1,
        ArrowLeft: -1,
        ArrowDown: columns,
        ArrowUp: -columns,
      }[event.key];
      const index = options.indexOf(document.activeElement);
      const next = options[index + offset];
      if (offset && next) {
        event.preventDefault();
        next.focus();
        Services.prefs.setStringPref(kAkiStartPagePref, next.dataset.theme);
      }
    });
  }

  #initBackdrop() {
    const list = document.getElementById("zen-settings-backdrop");
    if (!list) {
      return;
    }
    document.getElementById("zen-settings-backdrop-group").hidden =
      !window.matchMedia("(-moz-windows-mica)").matches;
    this.settings.watchPrefs([kBackdropPref], () => {
      const backdrop = Services.prefs.getIntPref(kBackdropPref, 0);
      list.value = backdrop == 1 || backdrop == 2 ? String(backdrop) : "3";
      list.disabled = Services.prefs.prefIsLocked(kBackdropPref);
    });
    list.addEventListener("command", () => {
      Services.prefs.setIntPref(kBackdropPref, parseInt(list.value, 10));
    });
  }

  #initLayout() {
    const group = document.getElementById("zen-settings-layout");
    const options = [...group.querySelectorAll(".zen-settings-layout-option")];
    const currentLayout = () => {
      if (!Services.prefs.getBoolPref(kExpandedSidebarPref, true)) {
        return "collapsed";
      }
      return Services.prefs.getBoolPref(kSingleToolbarPref, true)
        ? "single"
        : "multiple";
    };
    const select = layout => {
      Services.prefs.setBoolPref(kExpandedSidebarPref, layout != "collapsed");
      Services.prefs.setBoolPref(kSingleToolbarPref, layout == "single");
    };
    this.settings.watchPrefs([kSingleToolbarPref, kExpandedSidebarPref], () => {
      const layout = currentLayout();
      group.dataset.value = layout;
      for (const option of options) {
        const isSelected = option.dataset.layout == layout;
        option.setAttribute("aria-checked", isSelected);
        option.tabIndex = isSelected ? 0 : -1;
      }
    });
    group.addEventListener("click", event => {
      const option = event.target.closest(".zen-settings-layout-option");
      if (option) {
        select(option.dataset.layout);
      }
    });
    group.addEventListener("keydown", event => {
      const offset = {
        ArrowRight: 1,
        ArrowDown: 1,
        ArrowLeft: -1,
        ArrowUp: -1,
      }[event.key];
      const index = options.indexOf(document.activeElement);
      const next = options[index + offset];
      if (offset && next) {
        event.preventDefault();
        next.focus();
        select(next.dataset.layout);
      }
    });
  }
}
