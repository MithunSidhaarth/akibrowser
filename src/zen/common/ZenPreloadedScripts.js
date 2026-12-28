// This Source Code Form is subject to the terms of the Mozilla Public
// License, v. 2.0. If a copy of the MPL was not distributed with this
// file, You can obtain one at http://mozilla.org/MPL/2.0/.

// prettier-ignore
// eslint-disable-next-line no-lone-blocks
{
  ChromeUtils.defineESModuleGetters(this, {
    gZenSpaceRoutingManager:
      "resource:///modules/zen/spacerouting/ZenSpaceRoutingManager.sys.mjs",
  });

  Services.scriptloader.loadSubScript("chrome://browser/content/zen-components/ZenSpaceBookmarksStorage.js", this);

  let scripts = [
    "chrome://browser/content/ZenStartup.mjs",
    "resource:///modules/zen/ZenSpaceManager.mjs",
    "chrome://browser/content/zen-components/ZenCompactMode.mjs",
    "chrome://browser/content/ZenUIManager.mjs",
    "resource:///modules/zen/ZenVerticalTabsManager.mjs",
    "chrome://browser/content/zen-components/ZenMods.mjs",
    "chrome://browser/content/zen-components/ZenSessionStore.mjs",
    "chrome://browser/content/zen-components/ZenGlanceManager.mjs",
    "chrome://browser/content/zen-components/ZenPinnedTabManager.mjs",
    "resource:///modules/zen/ZenTabRenamer.mjs",
    "chrome://browser/content/zen-components/ZenViewSplitter.mjs",
    "chrome://browser/content/zen-components/ZenFolders.mjs",
    "chrome://browser/content/zen-components/ZenEmojiPicker.mjs",
    "chrome://browser/content/zen-components/ZenDownloadAnimation.mjs",
    "resource:///modules/zen/share/ZenShareManager.mjs",
  ];


  let extraOptions = window.arguments?.[1];
  if (
    extraOptions instanceof Ci.nsIPropertyBag2 &&
    extraOptions.hasKey("zen-little-window")
  ) {
    let root = document.documentElement;
    root.setAttribute("zen-little-window", "true");
    if (extraOptions.hasKey("zen-little-window-urlbar-only")) {
      root.setAttribute("zen-little-window-urlbar-only", "true");
    } else {
      root.setAttribute("macanimationtype", "alert");
    }
    root.setAttribute("persist", "none");
    if (
      Services.prefs.getBoolPref("zen.little-window.float-over-fullscreen", false) &&
      // eslint-disable-next-line mozilla/valid-services
      Services.zen.isActiveSpaceFullScreen()
    ) {
      root.setAttribute("macfloatsoverfullscreen", "true");
    }
    scripts.push(
      "resource:///modules/zen/littlewindow/ZenLittleWindowChrome.mjs"
    );
  }

  for (let script of scripts) {
    ChromeUtils.importESModule(script, { global: "current" });
  }

  // Aki: launch animation (src/aki/launch). Loaded right after ZenStartup so
  // its overlay is up before the window's first paint and it can wait on
  // gZenStartup.promiseInitialized to hand off. Little windows never play it.
  if (!document.documentElement.hasAttribute("zen-little-window")) {
    try {
      ChromeUtils.importESModule("chrome://browser/content/aki/AkiLaunch.mjs", { global: "current" });
    } catch (e) {
      console.error("Aki: failed to load the launch animation", e);
    }
  }

  // Aki: mac-style window controls (traffic lights). Reflect the boolean pref
  // onto :root[aki-window-controls] so aki-window-controls.css can style the
  // native titlebar buttons, and keep it in sync if the pref changes.
  {
    const AKI_WC_PREF = "aki.window-controls.mac";
    const AKI_WC_AUTOHIDE_PREF = "aki.window-controls.autohide";
    const applyAkiWindowControls = () => {
      let root = document.documentElement;
      if (Services.prefs.getBoolPref(AKI_WC_PREF, false)) {
        root.setAttribute("aki-window-controls", "mac");
      } else {
        root.removeAttribute("aki-window-controls");
      }
      root.toggleAttribute(
        "aki-window-controls-autohide",
        Services.prefs.getBoolPref(AKI_WC_AUTOHIDE_PREF, false)
      );
    };
    applyAkiWindowControls();
    Services.prefs.addObserver(AKI_WC_PREF, applyAkiWindowControls);
    Services.prefs.addObserver(AKI_WC_AUTOHIDE_PREF, applyAkiWindowControls);
    window.addEventListener(
      "unload",
      () => {
        Services.prefs.removeObserver(AKI_WC_PREF, applyAkiWindowControls);
        Services.prefs.removeObserver(
          AKI_WC_AUTOHIDE_PREF,
          applyAkiWindowControls
        );
      },
      { once: true }
    );
  }

  // Aki: use the Aki start page for new tabs as well as the home page.
  // AboutNewTab.newTabURL is the same hook WebExtensions' newtab override uses.
  // Idempotent, so running it once per window is fine.
  {
    const AKI_NT_PREF = "aki.newtab.enabled";
    const AKI_NT_URL = "chrome://browser/content/aki-newtab/aki-newtab.html";
    try {
      const { AboutNewTab } = ChromeUtils.importESModule(
        "resource:///modules/AboutNewTab.sys.mjs"
      );
      // One-time: profiles from older Aki/Zen builds may carry a user value
      // for zen.urlbar.replace-newtab, which turns Ctrl+T into a floating URL
      // bar instead of the start page. Reset it once; later choices stick.
      const AKI_NT_MIGRATED = "aki.newtab.reset-replace-newtab";
      if (!Services.prefs.getBoolPref(AKI_NT_MIGRATED, false)) {
        Services.prefs.clearUserPref("zen.urlbar.replace-newtab");
        Services.prefs.setBoolPref(AKI_NT_MIGRATED, true);
      }
      if (Services.prefs.getBoolPref(AKI_NT_PREF, true)) {
        if (AboutNewTab.newTabURL !== AKI_NT_URL) {
          AboutNewTab.newTabURL = AKI_NT_URL;
        }
        // Treat the start page like about:newtab: empty URL bar, and the
        // initial-page checks in browser.js / Zen spaces recognise it.
        if (
          Array.isArray(window.gInitialPages) &&
          !window.gInitialPages.includes(AKI_NT_URL)
        ) {
          window.gInitialPages.push(AKI_NT_URL);
        }
      } else if (AboutNewTab.newTabURL === AKI_NT_URL) {
        AboutNewTab.resetNewTabURL();
      }
    } catch (e) {
      console.error("Aki: could not set the new tab page", e);
    }
  }

  // Aki: start-theme MCP server — a parent-process singleton, OFF by default.
  // init() wires the enable pref and opens the loopback socket only when the
  // user turns it on; the shell's _wired guard makes the per-window call
  // idempotent (one socket across all windows). Needs a build to verify.
  try {
    const { AkiStartThemeMcp } = ChromeUtils.importESModule(
      "resource:///modules/aki/AkiStartThemeMcp.sys.mjs"
    );
    AkiStartThemeMcp.init();
  } catch (e) {
    console.error("Aki: start-theme MCP init failed", e);
  }

  // Aki: design features (dawn palette, floating canvas, spring motion) and
  // the Sleep Saver. Both are per-window controllers that need gBrowser and
  // gZenWorkspaces, so they load once the window has finished starting up.
  window.addEventListener(
    "load",
    () => {
      for (const script of [
        "chrome://browser/content/aki/AkiDesign.mjs",
        "chrome://browser/content/aki/AkiSleepSaver.mjs",
        "chrome://browser/content/aki/AkiMedia.mjs",
        "chrome://browser/content/aki/AkiAI.mjs",
        "chrome://browser/content/aki/AkiV2.mjs",
        "chrome://browser/content/aki/AkiPrivate.mjs",
        "chrome://browser/content/aki/AkiCommandBar.mjs",
        "chrome://browser/content/aki/AkiPanel.mjs",
        "chrome://browser/content/aki/AkiUpdateCheck.mjs",
      ]) {
        try {
          ChromeUtils.importESModule(script, { global: "current" });
        } catch (e) {
          console.error("Aki: failed to load " + script, e);
        }
      }
    },
    { once: true }
  );

  let customZenElements = [
    ["zen-folder", "chrome://browser/content/zen-components/ZenFolder.mjs"],
    ["zen-workspace-creation", "resource:///modules/zen/ZenSpaceCreation.mjs"],
    ["zen-workspace", "resource:///modules/zen/ZenSpace.mjs"],
    ["zen-workspace-icons", "resource:///modules/zen/ZenSpaceIcons.mjs"],
    ["zen-zap-bar", "chrome://browser/content/zen-components/ZenZapBar.mjs"]
  ];

  document.addEventListener(
    "DOMContentLoaded",
    () => {
      // Only sync-import widgets once the document has loaded. If a widget is
      // used before DOMContentLoaded it will be imported and upgraded when
      // registering the customElements.setElementCreationCallback().
      for (let [tag, script] of customZenElements) {
        customElements.setElementCreationCallback(
          tag,
          function customElementCreationCallback() {
            ChromeUtils.importESModule(script, { global: "current" });
          }
        );
      }
    },
    { once: true }
  );

  Services.scriptloader.loadSubScript("chrome://browser/content/zen-components/ZenDragAndDrop.js", this);
}
