/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at http://mozilla.org/MPL/2.0/. */

/**
 * AkiPageParent — forwards page events from AkiPageChild to the window's
 * AkiV2 controller (src/aki/v2/AkiV2.mjs), which owns all the UI.
 *
 * The content process is untrusted, so we do not forward whatever name it
 * sends (C-17): only the three events the child actually emits pass, each is
 * reshaped to the fields its handlers expect, and the URL is taken from the
 * parent's own document — never from the child, because it keys stored
 * typed-text and feeds history lookups.
 */

// The only child -> parent messages AkiPageChild sends.
const ALLOWED = new Set(["AkiPage:Shown", "AkiPage:Typed", "AkiPage:SpeedShown"]);

export class AkiPageParent extends JSWindowActorParent {
  receiveMessage(msg) {
    if (!ALLOWED.has(msg.name)) {
      return null;
    }
    const browser = this.browsingContext?.top?.embedderElement;
    const win = browser?.ownerGlobal;
    if (!win?.AkiV2) {
      return null;
    }
    const url = this.manager?.documentURI?.spec || "";
    const src = msg.data || {};
    let data;
    switch (msg.name) {
      case "AkiPage:Shown":
        data = { url };
        break;
      case "AkiPage:Typed":
        if (typeof src.key !== "string" || typeof src.value !== "string") {
          return null;
        }
        data = { url, key: src.key.slice(0, 512), value: src.value.slice(0, 50000) };
        break;
      case "AkiPage:SpeedShown":
        data = { rate: Number(src.rate) || 1 };
        break;
    }
    try {
      return win.AkiV2.pageEvent(msg.name, browser, data);
    } catch (e) {
      console.error("AkiPage: window handler failed", e);
      return null;
    }
  }
}
