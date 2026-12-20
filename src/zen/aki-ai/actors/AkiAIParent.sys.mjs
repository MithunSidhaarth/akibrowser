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
    // Trust the parent's own document URI, not a URL from the content process
    // (C-09): the stored URL later drives Places history removal, so a hostile
    // renderer must not be able to choose it. Title and text are page content
    // and can only come from the child; clamp them.
    const url = this.manager?.documentURI?.spec;
    if (typeof url !== "string" || !/^https?:/.test(url)) {
      return null;
    }
    const data = msg.data || {};
    lazy.AkiRecallStore.add({
      url: url.slice(0, 2048),
      title: String(data.title || "").slice(0, 300),
      text: String(data.text || "").slice(0, 2500),
    });
    return null;
  }
}
