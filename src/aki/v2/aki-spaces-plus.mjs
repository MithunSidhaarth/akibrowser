/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at http://mozilla.org/MPL/2.0/. */

/**
 * Spaces, upgraded:
 *
 *  F8 Space snapshots — Alt+Shift+Y saves the tabs (order, pinned, scroll)
 *     of the current space; the same panel lists snapshots to restore. One
 *     automatic snapshot of every space each evening after 7 pm.
 *  R3 Universal undo — Alt+Shift+Z undoes the last browser action: closed
 *     tab, tab moved, space deleted. Separately, text you typed into a long
 *     field is kept encrypted for an hour; if the page comes back (crash,
 *     wrong click, reload) a bar offers to put it back.
 */

import { makeSnapshot, pruneSnapshots, eveningDue } from "chrome://browser/content/aki/aki-v2-logic.mjs";

const { AkiStore } = ChromeUtils.importESModule("resource:///modules/aki/AkiStore.sys.mjs");
const lazy = {};
ChromeUtils.defineESModuleGetters(lazy, {
  SessionStore: "resource:///modules/sessionstore/SessionStore.sys.mjs",
});

const TEXT_TTL = 60 * 60 * 1000;

export async function initSpaces(U, bus, { firstWindow }) {
  const { win, doc, h, xul } = U;
  const gBrowser = win.gBrowser;
  const ws = () => win.gZenWorkspaces;
  const store = await AkiStore.open("spaces", { snapshots: [], lastAuto: 0 });
  const texts = await AkiStore.open("undo-text", { items: [] });
  const D = store.data;

  const spaceTabs = uuid => gBrowser.tabs.filter(t => t.getAttribute("zen-workspace-id") === uuid && !t.hasAttribute("zen-essential") && !t.hasAttribute("zen-empty-tab"));
  const activeId = () => ws()?.activeWorkspace;
  const spaceById = id => ws()?.getWorkspaces().find(s => s.uuid === id);

  // ======================================================== F8 snapshots

  async function captureSpace(uuid, auto = false) {
    const space = spaceById(uuid);
    const tabs = await Promise.all(
      spaceTabs(uuid).map(async t => {
        const b = t.linkedBrowser;
        const scroll = await Promise.race([U.ask(b, "AkiPage:Scroll", {}), new Promise(r => win.setTimeout(() => r(null), 400))]);
        return { url: b.currentURI.spec, title: t.label, pinned: t.pinned, scroll: scroll?.y || null };
      })
    );
    const snap = makeSnapshot(uuid, space?.name || "Space", tabs, Date.now(), auto);
    if (!snap.tabs.length) {
      return null;
    }
    D.snapshots = pruneSnapshots([snap, ...D.snapshots], 20);
    store.save();
    return snap;
  }

  const pendingScroll = new WeakMap();

  async function restore(snap, replace) {
    const space = spaceById(snap.space);
    if (space && activeId() !== space.uuid) {
      await ws().changeWorkspace(space);
    }
    const old = replace ? spaceTabs(activeId()) : [];
    let first = null;
    for (const t of snap.tabs) {
      const tab = gBrowser.addTrustedTab(t.url, { inBackground: true, skipAnimation: true });
      if (t.pinned) {
        gBrowser.pinTab(tab);
      }
      if (t.scroll) {
        pendingScroll.set(tab.linkedBrowser, t.scroll);
      }
      first ??= tab;
    }
    if (first) {
      gBrowser.selectedTab = first;
    }
    if (old.length) {
      gBrowser.removeTabs(old);
    }
  }

  function openSnapshots() {
    const { panel, body } = U.panel("aki-snapshots-panel", "Space snapshots");
    const render = () => {
      const save = h("button", "aki-v2-primary", { type: "button" }, `Save ${spaceById(activeId())?.name || "this space"} now`);
      save.addEventListener("click", async () => {
        const s = await captureSpace(activeId());
        U.toast(s ? `Saved ${s.tabs.length} tabs` : "Nothing to save in this space");
        render();
      });
      const rows = D.snapshots.slice(0, 40).map(s => {
        const row = h("div", "aki-v2-row");
        const when = new Date(s.t).toLocaleString(undefined, { weekday: "short", hour: "numeric", minute: "2-digit", day: "numeric", month: "short" });
        row.append(h("span", "aki-v2-grow", {}, `${s.name} · ${s.tabs.length} tabs · ${when}${s.auto ? " · evening" : ""}`));
        const add = h("button", "aki-v2-iconbtn", { type: "button", title: "Open these tabs next to what you have" }, "Add");
        add.addEventListener("click", () => {
          restore(s, false);
          panel.hidePopup();
        });
        const rep = h("button", "aki-v2-iconbtn", { type: "button", title: "Close the space's tabs and bring these back" }, "Roll back");
        rep.addEventListener("click", () => {
          restore(s, true);
          panel.hidePopup();
        });
        const del = h("button", "aki-v2-iconbtn", { type: "button", "aria-label": "Delete snapshot" }, "×");
        del.addEventListener("click", () => {
          D.snapshots = D.snapshots.filter(x => x !== s);
          store.save();
          render();
        });
        row.append(add, rep, del);
        return row;
      });
      if (!rows.length) {
        rows.push(h("p", "aki-v2-empty", {}, "No snapshots yet. Aki also takes one of every space each evening."));
      }
      body.replaceChildren(save, ...rows);
    };
    render();
    U.open(panel);
  }
  U.key("snapshots", "Y", "alt,shift", openSnapshots);

  if (firstWindow) {
    win.setInterval(async () => {
      if (!U.pref("aki.snapshots.evening", true) || !eveningDue(D.lastAuto, Date.now())) {
        return;
      }
      D.lastAuto = Date.now();
      for (const s of ws()?.getWorkspaces() || []) {
        await captureSpace(s.uuid, true);
      }
    }, 10 * 60 * 1000);
  }

  // ====================================================== R3 universal undo

  const stack = [];
  let replaying = false;
  const push = (label, undo) => {
    if (replaying) {
      return;
    }
    stack.push({ label, undo, t: Date.now() });
    if (stack.length > 50) {
      stack.shift();
    }
  };

  gBrowser.tabContainer.addEventListener("TabClose", e => {
    const title = e.target.label;
    push(`Reopen “${title}”`, () => lazy.SessionStore.undoCloseTab(win, 0));
  });
  gBrowser.tabContainer.addEventListener("TabMove", e => {
    const tab = e.target;
    const from = e.detail;
    if (typeof from !== "number") {
      return;
    }
    push("Put the tab back", () => gBrowser.moveTabTo(tab, { tabIndex: from }));
  });

  // Space deletion: wrap Zen's removeWorkspace to remember what was there.
  const zen = ws();
  if (zen && !zen._akiWrapped) {
    const orig = zen.removeWorkspace.bind(zen);
    zen.removeWorkspace = (id, ...rest) => {
      const s = spaceById(id);
      if (s && !replaying) {
        const urls = spaceTabs(id).map(t => ({ url: t.linkedBrowser.currentURI.spec, pinned: t.pinned }));
        const copy = { name: s.name, icon: s.icon, container: s.containerTabId || 0 };
        push(`Bring back space “${s.name}”`, async () => {
          const ns = await zen.createAndSaveWorkspace(copy.name, copy.icon, false, copy.container);
          if (ns) {
            await zen.changeWorkspace(ns);
          }
          for (const u of urls) {
            const tab = gBrowser.addTrustedTab(u.url, { inBackground: true });
            if (u.pinned) {
              gBrowser.pinTab(tab);
            }
          }
        });
      }
      return orig(id, ...rest);
    };
    zen._akiWrapped = true;
  }

  async function undo() {
    const top = stack.pop();
    if (!top) {
      U.toast("Nothing to undo");
      return;
    }
    replaying = true;
    try {
      await top.undo();
      U.toast(top.label.replace(/^(\w)/, c => c.toUpperCase()) + " · done");
    } catch (e) {
      console.error("Aki undo", e);
      U.toast("Couldn't undo that");
    } finally {
      replaying = false;
    }
  }
  U.key("undo", "Z", "alt,shift", undo);

  // Typed text rescue.
  const pruneTexts = () => {
    const now = Date.now();
    texts.data.items = texts.data.items.filter(it => now - it.t < TEXT_TTL);
  };
  pruneTexts();
  texts.save();

  bus.on("AkiPage:Typed", async (browser, d) => {
    if (browser.browsingContext?.usePrivateBrowsing) {
      return;
    }
    const cipher = await AkiStore.encrypt(d.value);
    if (!cipher) {
      return;
    }
    pruneTexts();
    texts.data.items = texts.data.items.filter(it => !(it.url === d.url && it.key === d.key));
    texts.data.items.push({ url: d.url, key: d.key, cipher, t: Date.now(), offered: false });
    texts.save();
  });

  bus.on("AkiPage:Shown", async (browser, d) => {
    const y = pendingScroll.get(browser);
    if (y) {
      pendingScroll.delete(browser);
      win.setTimeout(() => U.ask(browser, "AkiPage:Scroll", { y }), 600);
    }
    pruneTexts();
    const hit = texts.data.items.filter(it => it.url === d.url && !it.offered);
    if (!hit.length) {
      return;
    }
    const box = gBrowser.getNotificationBox(browser);
    if (box.getNotificationWithValue("aki-undo-text")) {
      return;
    }
    const mins = Math.max(1, Math.round((Date.now() - hit[0].t) / 60000));
    for (const it of hit) {
      it.offered = true;
    }
    texts.save();
    await box.appendNotification(
      "aki-undo-text",
      { label: `Aki kept what you typed on this page ${mins} min ago.`, priority: box.PRIORITY_INFO_LOW },
      [
        {
          label: "Put it back",
          callback: () => {
            (async () => {
              for (const it of hit) {
                const text = await AkiStore.decrypt(it.cipher);
                if (text) {
                  await U.ask(browser, "AkiPage:Fill", { key: it.key, value: text });
                }
              }
            })();
          },
        },
      ]
    );
  });

  // ============================================================ menus

  const menu = doc.getElementById("zenWorkspaceMoreActions");
  if (menu) {
    const sep = xul("menuseparator", { id: "aki-spaces-sep" });
    const snap = xul("menuitem", { id: "aki-space-snapshots", label: "Snapshots…", class: "aki-v2-menuitem" });
    snap.addEventListener("command", openSnapshots);
    menu.append(sep, snap);
  }

  return { openSnapshots, undo };
}
