/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at http://mozilla.org/MPL/2.0/. */

/**
 * AkiAIChild — the page side of Aki AI. Runs in the web content process of
 * each top-level http(s) page and only reads the page when asked:
 *
 *  AkiAI:Extract    → {title, url, lang, blocks[]}  readable text blocks of
 *                     the page's main content, in reading order.
 *  AkiAI:Highlight  {index, quote} → scrolls to a block and flashes it
 *                     (the citations in Ask / TL;DR).
 *  AkiAI:Selection  → {text, editable} the selected text.
 *  AkiAI:Compose    {text, image?:{bytes,type,name}} → on an AI provider's
 *                     page, waits for its message box, puts the text and/or
 *                     image in it, and stops. It never presses send.
 *
 * Recall: after a page has loaded and settled, and only when
 * aki.ai.recall.enabled is on, it sends the title and the first ~2500
 * characters of readable text to AkiAIParent, which keeps them in a file in
 * the profile. Private windows, AI provider pages and non-http(s) pages are
 * never indexed. Nothing goes over the network.
 *
 * STATUS: written against Gecko's JSWindowActor/Xray APIs; needs a build to
 * verify (CLAUDE.md §6).
 */

const BLOCK_SEL = "p, li, blockquote, pre, td, dd, figcaption, h1, h2, h3, h4";
const SKIP_SEL =
  "nav, footer, aside, header, form, menu, dialog, [role=navigation], [role=banner], [role=contentinfo], " +
  "[role=complementary], [aria-hidden=true], [hidden], script, style, noscript, template";
const MAX_BLOCKS = 400;
const MAX_CHARS = 120000;
const RECALL_CHARS = 2500;
const RECALL_DELAY_MS = 1800;
const PROVIDER_HOSTS = ["chatgpt.com", "chat.openai.com", "claude.ai", "gemini.google.com", "perplexity.ai", "www.perplexity.ai"];

const COMPOSERS = {
  "chatgpt.com": ["#prompt-textarea", "div.ProseMirror[contenteditable=true]", "textarea"],
  "chat.openai.com": ["#prompt-textarea", "textarea"],
  "claude.ai": ["div.ProseMirror[contenteditable=true]", "[contenteditable=true][role=textbox]"],
  "gemini.google.com": ["rich-textarea div[contenteditable=true]", ".ql-editor[contenteditable=true]"],
  "perplexity.ai": ["#ask-input", "textarea", "[contenteditable=true][role=textbox]"],
  "www.perplexity.ai": ["#ask-input", "textarea", "[contenteditable=true][role=textbox]"],
};

function clean(s) {
  return String(s || "").replace(/\s+/g, " ").trim();
}

export class AkiAIChild extends JSWindowActorChild {
  #blocks = [];
  #recallTimer = 0;

  // ------------------------------------------------------------ events

  handleEvent(event) {
    if (event.type === "pageshow") {
      this.#scheduleRecall();
    }
  }

  didDestroy() {
    if (this.#recallTimer && this.contentWindow) {
      this.contentWindow.clearTimeout(this.#recallTimer);
    }
    this.#recallTimer = 0;
    this.#blocks = [];
  }

  async receiveMessage(msg) {
    switch (msg.name) {
      case "AkiAI:Extract":
        return this.#extract();
      case "AkiAI:Highlight":
        return this.#highlight(msg.data || {});
      case "AkiAI:Selection":
        return this.#selection();
      case "AkiAI:Compose":
        return this.#compose(msg.data || {});
    }
    return null;
  }

  // --------------------------------------------------------- extraction

  #isHidden(el) {
    const win = this.contentWindow;
    if (!el.getClientRects().length) {
      return true;
    }
    const cs = win.getComputedStyle(el);
    return !cs || cs.visibility === "hidden" || cs.display === "none";
  }

