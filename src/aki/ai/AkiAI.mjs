/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at http://mozilla.org/MPL/2.0/. */

/**
 * Aki AI, per browser window. Imported from ZenPreloadedScripts.js with
 * { global: "current" } once the window loads.
 *
 * AI in Aki is a verb you choose, never something that acts by itself:
 *
 *  - Screenshot & ask <AI>  (right-click a page, or Alt+Shift+X): captures
 *    what you see, opens the AI you picked in Settings (ChatGPT, Claude,
 *    Gemini or Perplexity) in a new tab, and puts the screenshot in its
 *    message box. Your own login on that site is used. Aki never presses
 *    send; you type your question and press Enter. The screenshot is also on
 *    the clipboard, so Ctrl+V works if the site needs you to log in first.
 *  - Ask this page (Alt+Shift+A): plain-words question, answered on this
 *    device with the passages of the page that answer it; click a quote to
 *    jump to it. "Send to <AI>" hands the question and page to your AI.
 *  - TL;DR (Alt+Shift+S): the 5 key sentences of the page, on this device.
 *  - Recall (Alt+Shift+R): search pages you visited in plain words
 *    ("that recipe yesterday"); the index is a file on this device.
 *  - Tidy tabs: suggests folders for loose tabs; preview, Apply, Undo.
 *  - Compare tabs: a side-by-side table of prices/specs across tabs.
 *  - Rewrite (right-click selected text in a text box): sends the text to
 *    your AI with "make shorter / friendlier / formal / fix grammar /
 *    translate".
 *
 * Prefs: aki.ai.enabled, aki.ai.provider, aki.ai.recall.enabled.
 * STATUS: written against the Firefox/Zen APIs in this tree; needs a build
 * to verify (CLAUDE.md §6).
 */

import {
  askPassages,
  summarize,
  readingTime,
  clusterTabs,
  extractSpecs,
  compareRows,
  compareVerdict,
  providerFor,
  PROVIDERS,
  REWRITE_KINDS,
  rewritePrompt,
  pagePrompt,
  hostOf,
  clip,
} from "chrome://browser/content/aki/aki-ai-text.mjs";

const lazy = {};
ChromeUtils.defineESModuleGetters(lazy, {
  AkiRecallStore: "resource:///modules/aki/AkiRecallStore.sys.mjs",
});

const PREF_ON = "aki.ai.enabled";
const PREF_PROVIDER = "aki.ai.provider";
const PREF_RECALL = "aki.ai.recall.enabled";
const HTML = "http://www.w3.org/1999/xhtml";
const COMPOSE_TIMEOUT_MS = 30000;
const MAX_SHOT_WIDTH = 2000;
const MODES = [
  ["ask", "Ask"],
  ["tldr", "TL;DR"],
  ["recall", "Recall"],
  ["tidy", "Tidy"],
  ["compare", "Compare"],
];
const REWRITE_LABELS = {
  shorter: "Shorter",
  friendlier: "Friendlier",
  formal: "More formal",
  grammar: "Fix spelling & grammar",
  english: "Translate to English",
};

function h(tag, cls, attrs, text) {
  const el = document.createElementNS(HTML, tag);
  if (cls) {
    el.className = cls;
  }
  for (const [k, v] of Object.entries(attrs || {})) {
    el.setAttribute(k, v);
  }
  if (text !== undefined) {
    el.textContent = text;
  }
  return el;
}

function xul(tag, attrs) {
  const el = document.createXULElement(tag);
  for (const [k, v] of Object.entries(attrs || {})) {
    el.setAttribute(k, v);
  }
  return el;
}

function sleep(ms) {
  return new Promise(r => setTimeout(r, ms));
}

function pasteKey() {
  return AppConstants.platform === "macosx" ? "⌘V" : "Ctrl+V";
}

function when(t) {
  const d = Date.now() - t;
  if (d < 60000) return "just now";
  if (d < 3600000) return Math.round(d / 60000) + " min ago";
  if (d < 86400000) return Math.round(d / 3600000) + " h ago";
  if (d < 2 * 86400000) return "yesterday";
  return Math.round(d / 86400000) + " days ago";
}

function isRestingTab(tab) {
  return !tab.linkedPanel || tab.hasAttribute("pending") || tab.hasAttribute("discarded");
}

class AkiAIController {
  #panel = null;
  #body = null;
  #mode = "ask";
  #pageCache = new WeakMap(); // browser -> {id, page}
  #tidyUndo = null;
  #toastTimer = null;
  #prefFns = [];
  #busy = false;

  get enabled() {
    return Services.prefs.getBoolPref(PREF_ON, true);
  }

  get provider() {
    return providerFor(Services.prefs.getStringPref(PREF_PROVIDER, "chatgpt"));
  }

