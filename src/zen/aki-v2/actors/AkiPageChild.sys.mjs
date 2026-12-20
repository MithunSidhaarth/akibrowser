/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at http://mozilla.org/MPL/2.0/. */

/**
 * AkiPageChild — the page side of the Aki v2 features. One actor for every
 * top-level http(s) page; it does nothing until asked, except:
 *  - video keys (S slower, D faster, R reset) when aki.video.keys is on and
 *    focus is not in a text field;
 *  - remembering what you type in long text fields for typed-text rescue
 *    (never password, card or one-time-code fields; never in private windows);
 *  - re-applying your highlights and the darkening when a page loads;
 *  - clean links: a click on a Google/Facebook/Reddit/YouTube redirect hop
 *    or a Google AMP link goes straight to the real page (aki.links.unwrap).
 *
 * Messages from the window (AkiV2.mjs / AkiPageParent):
 *  AkiPage:Boost {pct, preset}     volume booster on every media element
 *  AkiPage:SkipSilence {on}        speed through silent parts
 *  AkiPage:Speed {rate}            set playback rate
 *  AkiPage:Dark {on, strength}     Dark everywhere
 *  AkiPage:Highlight {color}       wrap the selection, return its anchor
 *  AkiPage:ApplyHighlights {items} paint stored highlights
 *  AkiPage:Pick                    let the user click an element (Page Watch)
 *  AkiPage:Scroll {y?}             read or set scroll position (snapshots)
 *  AkiPage:Dims                    page size for full-page capture
 *  AkiPage:Text {selector}         text of an element (Page Watch on visit)
 *  AkiPage:Fill {key, value}       put rescued text back (typed-text rescue)
 *
 * STATUS: written against Gecko's JSWindowActor/Xray APIs; needs a build to
 * verify (CLAUDE.md §6).
 */

const lazy = {};
ChromeUtils.defineLazyGetter(lazy, "L", () => ChromeUtils.importESModule("chrome://browser/content/aki/aki-v2-logic.mjs"));

const DARK_SHEET_ID = "aki-dark";
const HL_CLASS = "aki-hl";
const TYPED_MIN = 40; // characters before a field is worth rescuing
const SKIP_TICK_MS = 100;

export class AkiPageChild extends JSWindowActorChild {
  #graphs = new WeakMap(); // media element -> {ctx, src, gain, comp, ...}
  #boost = { pct: 100, preset: "off" };
  #skip = false;
  #skipTimer = 0;
  #skipState = new WeakMap();
  #darkSheet = null;
  #typedTimer = 0;
  #picker = null;

  // ------------------------------------------------------------ events

  handleEvent(event) {
    switch (event.type) {
      case "pageshow":
        this.sendAsyncMessage("AkiPage:Shown", { url: this.document.documentURI });
        break;
      case "play":
        if (this.#boost.pct !== 100 || this.#boost.preset !== "off" || this.#skip) {
          this.#attach(event.target);
        }
        break;
      case "keydown":
        this.#videoKeys(event);
        break;
      case "input":
        this.#typed(event.target);
        break;
      case "mousedown":
      case "click":
        this.#unwrap(event);
        break;
    }
  }

  // ---------------------------------------------------------- messages

