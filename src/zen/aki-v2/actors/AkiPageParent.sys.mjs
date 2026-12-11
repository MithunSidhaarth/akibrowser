/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at http://mozilla.org/MPL/2.0/. */

/**
 * AkiPageParent — forwards page events from AkiPageChild to the window's
 * AkiV2 controller (src/aki/v2/AkiV2.mjs), which owns all the UI.
 */

export class AkiPageParent extends JSWindowActorParent {
  receiveMessage(msg) {
    const browser = this.browsingContext?.top?.embedderElement;
    const win = browser?.ownerGlobal;
    if (!win?.AkiV2) {
      return null;
    }
    try {
      return win.AkiV2.pageEvent(msg.name, browser, msg.data || {}, this.browsingContext);
    } catch (e) {
      console.error("AkiPage: window handler failed", e);
      return null;
    }
  }
}
