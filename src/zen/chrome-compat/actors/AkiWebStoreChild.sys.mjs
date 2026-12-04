/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at http://mozilla.org/MPL/2.0/. */

/**
 * AkiWebStoreChild — puts an "Add to Aki" button on Chrome Web Store
 * extension pages (chromewebstore.google.com/detail/<slug>/<id>).
 *
 * The store is a single-page app and its markup changes, so this does not
 * depend on its class names. It looks for the store's own "Add to Chrome"
 * button by its text, relabels it "Add to Aki" and takes over its click. If
 * none shows up, it adds its own floating button. Clicking sends the id to
 * AkiWebStoreParent, which installs. Status: written, needs a build to verify.
 */

const ID_RE = /^[a-p]{32}$/;
const STORE_LABEL = /^\s*add to chrome\s*$/i;
const OWN_ID = "aki-webstore-add";

export function webStoreIdFromLocation(href) {
  try {
    const u = new URL(href);
    if (u.hostname !== "chromewebstore.google.com" &&
        !(u.hostname === "chrome.google.com" && u.pathname.startsWith("/webstore"))) {
      return null;
    }
    const parts = u.pathname.split("/").filter(Boolean);
    if (!parts.includes("detail")) return null;
    for (let i = parts.length - 1; i >= 0; i--) {
      if (ID_RE.test(parts[i])) return parts[i];
    }
  } catch (_) {}
  return null;
}

export class AkiWebStoreChild extends JSWindowActorChild {
  #observer = null;
  #lastHref = "";
  #busy = false;
  #timer = 0;

  handleEvent(event) {
    if (event.type === "DOMContentLoaded" || event.type === "pageshow") {
      this.#watch();
      this.#refresh();
    }
  }

  didDestroy() {
    this.#observer?.disconnect();
    this.#observer = null;
  }

  get #doc() {
    return this.contentWindow?.document;
  }

  // The store swaps pages without a load; re-check when the DOM settles.
  #watch() {
    if (this.#observer || !this.#doc?.documentElement) return;
    // Window-level capture runs before any of the store's own handlers.
    this.contentWindow.addEventListener("click", (e) => {
      const b = e.target?.closest?.("button[data-aki-adopted]");
      if (!b) return;
      e.preventDefault();
      e.stopImmediatePropagation();
      this.#install(b.dataset.akiId, b);
    }, true);
    this.#observer = new this.contentWindow.MutationObserver(() => {
      if (this.#timer) return;
      this.#timer = this.contentWindow.setTimeout(() => {
        this.#timer = 0;
        this.#refresh();
      }, 250);
    });
    this.#observer.observe(this.#doc.documentElement, { childList: true, subtree: true });
  }

  #refresh() {
    const doc = this.#doc;
    if (!doc) return;
    const href = this.contentWindow.location.href;
    const id = webStoreIdFromLocation(href);
    const own = doc.getElementById(OWN_ID);
    if (!id) {
      own?.remove();
      this.#lastHref = href;
      return;
    }
    if (href !== this.#lastHref) {
      own?.remove();
      this.#lastHref = href;
    }

    const storeButton = this.#findStoreButton(doc);
    if (storeButton) {
      doc.getElementById(OWN_ID)?.remove();
      this.#adopt(storeButton, id);
    } else if (!doc.getElementById(OWN_ID)) {
      this.#addFloating(doc, id);
    }
  }

  #findStoreButton(doc) {
    for (const b of doc.querySelectorAll("button")) {
      if (b.dataset.akiAdopted) return b;
      if (STORE_LABEL.test(b.textContent || "")) return b;
    }
    return null;
  }

  #setLabel(button, text) {
    // The store nests the label in spans; replace the deepest text node.
    const walker = this.#doc.createTreeWalker(button, this.contentWindow.NodeFilter.SHOW_TEXT);
    let last = null;
    while (walker.nextNode()) {
      if (walker.currentNode.nodeValue.trim()) last = walker.currentNode;
    }
    if (last) last.nodeValue = text;
    else button.textContent = text;
  }

  #adopt(button, id) {
    button.dataset.akiId = id;
    if (!button.dataset.akiAdopted) {
      button.dataset.akiAdopted = "1";
      button.disabled = false;
    }
    if (!this.#busy) this.#setLabel(button, "Add to Aki");
  }

  #addFloating(doc, id) {
    const b = doc.createElement("button");
    b.id = OWN_ID;
    b.type = "button";
    b.textContent = "Add to Aki";
    b.dataset.akiId = id;
    b.setAttribute("style", [
      "position:fixed", "right:24px", "bottom:24px", "z-index:2147483647",
      "padding:12px 22px", "border:0", "border-radius:999px", "cursor:pointer",
      "font:600 15px system-ui,sans-serif", "color:#fff",
      "background:linear-gradient(135deg,#ff9e7a,#ff7eb0 50%,#8d7bff)",
      "box-shadow:0 10px 30px rgba(141,123,255,.35)",
    ].join(";"));
    b.addEventListener("click", () => this.#install(b.dataset.akiId, b));
    doc.body?.appendChild(b);
  }

  async #install(id, button) {
    if (this.#busy || !ID_RE.test(id || "")) return;
    this.#busy = true;
    this.#setLabel(button, "Adding…");
    let result;
    try {
      result = await this.sendQuery("AkiWebStore:Install", { id });
    } catch (e) {
      result = { ok: false, error: String(e?.message || e) };
    }
    this.#busy = false;
    if (!button.isConnected) return;
    if (result?.ok) {
      // AddonManager shows its own confirm prompt from here.
      this.#setLabel(button, "Add to Aki");
    } else {
      this.#setLabel(button, "Couldn't add. Try again");
      button.title = result?.error || "";
    }
  }
}
