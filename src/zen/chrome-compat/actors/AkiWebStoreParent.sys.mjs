/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at http://mozilla.org/MPL/2.0/. */

/**
 * AkiWebStoreParent — parent side of the "Add to Aki" button on Chrome Web
 * Store pages. The child sends an extension id; this side runs the install
 * (download, convert, AddonManager prompt) in the parent process, where the
 * page cannot reach. Status: written, needs a build to verify.
 */

const lazy = {};
ChromeUtils.defineESModuleGetters(lazy, {
  AkiWebStoreInstall: "resource:///modules/aki/AkiWebStoreInstall.sys.mjs",
});

const ID_RE = /^[a-p]{32}$/;

export class AkiWebStoreParent extends JSWindowActorParent {
  async receiveMessage(message) {
    if (message.name !== "AkiWebStore:Install") return null;
    const id = message.data?.id;
    if (typeof id !== "string" || !ID_RE.test(id)) {
      return { ok: false, error: "That is not a Chrome Web Store extension." };
    }
    // Only act for the store's own top-level page.
    const host = this.browsingContext.currentURI?.host;
    if (host !== "chromewebstore.google.com" && host !== "chrome.google.com") {
      return { ok: false, error: "Installs only start from the Chrome Web Store." };
    }
    const browser = this.browsingContext.top.embedderElement;
    try {
      await lazy.AkiWebStoreInstall.installFromId(id, browser);
      return { ok: true };
    } catch (e) {
      console.error("Aki: Web Store install failed", e);
      return { ok: false, error: String(e?.message || e) };
    }
  }
}
