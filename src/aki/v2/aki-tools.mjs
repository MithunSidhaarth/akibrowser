/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at http://mozilla.org/MPL/2.0/. */

/**
 *  F3 Highlights & notes — select text, right-click → Highlight (or
 *     Alt+Shift+H). Highlights come back when you revisit; add a note from
 *     the toast. The Library (Alt+Shift+J, chrome://browser/content/aki/
 *     aki-library.html) collects them and exports Markdown.
 *  F6 Dark everywhere — aki.dark.mode off/system/always darkens light pages
 *     that have no dark theme of their own; Alt+Shift+D turns it off or on
 *     for one site; aki.dark.strength sets how dark.
 *  R2 Page Watch — right-click → "Watch part of this page…", click the part
 *     (a price, a stock count, a list). Aki re-checks it every
 *     aki.watch.minutes and tells you when it changes; price drops get their
 *     own alert. Pages that build that part with scripts are re-checked
 *     each time you open them instead.
 *  F5 Shelf — drag text, links or images anywhere and a tray appears at the
 *     bottom of the sidebar; drop to keep, drag out to use. Alt+Shift+B
 *     opens it. Unpinned items clear after a day. Recent downloads sit at
 *     the end, ready to drag into an upload box.
 *  F2 Side apps — pin any site (WhatsApp, Spotify, ChatGPT…) as a small
 *     icon above the sidebar's bottom buttons. It opens in a floating panel
 *     over the page, stays signed in and stays loaded. Each app can belong to
 *     one space.
 */

import {
  pageKey,
  pruneShelf,
  shelfItem,
  describeChange,
} from "chrome://browser/content/aki/aki-v2-logic.mjs";

const { AkiStore } = ChromeUtils.importESModule("resource:///modules/aki/AkiStore.sys.mjs");
const LIBRARY = "chrome://browser/content/aki/aki-library.html";
const HL_COLORS = ["#ffd6ea", "#ffe3a3", "#c9f2d8", "#d9ccff"];