  #collect(root, maxChars) {
    const out = [];
    let total = 0;
    for (const el of root.querySelectorAll(BLOCK_SEL)) {
      if (out.length >= MAX_BLOCKS || total >= maxChars) {
        break;
      }
      if (el.closest(SKIP_SEL)) {
        continue;
      }
      const tag = el.localName;
      const heading = /^h\d$/.test(tag);
      // A list item / cell that wraps paragraphs: let the paragraphs speak.
      if (!heading && tag !== "p" && el.querySelector("p, li, pre, blockquote")) {
        continue;
      }
      const text = clean(el.textContent);
      if (text.length < (heading ? 8 : 40)) {
        continue;
      }
      if (this.#isHidden(el)) {
        continue;
      }
      out.push({ el, text });
      total += text.length;
    }
    return out;
  }

  // Reads the page. Only AkiAI:Extract keeps the elements (for citations);
  // Recall reads a short prefix and leaves them alone.
  #extract(maxChars = MAX_CHARS, keep = true) {
    const doc = this.document;
    const win = this.contentWindow;
    if (!doc || !doc.body) {
      return { title: "", url: "", lang: "", blocks: [] };
    }
    const main = doc.querySelector("article, main, [role=main], #content, .post, .article");
    let found = main ? this.#collect(main, maxChars) : [];
    if (found.length < 3) {
      found = this.#collect(doc.body, maxChars);
    }
    if (found.length < 3) {
      // Text that lives in plain <div>s: fall back to the rendered text.
      const raw = String(doc.body.innerText || "").split(/\n\s*\n|\n/);
      found = raw
        .map(clean)
        .filter(t => t.length >= 40)
        .slice(0, MAX_BLOCKS)
        .map(text => ({ el: null, text }));
    }
    if (keep) {
      this.#blocks = found;
    }
    return {
      title: clean(doc.title),
      url: String(win.location.href),
      lang: doc.documentElement.lang || "",
      blocks: found.map(b => b.text),
    };
  }

  // ----------------------------------------------------------- citation

  #highlight({ index, quote }) {
    const win = this.contentWindow;
    const doc = this.document;
    const b = this.#blocks[index];
    let el = b && b.el && b.el.isConnected ? b.el : null;
    if (!el && quote) {
      // The block went away (single-page apps): find the text instead.
      try {
        win.getSelection().removeAllRanges();
        if (win.find(String(quote).slice(0, 80), false, false, true, false, false, false)) {
          return true;
        }
      } catch (e) {}
      return false;
    }
    if (!el) {
      return false;
    }
    el.scrollIntoView({ block: "center", behavior: win.matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" });
    try {
      const range = doc.createRange();
      range.selectNodeContents(el);
      const sel = win.getSelection();
      sel.removeAllRanges();
      sel.addRange(range);
    } catch (e) {}
    try {
      el.animate(
        Cu.cloneInto(
          [
            { backgroundColor: "rgba(255, 150, 136, 0.42)", boxShadow: "0 0 0 6px rgba(238, 127, 192, 0.28)" },
            { backgroundColor: "transparent", boxShadow: "0 0 0 0 transparent" },
          ],
          win
        ),
        Cu.cloneInto({ duration: 1800, easing: "ease-out" }, win)
      );
    } catch (e) {}
    return true;
  }

  // ---------------------------------------------------------- selection

  #selection() {
    const win = this.contentWindow;
    const doc = this.document;
    const active = doc.activeElement;
    if (active && (active.localName === "textarea" || (active.localName === "input" && /^(text|search|email|url|)$/.test(active.type || "")))) {
      const { selectionStart: s, selectionEnd: e, value } = active;
      const text = s !== e ? value.slice(s, e) : value;
      return { text, editable: true };
    }
    const text = String(win.getSelection() || "");
    const editable = !!(active && active.isContentEditable);
    return { text, editable };
  }

  // ------------------------------------------------------------ compose

  #sleep(ms) {
    return new Promise(r => this.contentWindow.setTimeout(r, ms));
  }

  #findComposer() {
    const doc = this.document;
    const host = this.contentWindow.location.hostname;
    const sels = [...(COMPOSERS[host] || []), "[contenteditable=true][role=textbox]", "div[contenteditable=true]", "textarea"];
    for (const sel of sels) {
      for (const el of doc.querySelectorAll(sel)) {
        if (!this.#isHidden(el) && !el.disabled && !el.readOnly) {
          return el;
        }
      }
    }
    return null;
  }

  #textOf(el) {
    return el.localName === "textarea" || el.localName === "input" ? el.value : el.textContent;
  }

  #pasteEvent(target, dt) {
    const win = this.contentWindow;
    const init = Cu.cloneInto({ bubbles: true, cancelable: true, composed: true, clipboardData: dt }, win, {
      wrapReflectors: true,
    });
    const ev = new win.ClipboardEvent("paste", init);
    // false = the page handled it (called preventDefault).
    return !target.dispatchEvent(ev);
  }

  #insertText(el, text) {
    const win = this.contentWindow;
    const doc = this.document;
    el.focus();
    const before = this.#textOf(el);
    // 1. A paste event: rich editors (ProseMirror, Quill) take multi-line
    //    text from it the same way as a real paste.
    try {
      const dt = new win.DataTransfer();
      dt.setData("text/plain", text);
      if (this.#pasteEvent(el, dt) && this.#textOf(el) !== before) {
        return true;
      }
    } catch (e) {}
    // 2. execCommand: goes through beforeinput/input like typing.
    try {
      if (doc.execCommand("insertText", false, text) && this.#textOf(el) !== before) {
        return true;
      }
    } catch (e) {}
    // 3. Plain fields: set the value the way React expects and fire input.
    if (el.localName === "textarea" || el.localName === "input") {
      const proto = el.localName === "textarea" ? win.HTMLTextAreaElement.prototype : win.HTMLInputElement.prototype;
      const setter = Object.getOwnPropertyDescriptor(Cu.waiveXrays(proto), "value").set;
      setter.call(Cu.waiveXrays(el), (before ? before + "\n" : "") + text);
      el.dispatchEvent(new win.Event("input", Cu.cloneInto({ bubbles: true }, win)));
      return true;
    }
    return false;
  }

  #attachImage(el, image) {
    const win = this.contentWindow;
    const doc = this.document;
    const file = new win.File(
      Cu.cloneInto([new Uint8Array(image.bytes)], win),
      image.name || "screenshot.png",
      Cu.cloneInto({ type: image.type || "image/png", lastModified: Date.now() }, win)
    );
    const dt = new win.DataTransfer();
    dt.items.add(file);
    el.focus();
    // 1. Paste it, like Ctrl+V of a copied image.
    try {
      if (this.#pasteEvent(el, dt)) {
        return "paste";
      }
    } catch (e) {}
    // 2. The provider's own "attach file" input.
    const inputs = [...doc.querySelectorAll("input[type=file]")];
    const input =
      inputs.find(i => /image|\*/.test(i.accept || "")) || inputs.find(i => !i.accept) || inputs[0];
    if (input) {
      try {
        input.mozSetFileArray([file]);
      } catch (e) {
        input.files = dt.files;
      }
      input.dispatchEvent(new win.Event("input", Cu.cloneInto({ bubbles: true }, win)));
      input.dispatchEvent(new win.Event("change", Cu.cloneInto({ bubbles: true }, win)));
      return "input";
    }
    // 3. Drop it on the message box.
    try {
      const init = Cu.cloneInto({ bubbles: true, cancelable: true, dataTransfer: dt }, win, { wrapReflectors: true });
      el.dispatchEvent(new win.DragEvent("dragenter", init));
      el.dispatchEvent(new win.DragEvent("dragover", init));
      if (!el.dispatchEvent(new win.DragEvent("drop", init))) {
        return "drop";
      }
    } catch (e) {}
    return "";
  }

  async #compose({ text, image, timeoutMs = 20000 }) {
    const host = this.contentWindow.location.hostname;
    if (!PROVIDER_HOSTS.includes(host)) {
      return { ok: false, reason: "not-provider" };
    }
    const until = Date.now() + timeoutMs;
    let el = null;
    while (!(el = this.#findComposer())) {
      if (Date.now() > until || !this.contentWindow) {
        return { ok: false, reason: "no-composer" };
      }
      await this.#sleep(300);
    }
    // Let the app finish hydrating before we type into it.
    await this.#sleep(600);
    el = this.#findComposer() || el;
    let attached = "";
    if (image && image.bytes) {
      attached = this.#attachImage(el, image);
      // Uploads render a preview first; give it a moment before the text.
      await this.#sleep(500);
      el = this.#findComposer() || el;
    }
    let typed = false;
    if (text) {
      typed = this.#insertText(el, text);
    }
    el.focus();
    return { ok: true, typed, attached };
  }

  // ------------------------------------------------------------- recall

  #scheduleRecall() {
    const win = this.contentWindow;
    if (!win) {
      return;
    }
    if (this.#recallTimer) {
      win.clearTimeout(this.#recallTimer);
    }
    this.#recallTimer = win.setTimeout(() => {
      this.#recallTimer = 0;
      try {
        this.#indexForRecall();
      } catch (e) {}
    }, RECALL_DELAY_MS);
  }

  #indexForRecall() {
    // Opt-in only (C-08): default off, so an undefined pref never indexes.
    if (!Services.prefs.getBoolPref("aki.ai.enabled", false) || !Services.prefs.getBoolPref("aki.ai.recall.enabled", false)) {
      return;
    }
    if (this.browsingContext.usePrivateBrowsing) {
      return;
    }
    const win = this.contentWindow;
    const doc = this.document;
    if (!win || !doc || !doc.body || !/^https?:$/.test(win.location.protocol)) {
      return;
    }
    if (PROVIDER_HOSTS.includes(win.location.hostname) || !/html/.test(doc.contentType || "")) {
      return;
    }
    // Skip sensitive pages (C-08): anything with a password field (login,
    // banking, webmail), anything the server marked Cache-Control: no-store
    // (account/session pages), and any host the user excluded.
    if (doc.querySelector("input[type=password]")) {
      return;
    }
    try {
      const ch = this.docShell?.currentDocumentChannel;
      if (ch instanceof Ci.nsIHttpChannel && /no-store/i.test(ch.getResponseHeader("Cache-Control"))) {
        return;
      }
    } catch (e) {
      // No Cache-Control header, or channel unavailable: not a reason to skip.
    }
    if (this.#recallExcluded(win.location.hostname)) {
      return;
    }
    const { title, url, blocks } = this.#extract(RECALL_CHARS, false);
    let text = "";
    for (const b of blocks) {
      if (text.length >= RECALL_CHARS) {
        break;
      }
      text += (text ? " " : "") + b;
    }
    if (!title && text.length < 40) {
      return;
    }
    this.sendAsyncMessage("AkiAI:Index", { url, title, text: text.slice(0, RECALL_CHARS) });
  }

  // True if `host` (or a parent domain of it) is in the user's exclude list.
  #recallExcluded(host) {
    host = String(host || "").toLowerCase();
    if (!host) {
      return false;
    }
    let raw = "";
    try {
      raw = Services.prefs.getStringPref("aki.ai.recall.exclude-hosts", "");
    } catch (e) {
      return false;
    }
    for (const entry of raw.toLowerCase().split(/[\s,]+/)) {
      const h = entry.trim();
      if (h && (host === h || host.endsWith("." + h))) {
        return true;
      }
    }
    return false;
  }
}