  init() {
    this.#buildContextMenu();
    this.#buildTabMenu();
    this.#buildKeys();
    this.#buildUrlbarButton();
    const sync = () => document.documentElement.toggleAttribute("aki-ai", this.enabled);
    Services.prefs.addObserver(PREF_ON, sync);
    this.#prefFns.push([PREF_ON, sync]);
    sync();
    window.addEventListener(
      "unload",
      () => {
        for (const [p, fn] of this.#prefFns) {
          Services.prefs.removeObserver(p, fn);
        }
        clearTimeout(this.#toastTimer);
      },
      { once: true }
    );
  }

  // =================================================================== menus

  #buildContextMenu() {
    const menu = document.getElementById("contentAreaContextMenu");
    if (!menu) {
      return;
    }
    const sep = xul("menuseparator", { id: "aki-ai-sep" });
    const shot = xul("menuitem", { id: "aki-ai-screenshot", class: "aki-ai-menuitem" });
    shot.addEventListener("command", () => this.screenshotAndAsk(gContextMenu?.browser));

    const askSel = xul("menuitem", { id: "aki-ai-ask-selection", class: "aki-ai-menuitem" });
    askSel.addEventListener("command", () => {
      const text = this.#contextSelection();
      if (text) {
        this.#sendToProvider({ text: `Explain this:\n\n"""\n${text}\n"""` });
      }
    });

    const rewrite = xul("menu", { id: "aki-ai-rewrite", class: "aki-ai-menuitem" });
    const rwPop = xul("menupopup", { id: "aki-ai-rewrite-popup" });
    for (const kind of Object.keys(REWRITE_KINDS)) {
      const it = xul("menuitem", { label: REWRITE_LABELS[kind] });
      it.addEventListener("command", () => this.#rewrite(kind));
      rwPop.appendChild(it);
    }
    rewrite.appendChild(rwPop);

    const sub = xul("menu", { id: "aki-ai-menu", label: "Aki AI", class: "aki-ai-menuitem" });
    const pop = xul("menupopup", { id: "aki-ai-menu-popup" });
    const items = [
      ["ask", "Ask this page…", "Alt+Shift+A"],
      ["tldr", "TL;DR this page", "Alt+Shift+S"],
      ["recall", "Recall: find a page you saw…", "Alt+Shift+R"],
      ["tidy", "Tidy tabs…", ""],
      ["compare", "Compare tabs…", ""],
    ];
    for (const [mode, label, key] of items) {
      const it = xul("menuitem", { label, "data-aki-mode": mode });
      if (key) {
        it.setAttribute("acceltext", key);
      }
      it.addEventListener("command", () => this.open(mode));
      pop.appendChild(it);
    }
    sub.appendChild(pop);

    // Above "Inspect" (the developer items), else at the end.
    const before = document.getElementById("inspect-separator");
    if (before && before.parentNode === menu) {
      before.before(sep, shot, askSel, rewrite, sub);
    } else {
      menu.append(sep, shot, askSel, rewrite, sub);
    }

    menu.addEventListener("popupshowing", e => {
      if (e.target !== menu) {
        return;
      }
      const cm = window.gContextMenu;
      const on = this.enabled && !!cm;
      const name = this.provider.name;
      const webPage = on && !!cm.browser && /^https?$/.test(cm.browser.currentURI?.scheme || "");
      const editable = on && (cm.onTextInput || cm.onEditable);
      const selected = on && cm.isTextSelected;
      shot.setAttribute("label", `Screenshot & ask ${name}`);
      askSel.setAttribute("label", `Ask ${name} about the selection`);
      rewrite.setAttribute("label", `Rewrite with ${name}`);
      sep.hidden = !on;
      shot.hidden = !on || !cm.browser;
      askSel.hidden = !selected || editable;
      rewrite.hidden = !editable;
      sub.hidden = !on;
      for (const it of pop.children) {
        const m = it.getAttribute("data-aki-mode");
        it.disabled = (m === "ask" || m === "tldr") && !webPage;
      }
    });
  }

  #buildTabMenu() {
    const menu = document.getElementById("tabContextMenu");
    if (!menu) {
      return;
    }
    const sep = xul("menuseparator", { id: "aki-ai-tab-sep" });
    const compare = xul("menuitem", { id: "aki-ai-tab-compare", class: "aki-ai-menuitem" });
    compare.addEventListener("command", () => this.open("compare"));
    const tidy = xul("menuitem", { id: "aki-ai-tab-tidy", label: "Tidy tabs…", class: "aki-ai-menuitem" });
    tidy.addEventListener("command", () => this.open("tidy"));
    menu.append(sep, compare, tidy);
    menu.addEventListener("popupshowing", e => {
      if (e.target !== menu) {
        return;
      }
      const on = this.enabled;
      const n = gBrowser.selectedTabs.length;
      sep.hidden = tidy.hidden = !on;
      compare.hidden = !on || n < 2;
      compare.setAttribute("label", `Compare ${n} tabs`);
    });
  }

