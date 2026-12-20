// This Source Code Form is subject to the terms of the Mozilla Public
// License, v. 2.0. If a copy of the MPL was not distributed with this
// file, You can obtain one at http://mozilla.org/MPL/2.0/.
// Utility to register JSWindowActors

import { ActorManagerParent } from "resource://gre/modules/ActorManagerParent.sys.mjs";

/**
 * Fission-compatible JSProcess implementations.
 * Each actor options object takes the form of a ProcessActorOptions dictionary.
 * Detailed documentation of these options is in dom/docs/ipc/jsactors.rst,
 * available at https://firefox-source-docs.mozilla.org/dom/ipc/jsactors.html
 */
let JSPROCESSACTORS = {};

/**
 * Fission-compatible JSWindowActor implementations.
 * Detailed documentation of these options is in dom/docs/ipc/jsactors.rst,
 * available at https://firefox-source-docs.mozilla.org/dom/ipc/jsactors.html
 */
let JSWINDOWACTORS = {
  ZenModsMarketplace: {
    parent: {
      esModuleURI: "resource:///actors/ZenModsMarketplaceParent.sys.mjs",
    },
    child: {
      esModuleURI: "resource:///actors/ZenModsMarketplaceChild.sys.mjs",
      events: {
        DOMContentLoaded: {},
      },
    },
    safeForUntrustedWebProcess: true,
    matches: [
      ...Services.prefs.getStringPref("zen.injections.match-urls").split(","),
      "about:preferences",
    ],
  },
  ZenContentHandler: {
    parent: {
      esModuleURI: "resource:///actors/ZenContentHandlerParent.sys.mjs",
    },
    child: {
      esModuleURI: "resource:///actors/ZenContentHandlerChild.sys.mjs",
      events: {
        mousedown: {
          capture: true,
        },
        keydown: {
          capture: true,
        },
        click: {
          capture: true,
        },
      },
    },
    remoteTypes: ["web", "file"],
    safeForUntrustedWebProcess: true,
  },
  ZenWindowDrag: {
    parent: {
      esModuleURI: "resource:///actors/ZenWindowDragParent.sys.mjs",
    },
    child: {
      esModuleURI: "resource:///actors/ZenWindowDragChild.sys.mjs",
      events: {
        mousedown: {
          mozSystemGroup: true,
        },
      },
    },
    messageManagerGroups: ["browsers"],
    remoteTypes: ["web", "file"],
    safeForUntrustedWebProcess: true,
    enablePreference: "zen.view.drag-window-from-content",
  },
  // Aki: "Add to Aki" button on Chrome Web Store extension pages.
  AkiWebStore: {
    parent: {
      esModuleURI: "resource:///actors/AkiWebStoreParent.sys.mjs",
    },
    child: {
      esModuleURI: "resource:///actors/AkiWebStoreChild.sys.mjs",
      events: {
        DOMContentLoaded: {},
        pageshow: {},
      },
    },
    matches: [
      "https://chromewebstore.google.com/*",
      "https://chrome.google.com/webstore/*",
    ],
    safeForUntrustedWebProcess: true,
    enablePreference: "aki.chrome-compat.webstore-install.enabled",
  },
  // Aki AI: reads the page for Ask / TL;DR / Compare / Recall (on-device),
  // and fills the message box on the user's chosen AI site. See
  // src/zen/aki-ai/actors/AkiAIChild.sys.mjs.
  AkiAI: {
    parent: {
      esModuleURI: "resource:///actors/AkiAIParent.sys.mjs",
    },
    child: {
      esModuleURI: "resource:///actors/AkiAIChild.sys.mjs",
      events: {
        pageshow: {},
      },
    },
    matches: ["http://*/*", "https://*/*"],
    messageManagerGroups: ["browsers"],
    safeForUntrustedWebProcess: true,
    enablePreference: "aki.ai.enabled",
  },
  // Aki v2: volume booster, video tools, Dark everywhere, highlights, Page
  // Watch picker, snapshot scroll and Universal undo text. See
  // src/zen/aki-v2/actors/AkiPageChild.sys.mjs.
  AkiPage: {
    parent: {
      esModuleURI: "resource:///actors/AkiPageParent.sys.mjs",
    },
    child: {
      esModuleURI: "resource:///actors/AkiPageChild.sys.mjs",
      events: {
        pageshow: {},
        play: { capture: true },
        keydown: {},
        input: { capture: true },
        mousedown: { capture: true },
      },
    },
    matches: ["http://*/*", "https://*/*"],
    messageManagerGroups: ["browsers"],
    safeForUntrustedWebProcess: true,
    enablePreference: "aki.v2.enabled",
  },
};

if (!Services.appinfo.inSafeMode) {
  JSWINDOWACTORS.ZenBoosts = {
    parent: {
      esModuleURI: "resource:///actors/ZenBoostsParent.sys.mjs",
    },
    child: {
      esModuleURI: "resource:///actors/ZenBoostsChild.sys.mjs",
    },
    safeForUntrustedWebProcess: true,
    remoteTypes: ["web", "file"],
    enablePreference: "zen.boosts.enabled",
  };
}

export let gZenActorsManager = {
  init() {
    ActorManagerParent.addJSProcessActors(JSPROCESSACTORS);
    ActorManagerParent.addJSWindowActors(JSWINDOWACTORS);
  },
};