export async function initTools(U, bus, { firstWindow }) {
  const { win, doc, h } = U;
  const gBrowser = win.gBrowser;
  const sys = Services.scriptSecurityManager.getSystemPrincipal();

  // ============================================================ highlights

  const hl = await AkiStore.open("highlights", { pages: {} });

  async function highlight(color = HL_COLORS[0]) {
    const b = gBrowser.selectedBrowser;
    const r = await U.ask(b, "AkiPage:Highlight", { color });
    if (!r) {
      U.toast("Select some text first");
      return;
    }
    const key = pageKey(r.url);
    const page = (hl.data.pages[key] ||= { url: r.url, title: r.title, items: [] });
    page.title = r.title || page.title;
    const item = { id: r.id, anchor: r.anchor, color, note: "", t: Date.now() };
    page.items.push(item);
    hl.save();
    U.toast("Highlighted", [
      ["Add note", () => noteFor(page, item)],
      ["Library", openLibrary],
    ]);
  }

  function noteFor(page, item) {
    const { panel, body } = U.panel("aki-note-panel", "Note");
    const q = h("blockquote", "aki-v2-quote", {}, item.anchor.exact.slice(0, 280));
    const ta = h("textarea", "aki-v2-input", { rows: "4", placeholder: "Your note" });
    ta.value = item.note || "";
    const save = h("button", "aki-v2-primary", { type: "button" }, "Save note");
    save.addEventListener("click", () => {
      item.note = ta.value.trim();
      hl.save();
      panel.hidePopup();
    });
    body.replaceChildren(q, ta, save);
    U.open(panel);
    win.requestAnimationFrame(() => ta.focus());
  }

  function openLibrary() {
    const existing = gBrowser.tabs.find(t => t.linkedBrowser.currentURI.spec === LIBRARY);
    if (existing) {
      gBrowser.selectedTab = existing;
    } else {
      gBrowser.selectedTab = gBrowser.addTrustedTab(LIBRARY);
    }
  }

  U.key("highlight", "H", "alt,shift", () => highlight());
  U.key("library", "J", "alt,shift", openLibrary);
  U.menuItem("contentAreaContextMenu", "aki-highlight", "Highlight", () => highlight(), () => !!win.gContextMenu?.isTextSelected && !win.gContextMenu?.onTextInput);

  // ============================================================== dark

  const dark = await AkiStore.open("dark", { off: {}, on: {} });

  function darkWanted(browser) {
    const host = U.hostOf(browser);
    if (dark.data.on[host]) {
      return true;
    }
    if (dark.data.off[host]) {
      return false;
    }
    const mode = U.pref("aki.dark.mode", "system");
    return mode === "always" || (mode === "system" && win.matchMedia("(prefers-color-scheme: dark)").matches);
  }

  const applyDark = b => U.ask(b, "AkiPage:Dark", { on: darkWanted(b), strength: U.pref("aki.dark.strength", 90) });

  function toggleDarkSite() {
    const b = gBrowser.selectedBrowser;
    const host = U.hostOf(b);
    if (!host) {
      return;
    }
    const now = darkWanted(b);
    delete dark.data.on[host];
    delete dark.data.off[host];
    (now ? dark.data.off : dark.data.on)[host] = true;
    dark.save();
    applyDark(b);
    U.toast(now ? `Dark mode off for ${host}` : `Dark mode on for ${host}`);
  }
  U.key("dark", "D", "alt,shift", toggleDarkSite);
  U.menuItem("contentAreaContextMenu", "aki-dark-site", "Dark mode for this site", toggleDarkSite, () => {
    const it = doc.getElementById("aki-dark-site");
    if (it) {
      it.label = darkWanted(gBrowser.selectedBrowser) ? "Turn off dark mode for this site" : "Dark mode for this site";
    }
    return !win.gContextMenu?.onTextInput;
  });
  const reDark = () => {
    for (const t of gBrowser.tabs) {
      if (!t.hasAttribute("pending")) {
        applyDark(t.linkedBrowser);
      }
    }
  };
  U.watchPref("aki.dark.mode", reDark);
  U.watchPref("aki.dark.strength", reDark);
  win.matchMedia("(prefers-color-scheme: dark)").addEventListener("change", reDark);

  // ======================================================== page watch

  const watch = await AkiStore.open("watch", { items: [] });

  async function addWatch() {
    const b = gBrowser.selectedBrowser;
    if (!/^https?:/.test(b.currentURI.spec)) {
      return;
    }
    U.toast("Click the part of the page to watch. Esc cancels.", [], 4000);
    const pick = await U.ask(b, "AkiPage:Pick", {});
    if (!pick || !pick.selector) {
      return;
    }
    watch.data.items.push({
      id: String(Date.now()),
      url: b.currentURI.spec,
      title: gBrowser.selectedTab.label,
      selector: pick.selector,
      text: pick.text,
      t: Date.now(),
      checked: Date.now(),
      changes: [],
    });
    watch.save();
    U.toast(`Watching “${pick.text.slice(0, 40) || "that part"}”. Aki will tell you when it changes.`, [["Library", openLibrary]]);
  }
  U.key("watch", "W", "alt,shift", addWatch);
  U.menuItem("contentAreaContextMenu", "aki-watch", "Watch part of this page…", addWatch, () => !win.gContextMenu?.onTextInput);

  function recordChange(item, text) {
    const c = describeChange(item.text, text);
    item.checked = Date.now();
    if (!c) {
      return;
    }
    item.changes.unshift({ t: Date.now(), from: item.text, to: text, kind: c.kind });
    item.changes = item.changes.slice(0, 20);
    item.text = text;
    item.unread = true;
    watch.save();
    const title = c.kind === "drop" ? "Price drop" : "Page changed";
    try {
      Cc["@mozilla.org/alerts-service;1"].getService(Ci.nsIAlertsService).showAlertNotification(
        "chrome://branding/content/icon64.png",
        `${title} · ${item.title.slice(0, 50)}`,
        c.text,
        true,
        item.url,
        {
          observe: (_s, topic) => {
            if (topic === "alertclickcallback") {
              win.focus();
              gBrowser.selectedTab = gBrowser.addTrustedTab(item.url);
            }
          },
        }
      );
    } catch (e) {}
    U.toast(`${title}: ${item.title.slice(0, 40)}`, [["Open", () => (gBrowser.selectedTab = gBrowser.addTrustedTab(item.url))]], 9000);
  }

  async function checkAll() {
    const mins = U.pref("aki.watch.minutes", 30);
    for (const item of watch.data.items) {
      if (Date.now() - (item.checked || 0) < mins * 60000) {
        continue;
      }
      try {
        const res = await win.fetch(item.url, { credentials: "include", cache: "no-store" });
        const html = await res.text();
        const dom = new win.DOMParser().parseFromString(html, "text/html");
        const el = dom.querySelector(item.selector);
        if (!el) {
          item.checked = Date.now();
          item.needsVisit = true;
          continue;
        }
        recordChange(item, String(el.textContent || "").replace(/\s+/g, " ").trim().slice(0, 2000));
      } catch (e) {
        item.checked = Date.now();
      }
    }
    watch.save();
  }
  if (firstWindow) {
    win.setTimeout(checkAll, 60000);
    win.setInterval(checkAll, 5 * 60000);
  }

  // =============================================================== shelf

  const shelf = await AkiStore.open("shelf", { items: [] });
  const recentDownloads = [];
  bus.on("download-done", dl => {
    recentDownloads.unshift({ path: dl.target.path, name: PathUtils.filename(dl.target.path) });
    recentDownloads.splice(3);
    if (tray.hasAttribute("open")) {
      renderShelf();
    }
  });

  const tray = h("div", "aki-shelf", { id: "aki-shelf", role: "region", "aria-label": "Shelf" });
  const foot = doc.getElementById("zen-sidebar-foot-buttons");
  (foot?.parentNode || doc.getElementById("tabbrowser-tabbox") || doc.documentElement).insertBefore(tray, foot || null);

  function renderShelf() {
    shelf.data.items = pruneShelf(shelf.data.items, Date.now());
    const head = h("div", "aki-shelf-head");
    head.append(h("b", "", {}, "Shelf"), h("span", "", {}, "Drop here · drag out to use"));
    const close = h("button", "aki-v2-close", { type: "button", "aria-label": "Close shelf" });
    close.addEventListener("click", () => tray.removeAttribute("open"));
    head.appendChild(close);
    const list = h("div", "aki-shelf-list");
    for (const it of shelf.data.items) {
      const el = h("div", "aki-shelf-item", { draggable: "true", "data-kind": it.kind, title: it.title });
      if (it.kind === "image") {
        el.appendChild(h("img", "", { src: it.data, alt: "" }));
      } else {
        el.appendChild(h("span", "", {}, it.kind === "link" ? it.title : it.text.slice(0, 90)));
      }
      el.addEventListener("dragstart", e => {
        const dt = e.dataTransfer;
        if (it.kind === "link") {
          dt.setData("text/uri-list", it.url);
          dt.setData("text/plain", it.url);
        } else if (it.kind === "text") {
          dt.setData("text/plain", it.text);
        } else {
          dt.setData("text/uri-list", it.data);
          dt.setData("text/plain", it.data);
        }
        dt.effectAllowed = "copy";
      });
      el.addEventListener("dblclick", () => {
        if (it.kind === "link") {
          gBrowser.selectedTab = gBrowser.addTrustedTab(it.url);
        } else if (it.kind === "text") {
          win.navigator.clipboard.writeText(it.text);
          U.toast("Copied");
        }
      });
      const pin = h("button", "aki-shelf-pin", { type: "button", "aria-pressed": String(!!it.pinned), title: it.pinned ? "Unpin" : "Keep" }, it.pinned ? "●" : "○");
      pin.addEventListener("click", () => {
        it.pinned = !it.pinned;
        shelf.save();
        renderShelf();
      });
      const del = h("button", "aki-shelf-pin", { type: "button", "aria-label": "Remove" }, "×");
      del.addEventListener("click", () => {
        shelf.data.items = shelf.data.items.filter(x => x !== it);
        shelf.save();
        renderShelf();
      });
      el.append(pin, del);
      list.appendChild(el);
    }
    for (const d of recentDownloads) {
      const el = h("div", "aki-shelf-item", { draggable: "true", "data-kind": "file", title: d.name });
      el.appendChild(h("span", "", {}, "⤓ " + d.name));
      el.addEventListener("dragstart", e => {
        try {
          const f = Cc["@mozilla.org/file/local;1"].createInstance(Ci.nsIFile);
          f.initWithPath(d.path);
          e.dataTransfer.mozSetDataAt("application/x-moz-file", f, 0);
          e.dataTransfer.effectAllowed = "copy";
        } catch (err) {}
      });
      list.appendChild(el);
    }
    if (!list.children.length) {
      list.appendChild(h("p", "aki-v2-empty", {}, "Drag text, links or images here."));
    }
    tray.replaceChildren(head, list);
  }

  tray.addEventListener("dragover", e => {
    e.preventDefault();
    tray.setAttribute("dropping", "");
  });
  tray.addEventListener("dragleave", () => tray.removeAttribute("dropping"));
  tray.addEventListener("drop", async e => {
    e.preventDefault();
    tray.removeAttribute("dropping");
    const dt = e.dataTransfer;
    const now = Date.now();
    const add = it => it && shelf.data.items.unshift(it);
    const file = dt.files?.[0];
    if (file && /^image\//.test(file.type) && file.size < 5 * 1024 * 1024) {
      const data = await new Promise(r => {
        const fr = new win.FileReader();
        fr.onload = () => r(fr.result);
        fr.readAsDataURL(file);
      });
      add(shelfItem({ image: data, title: file.name }, now));
    } else {
      const url = (dt.getData("text/uri-list") || "").split("\n").find(l => l && !l.startsWith("#"));
      const text = dt.getData("text/plain");
      add(shelfItem({ url: url || (/^https?:\/\/\S+$/.test(text) ? text : ""), text, title: dt.getData("text/x-moz-url-desc") || "" }, now));
    }
    shelf.save();
    renderShelf();
  });

  // Show the tray while something is being dragged over the window.
  let dragTimer = 0;
  win.addEventListener(
    "dragenter",
    e => {
      if (!U.pref("aki.shelf.enabled", true)) {
        return;
      }
      const types = [...(e.dataTransfer?.types || [])];
      if (types.some(t => /text\/plain|text\/uri-list|Files|application\/x-moz-file/.test(t)) && !tray.hasAttribute("open")) {
        renderShelf();
        tray.setAttribute("open", "");
        tray.setAttribute("auto", "");
      }
      win.clearTimeout(dragTimer);
    },
    true
  );
  win.addEventListener(
    "dragend",
    () => {
      dragTimer = win.setTimeout(() => {
        if (tray.hasAttribute("auto")) {
          tray.removeAttribute("open");
          tray.removeAttribute("auto");
        }
      }, 1500);
    },
    true
  );
  win.addEventListener("drop", () => win.setTimeout(() => tray.removeAttribute("auto"), 0), true);

  function toggleShelf() {
    if (tray.hasAttribute("open")) {
      tray.removeAttribute("open");
    } else {
      renderShelf();
      tray.setAttribute("open", "");
      tray.removeAttribute("auto");
    }
  }
  U.key("shelf", "B", "alt,shift", toggleShelf);
  bus.expose("addToShelf", item => {
    if (item) {
      shelf.data.items.unshift(item);
      shelf.save();
    }
  });

  // ============================================================ side apps

  const apps = await AkiStore.open("sideapps", { apps: [] });
  const SUGGEST = [
    ["WhatsApp", "https://web.whatsapp.com/"],
    ["Spotify", "https://open.spotify.com/"],
    ["ChatGPT", "https://chatgpt.com/"],
    ["Claude", "https://claude.ai/"],
    ["Gmail", "https://mail.google.com/"],
    ["Calendar", "https://calendar.google.com/"],
    ["Slack", "https://app.slack.com/client"],
    ["Notion", "https://www.notion.so/"],
  ];
  const strip = h("div", "aki-sideapps", { id: "aki-sideapps", role: "toolbar", "aria-label": "Side apps" });
  (foot?.parentNode || doc.documentElement).insertBefore(strip, foot || null);
  const host = h("div", "aki-sideapp-host", { id: "aki-sideapp-host" });
  (doc.getElementById("tabbrowser-tabbox") || doc.documentElement).appendChild(host);
  const live = new Map(); // app id -> {frame, browser}
  let shown = null;

  const favicon = url => {
    try {
      return "page-icon:" + new URL(url).origin + "/";
    } catch (e) {
      return "";
    }
  };

  function renderStrip() {
    const space = win.gZenWorkspaces?.activeWorkspace;
    const btns = apps.data.apps
      .filter(a => !a.space || a.space === space)
      .map(a => {
        const b = h("button", "aki-sideapp-btn", { type: "button", title: a.title, "aria-label": a.title, "aria-pressed": String(shown === a.id) });
        b.appendChild(h("img", "", { src: favicon(a.url), alt: "" }));
        b.addEventListener("click", () => toggleApp(a));
        b.addEventListener("contextmenu", e => {
          e.preventDefault();
          appMenu(a, b);
        });
        return b;
      });
    const add = h("button", "aki-sideapp-btn add", { type: "button", title: "Add a side app", "aria-label": "Add a side app" }, "+");
    add.addEventListener("click", () => addAppPanel(add));
    strip.replaceChildren(...btns, add);
  }

  function frameFor(a) {
    let f = live.get(a.id);
    if (f) {
      return f;
    }
    const frame = h("div", "aki-sideapp-frame", { role: "dialog", "aria-label": a.title });
    const bar = h("div", "aki-sideapp-bar");
    bar.appendChild(h("b", "", {}, a.title));
    const reload = h("button", "aki-v2-iconbtn", { type: "button", title: "Reload" }, "↻");
    const asTab = h("button", "aki-v2-iconbtn", { type: "button", title: "Open as a tab" }, "↗");
    const close = h("button", "aki-v2-close", { type: "button", "aria-label": "Hide" });
    bar.append(reload, asTab, close);
    const browser = doc.createXULElement("browser");
    for (const [k, v] of Object.entries({
      type: "content",
      remote: "true",
      maychangeremoteness: "true",
      messagemanagergroup: "aki-sideapps",
      disableglobalhistory: "true",
      autocompletepopup: "PopupAutoComplete",
      flex: "1",
      class: "aki-sideapp-browser",
    })) {
      browser.setAttribute(k, v);
    }
    frame.append(bar, browser);
    host.appendChild(frame);
    browser.fixupAndLoadURIString(a.url, { triggeringPrincipal: sys });
    reload.addEventListener("click", () => browser.reload());
    asTab.addEventListener("click", () => {
      gBrowser.selectedTab = gBrowser.addTrustedTab(browser.currentURI?.spec || a.url);
      hideApps();
    });
    close.addEventListener("click", hideApps);
    f = { frame, browser };
    live.set(a.id, f);
    return f;
  }

  function hideApps() {
    shown = null;
    for (const { frame } of live.values()) {
      frame.removeAttribute("open");
    }
    host.removeAttribute("open");
    renderStrip();
  }

  function toggleApp(a) {
    if (shown === a.id) {
      hideApps();
      return;
    }
    hideApps();
    const { frame } = frameFor(a);
    frame.setAttribute("open", "");
    host.setAttribute("open", "");
    shown = a.id;
    renderStrip();
  }

  function appMenu(a, anchor) {
    const { panel, body } = U.panel("aki-sideapp-menu", a.title);
    const only = h("button", "aki-v2-iconbtn wide", { type: "button" }, a.space ? "Show in every space" : "Only in this space");
    only.addEventListener("click", () => {
      a.space = a.space ? null : win.gZenWorkspaces?.activeWorkspace || null;
      apps.save();
      renderStrip();
      panel.hidePopup();
    });
    const rm = h("button", "aki-v2-iconbtn wide", { type: "button" }, "Remove");
    rm.addEventListener("click", () => {
      apps.data.apps = apps.data.apps.filter(x => x !== a);
      live.get(a.id)?.frame.remove();
      live.delete(a.id);
      apps.save();
      hideApps();
      panel.hidePopup();
    });
    body.replaceChildren(only, rm);
    U.open(panel, anchor);
  }

  function addApp(title, url) {
    try {
      url = new URL(url).toString();
    } catch (e) {
      return;
    }
    apps.data.apps.push({ id: String(Date.now()), title, url, space: null });
    apps.save();
    renderStrip();
  }

  function addAppPanel(anchor) {
    const { panel, body } = U.panel("aki-sideapp-add", "Add a side app");
    const grid = h("div", "aki-v2-chips");
    for (const [title, url] of SUGGEST) {
      const c = h("button", "aki-v2-chip", { type: "button" }, title);
      c.addEventListener("click", () => {
        addApp(title, url);
        panel.hidePopup();
      });
      grid.appendChild(c);
    }
    const cur = gBrowser.selectedBrowser.currentURI;
    const pinCur = h("button", "aki-v2-primary", { type: "button" }, `Pin ${U.hostOf(gBrowser.selectedBrowser) || "this site"}`);
    pinCur.disabled = !/^https?$/.test(cur.scheme);
    pinCur.addEventListener("click", () => {
      addApp(gBrowser.selectedTab.label || cur.host, cur.spec);
      panel.hidePopup();
    });
    body.replaceChildren(grid, pinCur);
    U.open(panel, anchor);
  }

  win.addEventListener("ZenWorkspacesUIUpdate", renderStrip);
  apps.onChange(renderStrip);
  renderStrip();

  // ================================================================ events

  bus.on("AkiPage:Shown", async (browser, d) => {
    applyDark(browser);
    const page = hl.data.pages[pageKey(d.url)];
    if (page?.items?.length) {
      win.setTimeout(() => U.ask(browser, "AkiPage:ApplyHighlights", { items: page.items }), 500);
    }
    for (const item of watch.data.items) {
      if (item.url === d.url || pageKey(item.url) === pageKey(d.url)) {
        win.setTimeout(async () => {
          const text = await U.ask(browser, "AkiPage:Text", { selector: item.selector });
          if (typeof text === "string" && text) {
            item.needsVisit = false;
            recordChange(item, text);
          }
        }, 2500);
      }
    }
  });

  bus.expose("openLibrary", openLibrary);
  return { highlight, toggleDarkSite, addWatch, toggleShelf, openLibrary };
}