  receiveMessage(msg) {
    const d = msg.data || {};
    switch (msg.name) {
      case "AkiPage:Boost":
        return this.#setBoost(d.pct, d.preset);
      case "AkiPage:SkipSilence":
        return this.#setSkip(!!d.on);
      case "AkiPage:Speed":
        for (const v of this.#media()) {
          v.playbackRate = d.rate;
        }
        return d.rate;
      case "AkiPage:Dark":
        return this.#dark(d.on, d.strength);
      case "AkiPage:Highlight":
        return this.#highlightSelection(d.color);
      case "AkiPage:ApplyHighlights":
        return this.#applyHighlights(d.items || []);
      case "AkiPage:Pick":
        return this.#pick();
      case "AkiPage:Scroll":
        if (typeof d.y === "number") {
          this.contentWindow.scrollTo(0, d.y);
        }
        return { y: this.contentWindow.scrollY, h: this.document.documentElement?.scrollHeight || 0 };
      case "AkiPage:Dims": {
        const el = this.document.documentElement;
        return {
          w: Math.max(el?.scrollWidth || 0, this.contentWindow.innerWidth),
          h: Math.min(Math.max(el?.scrollHeight || 0, this.contentWindow.innerHeight), 20000),
          x: this.contentWindow.scrollX,
          y: this.contentWindow.scrollY,
          vw: this.contentWindow.innerWidth,
          vh: this.contentWindow.innerHeight,
        };
      }
      case "AkiPage:Text": {
        let el = null;
        try {
          el = this.document.querySelector(d.selector);
        } catch (e) {}
        return el ? String(el.textContent || "").replace(/\s+/g, " ").trim().slice(0, 2000) : null;
      }
      case "AkiPage:Fill":
        return this.#fill(d.key, d.value);
    }
    return null;
  }

  // ------------------------------------------------------- volume booster