  #buildKeys() {
    const keyset = xul("keyset", { id: "aki-ai-keyset" });
    const commandset = xul("commandset", { id: "aki-ai-commandset" });
    const keys = [
      ["A", () => this.open("ask")],
      ["S", () => this.open("tldr")],
      ["R", () => this.open("recall")],
      ["X", () => this.screenshotAndAsk(gBrowser.selectedBrowser)],
    ];
    for (const [k, fn] of keys) {
      // A <key> only fires if it has oncommand or command="". An inline
      // oncommand is blocked by browser.xhtml's CSP (and logs an error), so
      // point the key at a <command> and listen on that instead.
      const id = "aki-ai-cmd-" + k.toLowerCase();
      const cmd = xul("command", { id });
      cmd.addEventListener("command", () => {
        if (this.enabled) {
          fn();
        }
      });
      commandset.appendChild(cmd);
      keyset.appendChild(xul("key", { id: "aki-ai-key-" + k.toLowerCase(), key: k, modifiers: "alt,shift", command: id }));
    }
    document.documentElement.append(commandset, keyset);
  }

  // Sparkle button in the address bar. It only shows while you point at or
  // type in the address bar (aki-ai.css), so it adds no permanent pixels.
  #buildUrlbarButton() {
    const host =
      document.getElementById("page-action-buttons") || document.querySelector("#urlbar .urlbar-input-container");
    if (!host) {
      return;
    }
    const btn = h("button", "aki-ai-urlbar-button", {
      id: "aki-ai-urlbar-button",
      type: "button",
      title: "Aki AI: ask, TL;DR, recall (Alt+Shift+A)",
      "aria-label": "Aki AI",
    });
    btn.addEventListener("mousedown", e => e.stopPropagation());
    btn.addEventListener("click", e => {
      e.stopPropagation();
      this.open("ask");
    });
    host.prepend(btn);
  }

  #contextSelection() {
    const cm = window.gContextMenu;
    if (!cm) {
      return "";
    }
    return String(cm.selectionInfo?.fullText || cm.selectedText || "").trim();
  }

  // ================================================================= provider

  /** Put text on the clipboard. */
  #copyText(text) {
    try {
      Cc["@mozilla.org/widget/clipboardhelper;1"].getService(Ci.nsIClipboardHelper).copyString(text);
      return true;
    } catch (e) {
      return false;
    }
  }

  async #copyImage(blob) {
    try {
      await navigator.clipboard.write([new ClipboardItem({ [blob.type]: blob })]);
      return true;
    } catch (e) {
      console.warn("Aki AI: could not copy the screenshot", e);
      return false;
    }
  }

  /**
   * Open the chosen AI in a new tab and fill its message box. Never sends.
   * @param {{text?:string, image?:{blob:Blob, bytes:ArrayBuffer}}} what
   */
  async #sendToProvider({ text = "", image = null }) {
    const p = this.provider;
    const copied = image ? await this.#copyImage(image.blob) : text ? this.#copyText(text) : false;
    const tab = gBrowser.addTrustedTab(p.url, { inBackground: false, relatedToCurrent: true });
    gBrowser.selectedTab = tab;
    this.#toast(`Opening ${p.name}…`);
    const res = await this.#composeInto(tab, p, {
      text,
      image: image ? { bytes: image.bytes, type: image.blob.type, name: "aki-screenshot.png" } : null,
    });
    if (!tab.isConnected) {
      return;
    }
    const ok = res.ok && (!image || res.attached) && (!text || res.typed);
    if (ok) {
      this.#toast(
        image
          ? `Screenshot is in ${p.name}. Type your question and press Enter.`
          : `Ready in ${p.name}. Check it and press Enter to send.`
      );
    } else if (copied) {
      this.#toast(`Log in to ${p.name} if asked, then press ${pasteKey()} in the message box.`, 9000);
    } else {
      this.#toast(`Couldn't reach ${p.name}'s message box. Log in, then try again.`, 9000);
    }
  }

  async #composeInto(tab, p, payload) {
    const until = Date.now() + COMPOSE_TIMEOUT_MS;
    while (Date.now() < until) {
      if (!tab.isConnected) {
        return { ok: false };
      }
      const browser = tab.linkedBrowser;
      let hostNow = "";
      try {
        hostNow = browser.currentURI.host;
      } catch (e) {}
      const wg = browser.browsingContext?.currentWindowGlobal;
      if (wg && p.hosts.includes(hostNow) && !browser.webProgress?.isLoadingDocument) {
        try {
          return await wg
            .getActor("AkiAI")
            .sendQuery("AkiAI:Compose", { ...payload, timeoutMs: Math.max(2000, until - Date.now()) });
        } catch (e) {
          // The page navigated while we were filling it (login redirect,
          // app reload): try again on the new page.
        }
      }
      await sleep(400);
    }
    return { ok: false, reason: "timeout" };
  }

  // =============================================================== screenshot

  async screenshotAndAsk(browser) {
    if (!this.enabled || this.#busy) {
      return;
    }
    browser = browser || gBrowser.selectedBrowser;
    const wg = browser?.browsingContext?.currentWindowGlobal;
    if (!wg) {
      this.#toast("This page can't be captured.");
      return;
    }
    this.#busy = true;
    let shot = null;
    try {
      const scale = Math.min(window.devicePixelRatio || 1, 2);
      const bitmap = await wg.drawSnapshot(null, scale, "rgb(255,255,255)");
      let w = bitmap.width;
      let hgt = bitmap.height;
      if (w > MAX_SHOT_WIDTH) {
        hgt = Math.round((hgt * MAX_SHOT_WIDTH) / w);
        w = MAX_SHOT_WIDTH;
      }
      const canvas = h("canvas");
      canvas.width = w;
      canvas.height = hgt;
      canvas.getContext("2d").drawImage(bitmap, 0, 0, w, hgt);
      bitmap.close();
      const blob = await new Promise((resolve, reject) =>
        canvas.toBlob(b => (b ? resolve(b) : reject(new Error("empty capture"))), "image/png")
      );
      const bytes = await blob.arrayBuffer();
      this.#flash(browser);
      shot = { blob, bytes };
    } catch (e) {
      console.error("Aki AI: screenshot failed", e);
      this.#toast("Couldn't capture this page.");
    } finally {
      this.#busy = false;
    }
    if (shot) {
      this.#sendToProvider({ image: shot }).catch(e => console.error("Aki AI: could not open the AI", e));
    }
  }

  // A short white flash over the page, like a camera.
  #flash(browser) {
    const stack = browser.closest(".browserStack") || browser.parentElement;
    if (!stack) {
      return;
    }
    const f = h("div", "aki-ai-shot-flash");
    stack.appendChild(f);
    setTimeout(() => f.remove(), 450);
  }

  // ================================================================== rewrite

  async #rewrite(kind) {
    let text = this.#contextSelection();
    if (!text) {
      // Nothing selected: take the whole field.
      try {
        const wg = gContextMenu?.browser?.browsingContext?.currentWindowGlobal;
        const sel = wg ? await wg.getActor("AkiAI").sendQuery("AkiAI:Selection") : null;
        text = String(sel?.text || "").trim();
      } catch (e) {}
    }
    if (!text) {
      this.#toast("Select the text you want rewritten first.");
      return;
    }
    await this.#sendToProvider({ text: rewritePrompt(kind, text) });
  }

  // ==================================================================== panel

  #ensurePanel() {
    if (this.#panel) {
      return this.#panel;
    }
    const panel = xul("panel", {
      id: "aki-ai-panel",
      role: "dialog",
      "aria-label": "Aki AI",
      class: "aki-ai-panel",
      consumeoutsideclicks: "false",
    });
    const wrap = h("div", "aki-ai-wrap");
    const head = h("div", "aki-ai-head");
    const tabs = h("div", "aki-ai-modes", { role: "tablist" });
    for (const [mode, label] of MODES) {
      const b = h("button", "aki-ai-mode", { type: "button", role: "tab", "data-mode": mode }, label);
      b.addEventListener("click", () => this.#show(mode));
      tabs.appendChild(b);
    }
    const close = h("button", "aki-ai-close", { type: "button", "aria-label": "Close", title: "Close (Esc)" });
    close.addEventListener("click", () => panel.hidePopup());
    head.append(tabs, close);
    this.#body = h("div", "aki-ai-body");
    const foot = h("div", "aki-ai-foot");
    wrap.append(head, this.#body, foot);
    panel.appendChild(wrap);
    panel.addEventListener("keydown", e => {
      if (e.key === "Escape") {
        panel.hidePopup();
      }
    });
    (document.getElementById("mainPopupSet") || document.documentElement).appendChild(panel);
    this.#panel = panel;
    return panel;
  }

  /** Open the AI card on the current page, in a mode. */
  open(mode = "ask") {
    if (!this.enabled) {
      return;
    }
    const panel = this.#ensurePanel();
    const browser = gBrowser.selectedBrowser;
    const r = (browser.closest(".browserStack") || browser).getBoundingClientRect();
    const width = 400;
    const x = window.mozInnerScreenX + Math.max(r.left + 12, r.right - width - 16);
    const y = window.mozInnerScreenY + r.top + 14;
    this.#show(mode);
    if (panel.state === "closed") {
      panel.openPopupAtScreen(Math.round(x), Math.round(y), false);
    }
  }

  #setFoot(nodes) {
    const foot = this.#panel.querySelector(".aki-ai-foot");
    foot.replaceChildren(...nodes);
  }

  #sendButton(label, fn) {
    const b = h("button", "aki-ai-send", { type: "button" }, label);
    b.addEventListener("click", () => {
      this.#panel.hidePopup();
      fn();
    });
    return b;
  }

  #device(text = "On this device · nothing sent") {
    return h("span", "aki-ai-device", {}, text);
  }

  #show(mode) {
    this.#mode = mode;
    for (const b of this.#panel.querySelectorAll(".aki-ai-mode")) {
      const on = b.dataset.mode === mode;
      b.toggleAttribute("selected", on);
      b.setAttribute("aria-selected", String(on));
    }
    this.#body.replaceChildren();
    this.#setFoot([]);
    const run = { ask: this.#renderAsk, tldr: this.#renderTldr, recall: this.#renderRecall, tidy: this.#renderTidy, compare: this.#renderCompare }[mode];
    run.call(this).catch(e => {
      console.error("Aki AI:", e);
      this.#message("Something went wrong here. Try again.");
    });
  }

  #message(text) {
    this.#body.replaceChildren(h("p", "aki-ai-msg", {}, text));
  }

  #stale(mode) {
    return this.#mode !== mode || !this.#panel || this.#panel.state === "closed";
  }

  async #page(browser) {
    const wg = browser?.browsingContext?.currentWindowGlobal;
    if (!wg || !/^https?$/.test(browser.currentURI?.scheme || "")) {
      return null;
    }
    const cached = this.#pageCache.get(browser);
    if (cached && cached.id === wg.innerWindowId) {
      return cached.page;
    }
    try {
      const page = await wg.getActor("AkiAI").sendQuery("AkiAI:Extract");
      this.#pageCache.set(browser, { id: wg.innerWindowId, page });
      return page;
    } catch (e) {
      return null;
    }
  }

  #cite(browser, index, quote) {
    try {
      browser.browsingContext.currentWindowGlobal.getActor("AkiAI").sendQuery("AkiAI:Highlight", { index, quote });
    } catch (e) {}
  }

  #focusSoon(input) {
    const go = () => input.focus();
    if (this.#panel.state === "open") {
      go();
    } else {
      this.#panel.addEventListener("popupshown", go, { once: true });
    }
  }

  // ---------------------------------------------------------------- ask

  async #renderAsk() {
    const browser = gBrowser.selectedBrowser;
    const form = h("form", "aki-ai-ask");
    const input = h("input", "aki-ai-input", { type: "text", placeholder: "Ask this page anything…", "aria-label": "Question" });
    const go = h("button", "aki-ai-go", { type: "submit", "aria-label": "Ask" });
    form.append(input, go);
    const out = h("div", "aki-ai-results", { "aria-live": "polite" });
    this.#body.append(form, out);
    this.#focusSoon(input);

    const page = await this.#page(browser);
    if (this.#stale("ask")) {
      return;
    }
    if (!page || !page.blocks.length) {
      out.appendChild(h("p", "aki-ai-msg", {}, "Ask works on web pages with readable text."));
      input.disabled = true;
      return;
    }
    out.appendChild(h("p", "aki-ai-hint", {}, `${page.blocks.length} passages read · ${readingTime(page.blocks.join(" "))} min page`));
    const p = this.provider;
    this.#setFoot([
      this.#device(),
      this.#sendButton(`Send to ${p.name}`, () =>
        this.#sendToProvider({ text: pagePrompt("ask", { ...page, text: page.blocks.join("\n"), question: input.value }) })
      ),
    ]);
    form.addEventListener("submit", e => {
      e.preventDefault();
      const q = input.value.trim();
      out.replaceChildren();
      if (!q) {
        return;
      }
      const hits = askPassages(page.blocks, q, 3);
      if (!hits.length) {
        out.appendChild(h("p", "aki-ai-msg", {}, `Nothing on this page matches that. Try other words, or send it to ${p.name}.`));
        return;
      }
      hits.forEach((hit, i) => {
        const card = h("button", "aki-ai-hit", { type: "button", title: "Show on the page" });
        card.append(
          h("span", "aki-ai-hit-tag", {}, i === 0 ? "Best match" : "Also"),
          h("q", "aki-ai-hit-quote", {}, hit.quote),
          h("span", "aki-ai-hit-cite", {}, `¶ ${hit.index + 1}`)
        );
        card.addEventListener("click", () => this.#cite(browser, hit.index, hit.quote));
        out.appendChild(card);
      });
      this.#cite(browser, hits[0].index, hits[0].quote);
    });
  }

  // --------------------------------------------------------------- tl;dr

  async #renderTldr() {
    const browser = gBrowser.selectedBrowser;
    this.#message("Reading the page…");
    const page = await this.#page(browser);
    if (this.#stale("tldr")) {
      return;
    }
    if (!page || !page.blocks.length) {
      this.#message("TL;DR works on web pages with readable text.");
      return;
    }
    const all = page.blocks.join(" ");
    const points = summarize(page.blocks, 5);
    this.#body.replaceChildren();
    this.#body.append(
      h("p", "aki-ai-title", {}, clip(page.title || hostOf(page.url), 90)),
      h("p", "aki-ai-hint", {}, `${readingTime(all)} min read → 20 s`)
    );
    if (!points.length) {
      this.#body.appendChild(h("p", "aki-ai-msg", {}, "This page is too short to sum up."));
    } else {
      const list = h("ol", "aki-ai-points");
      for (const pt of points) {
        const li = h("li");
        const b = h("button", "aki-ai-point", { type: "button", title: "Show on the page" }, pt.text);
        b.addEventListener("click", () => this.#cite(browser, pt.index, pt.text));
        li.appendChild(b);
        list.appendChild(li);
      }
      this.#body.appendChild(list);
    }
    const p = this.provider;
    this.#setFoot([
      this.#device(),
      this.#sendButton(`Deeper summary in ${p.name}`, () =>
        this.#sendToProvider({ text: pagePrompt("tldr", { ...page, text: page.blocks.join("\n") }) })
      ),
    ]);
  }

  // -------------------------------------------------------------- recall

  async #renderRecall() {
    if (!Services.prefs.getBoolPref(PREF_RECALL, true)) {
      const on = h("button", "aki-ai-send", { type: "button" }, "Turn Recall on");
      on.addEventListener("click", () => {
        Services.prefs.setBoolPref(PREF_RECALL, true);
        this.#show("recall");
      });
      this.#body.append(
        h("p", "aki-ai-msg", {}, "Recall is off. When it's on, Aki keeps a small index of pages you visit, on this device only, so you can find them in plain words."),
        on
      );
      return;
    }
    const form = h("form", "aki-ai-ask");
    const input = h("input", "aki-ai-input", {
      type: "text",
      placeholder: "e.g. that pasta recipe from yesterday",
      "aria-label": "What are you looking for?",
    });
    form.append(input, h("button", "aki-ai-go", { type: "submit", "aria-label": "Search" }));
    const out = h("div", "aki-ai-results", { "aria-live": "polite" });
    this.#body.append(form, out);
    this.#focusSoon(input);

    const count = await lazy.AkiRecallStore.count();
    if (this.#stale("recall")) {
      return;
    }
    const clear = h("button", "aki-ai-link", { type: "button" }, "Clear");
    clear.addEventListener("click", async () => {
      await lazy.AkiRecallStore.clear();
      this.#show("recall");
    });
    this.#setFoot([this.#device(`${count} pages remembered · on this device`), clear]);

    let seq = 0;
    const search = async () => {
      const mine = ++seq;
      const q = input.value.trim();
      if (!q) {
        out.replaceChildren();
        return;
      }
      const hits = await lazy.AkiRecallStore.search(q, 8);
      if (mine !== seq || this.#stale("recall")) {
        return;
      }
      out.replaceChildren();
      if (!hits.length) {
        out.appendChild(h("p", "aki-ai-msg", {}, count ? "No page you've visited matches that." : "Nothing remembered yet. Pages you visit from now on will show up here."));
        return;
      }
      for (const { doc, snippet } of hits) {
        const row = h("button", "aki-ai-recall", { type: "button", title: doc.url });
        row.append(
          h("span", "aki-ai-recall-title", {}, clip(doc.title || doc.url, 80)),
          h("span", "aki-ai-recall-meta", {}, `${hostOf(doc.url)} · ${when(doc.t)}`),
          h("span", "aki-ai-recall-snip", {}, snippet)
        );
        row.addEventListener("click", () => {
          this.#panel.hidePopup();
          if (!window.switchToTabHavingURI(doc.url, false)) {
            openTrustedLinkIn(doc.url, "tab");
          }
        });
        out.appendChild(row);
      }
    };
    let timer = null;
    input.addEventListener("input", () => {
      clearTimeout(timer);
      timer = setTimeout(search, 160);
    });
    form.addEventListener("submit", e => {
      e.preventDefault();
      clearTimeout(timer);
      search();
    });
  }

  // ---------------------------------------------------------------- tidy

  #looseTabs() {
    return gBrowser.visibleTabs.filter(
      t =>
        !t.pinned &&
        !t.group &&
        !t.closing &&
        !t.hasAttribute("zen-empty-tab") &&
        !t.hasAttribute("zen-essential") &&
        !t.hasAttribute("zen-glance-tab")
    );
  }

  async #renderTidy() {
    if (this.#tidyUndo) {
      const undo = h("button", "aki-ai-send", { type: "button" }, "Undo tidy");
      undo.addEventListener("click", () => this.#undoTidy());
      this.#body.append(h("p", "aki-ai-msg", {}, this.#tidyUndo.summary), undo);
      const again = h("button", "aki-ai-link", { type: "button" }, "Tidy again");
      again.addEventListener("click", () => {
        this.#tidyUndo = null;
        this.#show("tidy");
      });
      this.#setFoot([this.#device(), again]);
      return;
    }
    const tabs = this.#looseTabs();
    const byId = new Map(tabs.map((t, i) => [i, t]));
    const plan = clusterTabs(
      tabs.map((t, i) => {
        let url = "";
        try {
          url = t.linkedBrowser.currentURI.spec;
        } catch (e) {}
        return { id: i, url, title: t.label || "" };
      })
    );
    if (!plan.groups.length && !plan.duplicates.length) {
      this.#message(tabs.length < 3 ? "Only a few loose tabs here. Nothing to tidy." : "Your tabs don't fall into clear groups yet.");
      return;
    }
    this.#body.appendChild(h("p", "aki-ai-hint", {}, `${tabs.length} loose tabs → ${plan.groups.length} folders. Nothing changes until you press Apply.`));
    const rows = [];
    for (const g of plan.groups) {
      const box = h("div", "aki-ai-group");
      const check = h("input", "", { type: "checkbox", checked: "true", "aria-label": "Make this folder" });
      const name = h("input", "aki-ai-group-name", { type: "text", value: g.name, "aria-label": "Folder name" });
      const head = h("label", "aki-ai-group-head");
      head.append(check, name, h("span", "aki-ai-count", {}, String(g.ids.length)));
      const list = h("ul", "aki-ai-group-tabs");
      for (const id of g.ids) {
        list.appendChild(h("li", "", {}, clip(byId.get(id)?.label || "", 60)));
      }
      box.append(head, list);
      this.#body.appendChild(box);
      rows.push({ g, check, name });
    }
    let dupCheck = null;
    if (plan.duplicates.length) {
      const lab = h("label", "aki-ai-dup");
      dupCheck = h("input", "", { type: "checkbox", checked: "true" });
      lab.append(dupCheck, h("span", "", {}, `Close ${plan.duplicates.length} duplicate tab${plan.duplicates.length > 1 ? "s" : ""}`));
      this.#body.appendChild(lab);
    }
    const apply = h("button", "aki-ai-send", { type: "button" }, "Apply");
    apply.addEventListener("click", () => {
      const groups = rows
        .filter(r => r.check.checked)
        .map(r => ({ name: r.name.value.trim() || r.g.name, tabs: r.g.ids.map(id => byId.get(id)) }));
      const dups = dupCheck && dupCheck.checked ? plan.duplicates.map(id => byId.get(id)) : [];
      this.#applyTidy(groups, dups);
    });
    this.#setFoot([this.#device(), apply]);
  }

  #applyTidy(groups, dups) {
    const created = [];
    for (const g of groups) {
      const tabs = g.tabs.filter(t => t && t.isConnected && !t.closing && !t.pinned && !t.group);
      if (tabs.length < 2) {
        continue;
      }
      try {
        const folder = window.gZenFolders.createFolder(tabs, { label: g.name });
        created.push({ folder, tabs });
      } catch (e) {
        console.error("Aki AI: could not make folder", g.name, e);
      }
    }
    const closing = dups.filter(t => t && t.isConnected && !t.closing && !t.pinned);
    if (closing.length) {
      gBrowser.removeTabs(closing, { animate: true });
    }
    const parts = [];
    if (created.length) parts.push(`${created.length} folder${created.length > 1 ? "s" : ""} made`);
    if (closing.length) parts.push(`${closing.length} duplicate${closing.length > 1 ? "s" : ""} closed`);
    this.#tidyUndo = { created, closed: closing.length, summary: (parts.join(" · ") || "Nothing changed") + "." };
    this.#toast(this.#tidyUndo.summary, 8000, "Undo", () => this.#undoTidy());
    this.#show("tidy");
  }

  async #undoTidy() {
    const undo = this.#tidyUndo;
    this.#tidyUndo = null;
    if (!undo) {
      return;
    }
    for (const { folder, tabs } of undo.created) {
      try {
        if (folder.isConnected) {
          await folder.unpackTabs();
        }
        for (const t of tabs) {
          if (t.isConnected && t.pinned) {
            gBrowser.unpinTab(t);
          }
        }
      } catch (e) {
        console.error("Aki AI: could not undo folder", e);
      }
    }
    if (undo.closed) {
      try {
        window.undoCloseTab();
      } catch (e) {}
    }
    this.#toast("Tabs put back.");
    if (this.#panel && this.#panel.state !== "closed" && this.#mode === "tidy") {
      this.#show("tidy");
    }
  }

  // ------------------------------------------------------------- compare

  async #renderCompare() {
    const tabs = gBrowser.visibleTabs.filter(t => !t.closing && !t.hasAttribute("zen-empty-tab") && !t.hasAttribute("zen-glance-tab"));
    const web = tabs.filter(t => {
      try {
        return /^https?$/.test(t.linkedBrowser.currentURI.scheme);
      } catch (e) {
        return false;
      }
    });
    if (web.length < 2) {
      this.#message("Open two or more pages (products, plans, hotels…) to compare them.");
      return;
    }
    const pre = new Set(gBrowser.selectedTabs.length >= 2 ? gBrowser.selectedTabs : [gBrowser.selectedTab]);
    this.#body.appendChild(h("p", "aki-ai-hint", {}, "Pick 2–6 tabs to compare."));
    const list = h("div", "aki-ai-pick");
    const checks = [];
    for (const t of web.slice(0, 30)) {
      const lab = h("label", "aki-ai-pick-row");
      const c = h("input", "", { type: "checkbox" });
      c.checked = pre.has(t);
      lab.append(c, h("span", "", {}, clip(t.label, 54)), h("span", "aki-ai-count", {}, isRestingTab(t) ? "resting" : hostOf(t.linkedBrowser.currentURI.spec)));
      list.appendChild(lab);
      checks.push([c, t]);
    }
    this.#body.appendChild(list);
    const go = h("button", "aki-ai-send", { type: "button" }, "Compare");
    const sync = () => {
      const n = checks.filter(([c]) => c.checked).length;
      go.disabled = n < 2 || n > 6;
    };
    list.addEventListener("change", sync);
    sync();
    go.addEventListener("click", () => this.#runCompare(checks.filter(([c]) => c.checked).map(([, t]) => t)));
    this.#setFoot([this.#device(), go]);
    if (pre.size >= 2 && pre.size <= 6 && [...pre].every(t => web.includes(t))) {
      this.#runCompare([...pre]);
    }
  }

  async #runCompare(tabs) {
    this.#message("Reading the tabs…");
    const items = [];
    for (const t of tabs) {
      if (isRestingTab(t)) {
        items.push({ title: t.label, url: "", specs: {}, resting: true, text: "" });
        continue;
      }
      const page = await this.#page(t.linkedBrowser);
      const text = page ? page.blocks.join(" ") : "";
      items.push({ title: page?.title || t.label, url: page?.url || "", specs: extractSpecs(text), text });
    }
    if (this.#stale("compare")) {
      return;
    }
    const rows = compareRows(items);
    this.#body.replaceChildren();
    const resting = items.filter(i => i.resting).length;
    if (resting) {
      this.#body.appendChild(h("p", "aki-ai-hint", {}, `${resting} resting tab${resting > 1 ? "s" : ""} skipped. Open ${resting > 1 ? "them" : "it"} once to include.`));
    }
    if (!rows.length) {
      this.#body.appendChild(h("p", "aki-ai-msg", {}, "No prices or specs in common on these pages. Try product, plan or hotel pages, or send them to your AI."));
    } else {
      const table = h("table", "aki-ai-table");
      const head = h("tr");
      head.appendChild(h("th"));
      for (const it of items) {
        head.appendChild(h("th", "", { title: it.title }, clip(it.title, 28)));
      }
      table.appendChild(head);
      for (const r of rows) {
        const tr = h("tr");
        tr.appendChild(h("th", "", {}, r.label));
        r.cells.forEach((c, i) => {
          const td = h("td", i === r.best ? "aki-ai-best" : "", {}, c || "–");
          tr.appendChild(td);
        });
        table.appendChild(tr);
      }
      this.#body.appendChild(table);
      const verdict = compareVerdict(items, rows);
      if (verdict) {
        this.#body.appendChild(h("p", "aki-ai-verdict", {}, verdict));
      }
    }
    const p = this.provider;
    const again = h("button", "aki-ai-link", { type: "button" }, "Pick tabs");
    again.addEventListener("click", () => {
      gBrowser.clearMultiSelectedTabs?.();
      this.#show("compare");
    });
    this.#setFoot([
      again,
      this.#sendButton(`Compare in ${p.name}`, () => {
        const parts = items
          .filter(i => !i.resting)
          .map((i, n) => `Page ${n + 1}: ${i.title}\n${i.url}\n"""\n${clip(i.text, 2500)}\n"""`);
        this.#sendToProvider({ text: `Compare these pages side by side and tell me which is best and why.\n\n${parts.join("\n\n")}` });
      }),
    ]);
  }

  // ==================================================================== toast

  #toast(text, ms = 5000, actionLabel = "", action = null) {
    let toast = document.getElementById("aki-ai-toast");
    if (!toast) {
      toast = h("div", "aki-ai-toast", { id: "aki-ai-toast", role: "status", "aria-live": "polite" });
      toast.append(h("span", "aki-ai-toast-text"), h("button", "aki-ai-toast-action", { type: "button" }));
      document.documentElement.appendChild(toast);
    }
    toast.querySelector(".aki-ai-toast-text").textContent = text;
    const btn = toast.querySelector(".aki-ai-toast-action");
    btn.hidden = !action;
    btn.textContent = actionLabel;
    btn.onclick = action
      ? () => {
          toast.removeAttribute("open");
          action();
        }
      : null;
    toast.setAttribute("open", "true");
    clearTimeout(this.#toastTimer);
    this.#toastTimer = setTimeout(() => toast.removeAttribute("open"), ms);
  }
}

// Provider ids, for Settings (see src/zen/settings).
export const AKI_AI_PROVIDERS = Object.entries(PROVIDERS).map(([id, p]) => ({ id, name: p.name }));

if (!window.gAkiAI) {
  window.gAkiAI = new AkiAIController();
  window.gAkiAI.init();
}
