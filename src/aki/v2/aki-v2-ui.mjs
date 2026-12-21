/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at http://mozilla.org/MPL/2.0/. */

/**
 * Shared UI helpers for the Aki v2 window modules. Every helper works on the
 * browser window passed in, so the modules stay free of globals.
 */

const HTML = "http://www.w3.org/1999/xhtml";

export function ui(win) {
  const doc = win.document;

  function h(tag, cls, attrs, text) {
    const el = doc.createElementNS(HTML, tag);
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
    const el = doc.createXULElement(tag);
    for (const [k, v] of Object.entries(attrs || {})) {
      el.setAttribute(k, v);
    }
    return el;
  }

  let toastTimer = 0;
  /** A small pill at the bottom of the window. actions: [[label, fn]] */
  function toast(text, actions = [], ms = 3500) {
    let t = doc.getElementById("aki-v2-toast");
    if (!t) {
      t = h("div", "aki-v2-toast", { id: "aki-v2-toast", role: "status", "aria-live": "polite" });
      (doc.getElementById("tabbrowser-tabbox") || doc.documentElement).appendChild(t);
    }
    t.replaceChildren(h("span", "", {}, text));
    for (const [label, fn] of actions) {
      const b = h("button", "aki-v2-toast-btn", { type: "button" }, label);
      b.addEventListener("click", () => {
        t.removeAttribute("open");
        fn();
      });
      t.appendChild(b);
    }
    t.setAttribute("open", "");
    win.clearTimeout(toastTimer);
    toastTimer = win.setTimeout(() => t.removeAttribute("open"), ms);
  }

  /** A popup panel with a title; returns {panel, body}. */
  function panel(id, title) {
    let p = doc.getElementById(id);
    if (p) {
      return { panel: p, body: p.querySelector(".aki-v2-body") };
    }
    p = xul("panel", { id, class: "aki-v2-panel", role: "dialog", "aria-label": title, consumeoutsideclicks: "false" });
    const wrap = h("div", "aki-v2-wrap");
    const head = h("div", "aki-v2-head");
    head.append(h("span", "aki-v2-title", {}, title));
    const close = h("button", "aki-v2-close", { type: "button", "aria-label": "Close", title: "Close (Esc)" });
    close.addEventListener("click", () => p.hidePopup());
    head.append(close);
    const body = h("div", "aki-v2-body");
    wrap.append(head, body);
    p.appendChild(wrap);
    p.addEventListener("keydown", e => {
      if (e.key === "Escape") {
        p.hidePopup();
      }
    });
    (doc.getElementById("mainPopupSet") || doc.documentElement).appendChild(p);
    return { panel: p, body };
  }

  /** Open a panel under an anchor, or centred near the top of the window. */
  function open(p, anchor) {
    if (anchor && anchor.isConnected && anchor.getBoundingClientRect().width) {
      p.openPopup(anchor, "after_start", 0, 6, false, false);
    } else {
      const x = win.screenX + win.outerWidth / 2 - 190;
      const y = win.screenY + 90;
      p.openPopupAtScreen(Math.round(x), Math.round(y), false);
    }
  }

  const keyset = xul("keyset", { id: "aki-v2-keys" });
  const commandset = xul("commandset", { id: "aki-v2-commands" });
  doc.documentElement.append(commandset, keyset);

  /** Register a shortcut. mods like "alt,shift". key may be a keycode name (VK_UP). */
  function key(id, k, mods, fn) {
    const cmdId = "aki-v2-cmd-" + id;
    const cmd = xul("command", { id: cmdId });
    cmd.addEventListener("command", fn);
    commandset.appendChild(cmd);
    const attrs = { id: "aki-v2-key-" + id, modifiers: mods, command: cmdId };
    if (k.startsWith("VK_")) {
      attrs.keycode = k;
    } else {
      attrs.key = k;
    }
    keyset.appendChild(xul("key", attrs));
  }

  /** Add an item to a context menu, before Aki AI's separator if it exists. */
  function menuItem(menuId, id, label, fn, showing) {
    const menu = doc.getElementById(menuId);
    if (!menu) {
      return null;
    }
    const it = xul("menuitem", { id, label, class: "aki-v2-menuitem" });
    it.addEventListener("command", fn);
    menu.appendChild(it);
    if (showing) {
      menu.addEventListener("popupshowing", e => {
        if (e.target === menu) {
          it.hidden = !showing();
        }
      });
    }
    return it;
  }

  function hostOf(browser) {
    try {
      return browser.currentURI.host.replace(/^www\./, "");
    } catch (e) {
      return "";
    }
  }

  function actor(browser) {
    try {
      return browser.browsingContext?.currentWindowGlobal?.getActor("AkiPage") || null;
    } catch (e) {
      return null;
    }
  }

  async function ask(browser, name, data) {
    const a = actor(browser);
    if (!a) {
      return null;
    }
    try {
      return await a.sendQuery(name, data || {});
    } catch (e) {
      return null;
    }
  }

  function pref(name, def) {
    const t = typeof def;
    try {
      if (t === "boolean") {
        return Services.prefs.getBoolPref(name, def);
      }
      if (t === "number") {
        return Services.prefs.getIntPref(name, def);
      }
      return Services.prefs.getStringPref(name, def);
    } catch (e) {
      return def;
    }
  }

  function watchPref(name, fn) {
    Services.prefs.addObserver(name, fn);
    win.addEventListener("unload", () => Services.prefs.removeObserver(name, fn), { once: true });
  }

  function setPref(name, value) {
    const t = typeof value;
    if (t === "boolean") {
      Services.prefs.setBoolPref(name, value);
    } else if (t === "number") {
      Services.prefs.setIntPref(name, value);
    } else {
      Services.prefs.setStringPref(name, value);
    }
  }

  function svgIcon(paths) {
    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="context-stroke" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round">${paths}</svg>`;
  }

  return { h, xul, toast, panel, open, key, menuItem, hostOf, actor, ask, pref, watchPref, setPref, svgIcon, doc, win };
}