  *#media() {
    yield* this.document.querySelectorAll("video, audio");
  }

  #crossOriginBlocked(el) {
    // Web Audio returns silence for cross-origin media fetched without CORS.
    // Leave those alone (they stay at 100%) rather than mute them.
    const src = el.currentSrc || el.src || "";
    if (!src || src.startsWith("blob:") || src.startsWith("data:") || el.crossOrigin) {
      return false;
    }
    try {
      return new URL(src).origin !== this.document.nodePrincipal.origin;
    } catch (e) {
      return true;
    }
  }

  #attach(el) {
    if (this.#graphs.has(el)) {
      this.#apply(this.#graphs.get(el));
      return true;
    }
    if (this.#crossOriginBlocked(el)) {
      return false;
    }
    try {
      const win = this.contentWindow;
      const ctx = new win.AudioContext();
      const src = ctx.createMediaElementSource(el);
      const hp = ctx.createBiquadFilter();
      hp.type = "highpass";
      const low = ctx.createBiquadFilter();
      low.type = "lowshelf";
      low.frequency.value = 120;
      const peak = ctx.createBiquadFilter();
      peak.type = "peaking";
      peak.frequency.value = 2000;
      peak.Q.value = 0.9;
      const gain = ctx.createGain();
      const comp = ctx.createDynamicsCompressor();
      const an = ctx.createAnalyser();
      an.fftSize = 1024;
      src.connect(hp);
      hp.connect(low);
      low.connect(peak);
      peak.connect(gain);
      gain.connect(comp);
      comp.connect(ctx.destination);
      src.connect(an);
      const g = { ctx, el, hp, low, peak, gain, comp, an, buf: new Float32Array(an.fftSize) };
      this.#graphs.set(el, g);
      this.#apply(g);
      return true;
    } catch (e) {
      console.warn("Aki boost: could not attach", e);
      return false;
    }
  }

  #apply(g) {
    const s = lazy.L.boostGraph(this.#boost.pct, this.#boost.preset);
    const t = g.ctx.currentTime;
    g.gain.gain.setTargetAtTime(s.gain, t, 0.03);
    g.comp.threshold.value = s.limiter.threshold;
    g.comp.ratio.value = s.limiter.ratio;
    g.comp.knee.value = s.limiter.knee;
    g.comp.attack.value = s.limiter.attack;
    g.comp.release.value = s.limiter.release;
    g.low.gain.value = s.eq.lowShelf;
    g.peak.gain.value = s.eq.peak;
    g.hp.frequency.value = s.eq.highpass;
    if (g.ctx.state === "suspended") {
      g.ctx.resume().catch(() => {});
    }
  }

  #setBoost(pct, preset) {
    this.#boost = { pct: lazy.L.clampBoost(pct), preset: preset || "off" };
    let applied = 0;
    let skipped = 0;
    for (const el of this.#media()) {
      if (this.#attach(el)) {
        applied++;
      } else {
        skipped++;
      }
    }
    return { applied, skipped, pct: this.#boost.pct };
  }

  // ---------------------------------------------------------- video tools

  #setSkip(on) {
    this.#skip = on;
    this.contentWindow.clearInterval(this.#skipTimer);
    if (!on) {
      for (const v of this.#media()) {
        const st = this.#skipState.get(v);
        if (st) {
          v.playbackRate = st.baseRate;
        }
      }
      return false;
    }
    for (const v of this.#media()) {
      this.#attach(v);
    }
    this.#skipTimer = this.contentWindow.setInterval(() => {
      const now = Date.now();
      for (const v of this.#media()) {
        const g = this.#graphs.get(v);
        if (!g || v.paused) {
          continue;
        }
        g.an.getFloatTimeDomainData(g.buf);
        const prev = this.#skipState.get(v) || { baseRate: v.playbackRate };
        const next = lazy.L.silenceStep(prev, lazy.L.rms(g.buf), now);
        if (v.playbackRate !== next.rate) {
          v.playbackRate = next.rate;
        }
        this.#skipState.set(v, next);
      }
    }, SKIP_TICK_MS);
    return true;
  }

  #videoKeys(e) {
    if (e.ctrlKey || e.altKey || e.metaKey || e.defaultPrevented) {
      return;
    }
    const k = e.key.toLowerCase();
    if (!["s", "d", "r"].includes(k) || !Services.prefs.getBoolPref("aki.video.keys", true)) {
      return;
    }
    const t = e.target;
    if (t && (t.isContentEditable || /^(input|textarea|select)$/i.test(t.localName))) {
      return;
    }
    const vids = [...this.document.querySelectorAll("video")].filter(v => !v.paused);
    if (!vids.length) {
      return;
    }
    for (const v of vids) {
      let r = v.playbackRate;
      r = k === "r" ? 1 : k === "d" ? Math.min(4, r + 0.25) : Math.max(0.25, r - 0.25);
      v.playbackRate = r;
      const st = this.#skipState.get(v);
      if (st) {
        st.baseRate = r;
      }
    }
    this.sendAsyncMessage("AkiPage:SpeedShown", { rate: vids[0].playbackRate });
    e.preventDefault();
    e.stopPropagation();
  }

  // ------------------------------------------------------- dark everywhere

  #dark(on, strength) {
    const utils = this.contentWindow.windowUtils;
    if (this.#darkSheet) {
      try {
        utils.removeSheetUsingURIString(this.#darkSheet, utils.USER_SHEET);
      } catch (e) {}
      this.#darkSheet = null;
    }
    this.document.documentElement?.removeAttribute(DARK_SHEET_ID);
    if (!on) {
      return false;
    }
    const win = this.contentWindow;
    const root = this.document.documentElement;
    const body = this.document.body;
    const supportsDark =
      win.matchMedia("(prefers-color-scheme: dark)").matches &&
      /dark/.test(win.getComputedStyle(root).colorScheme || "");
    let bg = body ? win.getComputedStyle(body).backgroundColor : "";
    if (!bg || /rgba\(0, 0, 0, 0\)|transparent/.test(bg)) {
      bg = win.getComputedStyle(root).backgroundColor;
    }
    if (!lazy.L.needsDark(bg, supportsDark)) {
      return false;
    }
    const f = lazy.L.darkFilter(strength);
    const css =
      `html{filter:${f}!important;background:#fff!important}` +
      `img,video,picture,canvas,iframe,svg image,embed,object,[style*="background-image"]{filter:invert(1) hue-rotate(180deg)!important}` +
      `img[src$=".svg"]{filter:none!important}`;
    this.#darkSheet = "data:text/css;charset=utf-8," + encodeURIComponent(css);
    utils.loadSheetUsingURIString(this.#darkSheet, utils.USER_SHEET);
    root?.setAttribute(DARK_SHEET_ID, "");
    return true;
  }

  // ------------------------------------------------------------ highlights

  #textIndex() {
    // Flatten the body's text nodes into one string with offsets.
    const doc = this.document;
    const walker = doc.createTreeWalker(doc.body || doc.documentElement, this.contentWindow.NodeFilter.SHOW_TEXT, {
      acceptNode: n =>
        n.parentElement && !/^(script|style|noscript|textarea)$/i.test(n.parentElement.localName)
          ? this.contentWindow.NodeFilter.FILTER_ACCEPT
          : this.contentWindow.NodeFilter.FILTER_REJECT,
    });
    const nodes = [];
    let text = "";
    let n;
    while ((n = walker.nextNode())) {
      nodes.push({ node: n, start: text.length });
      text += n.data;
    }
    return { text, nodes };
  }

  #offsetOf(index, node, offset) {
    const hit = index.nodes.find(x => x.node === node);
    return hit ? hit.start + offset : -1;
  }

  #wrapRange(index, start, end, color, id) {
    for (const { node, start: s } of index.nodes) {
      const e = s + node.data.length;
      if (e <= start || s >= end) {
        continue;
      }
      const a = Math.max(0, start - s);
      const b = Math.min(node.data.length, end - s);
      const range = this.document.createRange();
      range.setStart(node, a);
      range.setEnd(node, b);
      const mark = this.document.createElement("mark");
      mark.className = HL_CLASS;
      mark.dataset.akiHl = id;
      mark.style.cssText = `background:${color || "#ffd6ea"};color:inherit;border-radius:2px;padding:0 1px`;
      try {
        range.surroundContents(mark);
      } catch (e) {}
    }
  }

  #highlightSelection(color) {
    const sel = this.contentWindow.getSelection();
    if (!sel || sel.isCollapsed || !sel.rangeCount) {
      return null;
    }
    const r = sel.getRangeAt(0);
    const index = this.#textIndex();
    const start = this.#offsetOf(index, r.startContainer, r.startOffset);
    const end = this.#offsetOf(index, r.endContainer, r.endOffset);
    if (start < 0 || end <= start) {
      return null;
    }
    const anchor = lazy.L.makeAnchor(index.text, start, end);
    const id = String(Date.now());
    this.#wrapRange(index, start, end, color, id);
    sel.removeAllRanges();
    return { id, anchor, title: this.document.title, url: this.document.documentURI };
  }

  #applyHighlights(items) {
    let n = 0;
    for (const it of items) {
      if (this.document.querySelector(`mark[data-aki-hl="${this.contentWindow.CSS.escape(String(it.id))}"]`)) {
        continue;
      }
      const index = this.#textIndex();
      const hit = lazy.L.findAnchor(index.text, it.anchor);
      if (hit) {
        this.#wrapRange(index, hit.start, hit.end, it.color, String(it.id));
        n++;
      }
    }
    return n;
  }

  // ------------------------------------------------------ Page Watch picker

  #pick() {
    if (this.#picker) {
      return this.#picker.promise;
    }
    const doc = this.document;
    const win = this.contentWindow;
    const box = doc.createElement("div");
    box.style.cssText =
      "position:fixed;pointer-events:none;z-index:2147483647;border:2px solid #EE7FC0;border-radius:6px;" +
      "background:rgba(238,127,192,.12);transition:all .08s";
    const tip = doc.createElement("div");
    tip.textContent = "Click the part of the page to watch · Esc to cancel";
    tip.style.cssText =
      "position:fixed;left:50%;top:12px;transform:translateX(-50%);z-index:2147483647;background:#1a1624;color:#fff;" +
      "font:600 13px system-ui;padding:8px 14px;border-radius:999px;box-shadow:0 8px 24px rgba(0,0,0,.3)";
    doc.documentElement.append(box, tip);
    let target = null;
    const { promise, resolve } = Promise.withResolvers();
    const move = e => {
      target = e.target;
      const r = target.getBoundingClientRect();
      Object.assign(box.style, { left: r.left + "px", top: r.top + "px", width: r.width + "px", height: r.height + "px" });
    };
    const done = result => {
      win.removeEventListener("mousemove", move, true);
      win.removeEventListener("click", click, true);
      win.removeEventListener("keydown", key, true);
      box.remove();
      tip.remove();
      this.#picker = null;
      resolve(result);
    };
    const click = e => {
      e.preventDefault();
      e.stopPropagation();
      const el = e.target;
      done({ selector: this.#selectorFor(el), text: String(el.textContent || "").replace(/\s+/g, " ").trim().slice(0, 2000) });
    };
    const key = e => {
      if (e.key === "Escape") {
        e.preventDefault();
        done(null);
      }
    };
    win.addEventListener("mousemove", move, true);
    win.addEventListener("click", click, true);
    win.addEventListener("keydown", key, true);
    this.#picker = { promise };
    return promise;
  }

  #selectorFor(el) {
    const parts = [];
    for (let n = el; n && n.nodeType === 1 && n !== this.document.documentElement; n = n.parentElement) {
      if (n.id && /^[A-Za-z][\w-]*$/.test(n.id)) {
        parts.unshift("#" + n.id);
        break;
      }
      let part = n.localName;
      const sib = [...(n.parentElement?.children || [])].filter(c => c.localName === n.localName);
      if (sib.length > 1) {
        part += `:nth-of-type(${sib.indexOf(n) + 1})`;
      }
      parts.unshift(part);
    }
    return parts.join(" > ");
  }

  // ------------------------------------------------------- S6 clean links

  #unwrap(event) {
    if (event.button > 1 || !Services.prefs.getBoolPref("aki.links.unwrap", true)) {
      return;
    }
    const a = event.target?.closest?.("a[href]");
    if (!a) {
      return;
    }
    const real = lazy.L.unwrapLink(a.href);
    if (real) {
      // Rewrite before the page's own click handlers or the navigation run.
      a.href = real;
      a.removeAttribute("ping");
    }
  }

  // --------------------------------------------------- typed-text rescue

  #fieldKey(el) {
    return [el.localName, el.name || "", el.id || "", el.form?.action || ""].join("|");
  }

  #rescuable(el) {
    if (!el || this.browsingContext.usePrivateBrowsing) {
      return false;
    }
    if (el.localName === "textarea") {
      return true;
    }
    if (el.isContentEditable) {
      return true;
    }
    if (el.localName !== "input") {
      return false;
    }
    const type = (el.type || "text").toLowerCase();
    const ac = (el.autocomplete || "").toLowerCase();
    return (
      ["text", "search", "email", "url"].includes(type) &&
      !/(cc-|one-time-code|password|current-password|new-password)/.test(ac) &&
      !/(card|cvv|cvc|otp|pin|ssn)/i.test(el.name || "")
    );
  }

  #typed(el) {
    if (!Services.prefs.getBoolPref("aki.undo.text", false) || !this.#rescuable(el)) {
      return;
    }
    this.contentWindow.clearTimeout(this.#typedTimer);
    this.#typedTimer = this.contentWindow.setTimeout(() => {
      const value = el.isContentEditable ? el.innerText : el.value;
      if (String(value || "").length < TYPED_MIN) {
        return;
      }
      this.sendAsyncMessage("AkiPage:Typed", {
        url: this.document.documentURI,
        key: el.isContentEditable ? "editable|" + this.#selectorFor(el) : this.#fieldKey(el),
        value: String(value).slice(0, 50000),
      });
    }, 800);
  }

  #fill(key, value) {
    let el = null;
    if (key.startsWith("editable|")) {
      el = this.document.querySelector(key.slice(9));
    } else {
      el = [...this.document.querySelectorAll("textarea, input")].find(f => this.#fieldKey(f) === key);
    }
    if (!el) {
      return false;
    }
    if (el.isContentEditable) {
      el.innerText = value;
    } else {
      el.value = value;
    }
    el.dispatchEvent(new this.contentWindow.Event("input", { bubbles: true }));
    el.focus();
    return true;
  }

  didDestroy() {
    this.#skip = false;
  }
}
