/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at http://mozilla.org/MPL/2.0/. */

/**
 * AkiAIParent — receives Recall entries from AkiAIChild and hands them to
 * the on-device Recall store. Everything else (extract, highlight, compose)
 * is asked for by the window module with sendQuery on the child.
 */

const lazy = {};
ChromeUtils.defineESModuleGetters(lazy, {
  AkiRecallStore: "resource:///modules/aki/AkiRecallStore.sys.mjs",
});

export class AkiAIParent extends JSWindowActorParent {
  receiveMessage(msg) {
    if (msg.name !== "AkiAI:Index") {
      return null;
    }
    // Never index private windows, whatever the child says.
    if (this.browsingContext?.usePrivateBrowsing) {
      return null;
    }
    const data = msg.data || {};
    if (typeof data.url !== "string" || !/^https?:/.test(data.url)) {
      return null;
    }
    lazy.AkiRecallStore.add({
      url: data.url.slice(0, 2048),
      title: String(data.title || "").slice(0, 300),
      text: String(data.text || "").slice(0, 2500),
    });
    return null;
  }
}
