/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at http://mozilla.org/MPL/2.0/. */

/**
 * Spaces, upgraded:
 *
 *  S3 Locked spaces — right-click a space → "Lock this space". Switching to
 *     it blurs its tabs and page behind a lock card until Windows Hello / PIN
 *     (OSKeyStore reauth) says it is you. It locks again after
 *     aki.spaces.lock-idle-minutes without input, or when the computer sleeps.
 *  S4 Ghost space — "New Ghost space" makes a space backed by its own
 *     container. When its last tab closes, at quit and at the next start,
 *     Aki deletes that container's cookies, storage and cache and removes
 *     the pages it visited from history.
 *  F8 Space snapshots — Alt+Shift+Y saves the tabs (order, pinned, scroll)
 *     of the current space; the same panel lists snapshots to restore. One
 *     automatic snapshot of every space each evening after 7 pm.
 *  R3 Universal undo — Alt+Shift+Z undoes the last browser action: closed
 *     tab, tab moved, space deleted. Separately, text you typed into a long
 *     field is kept encrypted for an hour; if the page comes back (crash,
 *     wrong click, reload) a bar offers to put it back.
 */

import { makeSnapshot, pruneSnapshots, eveningDue, relockDue } from "chrome://browser/content/aki/aki-v2-logic.mjs";

const { AkiStore } = ChromeUtils.importESModule("resource:///modules/aki/AkiStore.sys.mjs");
const lazy = {};
ChromeUtils.defineESModuleGetters(lazy, {
  ContextualIdentityService: "resource://gre/modules/ContextualIdentityService.sys.mjs",
  PlacesUtils: "resource://gre/modules/PlacesUtils.sys.mjs",
  SessionStore: "resource:///modules/sessionstore/SessionStore.sys.mjs",
});

const TEXT_TTL = 60 * 60 * 1000;
const ICONS = "chrome://browser/skin/zen-icons/selectable/";

export async function initSpaces(U, bus, { firstWindow }) {
  const { win, doc, h, xul } = U;
  const gBrowser = win.gBrowser;
  const ws = () => win.gZenWorkspaces;
  const store = await AkiStore.open("spaces", { locked: [], ghost: null, ghostUrls: [], snapshots: [], lastAuto: 0 });
  const texts = await AkiStore.open("undo-text", { items: [] });
  const D = store.data;

  const spaceTabs = uuid => gBrowser.tabs.filter(t => t.getAttribute("zen-workspace-id") === uuid && !t.hasAttribute("zen-essential") && !t.hasAttribute("zen-empty-tab"));
  const activeId = () => ws()?.activeWorkspace;
  const spaceById = id => ws()?.getWorkspaces().find(s => s.uuid === id);
  const contextSpaceId = () => doc.getElementById("zenWorkspaceMoreActions")?.triggerNode?.closest?.("zen-workspace")?.id || activeId();

  // ===================================================== S3 locked spaces

  const unlocked = new Map(); // uuid -> unlockedAt
  let lastActive = Date.now();
  for (const ev of ["keydown", "mousedown", "wheel"]) {
    win.addEventListener(ev, () => (lastActive = Date.now()), { capture: true, passive: true });
  }

  function lockCard() {
    let card = doc.getElementById("aki-lock-card");
    if (card) {
      return card;
    }
    card = h("div", "aki-lock-card", { id: "aki-lock-card", role: "dialog", "aria-label": "Space locked" });
    const box = h("div", "aki-lock-box");
    box.append(h("div", "aki-lock-icon"), h("b", "", {}, "This space is locked"), h("span", "", {}, "Unlock with Windows Hello, your PIN or your password."));
    const btn = h("button", "aki-v2-primary", { type: "button" }, "Unlock");
    btn.addEventListener("click", () => unlock(activeId()));
    box.appendChild(btn);
    card.appendChild(box);
    (doc.getElementById("tabbrowser-tabbox") || doc.documentElement).appendChild(card);
    return card;
  }

  function enforceLock() {
    const id = activeId();
    const locked = !!id && D.locked.includes(id) && !unlocked.has(id);
    doc.documentElement.toggleAttribute("aki-space-locked", locked);
    if (locked) {
      lockCard();
    }
  }

  async function unlock(id) {
    const ok = await AkiStore.verifyUser("unlock a locked space in Aki");
    if (ok) {
      unlocked.set(id, Date.now());
      lastActive = Date.now();
      enforceLock();
    } else {
      U.toast("Couldn't confirm it's you. The space stays locked.");
    }
  }

  async function toggleLock(id = contextSpaceId()) {
    if (!id) {
      return;
    }
    if (D.locked.includes(id)) {
      // Removing a lock needs the same proof as opening one.
      if (!(await AkiStore.verifyUser("remove the lock from a space in Aki"))) {
        return;
      }
      D.locked = D.locked.filter(x => x !== id);
      U.toast(`${spaceById(id)?.name || "Space"} is no longer locked`);
    } else {
      D.locked.push(id);
      unlocked.set(id, Date.now());
      U.toast(`${spaceById(id)?.name || "Space"} is locked. It locks again when you step away.`);
    }
    store.save();
    enforceLock();
  }

  const relockAll = () => {
    unlocked.clear();
    enforceLock();
  };
  win.setInterval(() => {
    const idle = U.pref("aki.spaces.lock-idle-minutes", 5);
    for (const [id, at] of unlocked) {
      if (relockDue(at, lastActive, Date.now(), idle)) {
        unlocked.delete(id);
      }
    }
    enforceLock();
  }, 30000);
  const sleepObs = () => relockAll();
  Services.obs.addObserver(sleepObs, "sleep_notification");
  Services.obs.addObserver(sleepObs, "lockscreen-notification");
  win.addEventListener(
    "unload",
    () => {
      Services.obs.removeObserver(sleepObs, "sleep_notification");
      Services.obs.removeObserver(sleepObs, "lockscreen-notification");
    },
    { once: true }
  );
  win.addEventListener("ZenWorkspacesUIUpdate", enforceLock);
  U.key("lock", "L", "alt,shift", () => toggleLock(activeId()));

  // ======================================================= S4 ghost space

  async function forgetGhost() {
    const g = D.ghost;
    if (!g) {
      return;
    }
    try {
      await new Promise(resolve =>
        Services.clearData.deleteDataFromOriginAttributesPattern({ userContextId: g.ucid }, resolve)
      );
    } catch (e) {
      console.error("Aki ghost: clear data", e);
    }
    const urls = D.ghostUrls.splice(0);
    if (urls.length) {
      try {
        await lazy.PlacesUtils.history.remove(urls.slice(0, 2000));
      } catch (e) {}
    }
    store.save();
  }

  async function newGhost() {
    if (D.ghost && spaceById(D.ghost.uuid)) {
      ws().changeWorkspace(spaceById(D.ghost.uuid));
      return;
    }
    const ident = lazy.ContextualIdentityService.create("Ghost", "fingerprint", "purple");
    const space = await ws().createAndSaveWorkspace("Ghost", ICONS + "skull.svg", false, ident.userContextId);
    D.ghost = { uuid: space?.uuid, ucid: ident.userContextId };
    store.save();
    U.toast("Ghost space: everything here is forgotten when you close its last tab.");
  }

  const isGhostTab = tab => D.ghost && tab.getAttribute("zen-workspace-id") === D.ghost.uuid;

  gBrowser.tabContainer.addEventListener("TabClose", e => {
    const tab = e.target;
    if (isGhostTab(tab)) {
      win.setTimeout(() => {
        if (!spaceTabs(D.ghost.uuid).length) {
          forgetGhost().then(() => U.toast("Ghost space forgotten"));
        }
      }, 300);
    }
  });

  if (firstWindow && D.ghost) {
    // Start clean: close leftover ghost tabs restored from the last session.
    win.setTimeout(() => {
      const left = spaceTabs(D.ghost.uuid);
      if (left.length) {
        gBrowser.removeTabs(left, { skipSessionStore: true });
      }
      forgetGhost();
    }, 3000);
    const quit = () => forgetGhost();
    Services.obs.addObserver(quit, "quit-application-granted");
    win.addEventListener("unload", () => Services.obs.removeObserver(quit, "quit-application-granted"), { once: true });
  }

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
        if (D.ghost?.uuid === s.uuid || D.locked.includes(s.uuid)) {
          continue;
        }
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
    if (isGhostTab(e.target)) {
      return;
    }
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
    if (browser.browsingContext?.usePrivateBrowsing || isGhostTab(gBrowser.getTabForBrowser(browser))) {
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
    if (D.ghost && isGhostTab(gBrowser.getTabForBrowser(browser)) && /^https?:/.test(d.url)) {
      D.ghostUrls.push(d.url);
      store.save();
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
    const lock = xul("menuitem", { id: "aki-space-lock", label: "Lock this space", class: "aki-v2-menuitem" });
    lock.addEventListener("command", () => toggleLock());
    const ghost = xul("menuitem", { id: "aki-space-ghost", label: "New Ghost space", class: "aki-v2-menuitem" });
    ghost.addEventListener("command", newGhost);
    const snap = xul("menuitem", { id: "aki-space-snapshots", label: "Snapshots…", class: "aki-v2-menuitem" });
    snap.addEventListener("command", openSnapshots);
    menu.append(sep, lock, ghost, snap);
    menu.addEventListener("popupshowing", e => {
      if (e.target === menu) {
        lock.label = D.locked.includes(contextSpaceId()) ? "Remove lock" : "Lock this space";
      }
    });
  }

  enforceLock();
  bus.expose("isGhostOrLocked", browser => {
    const tab = gBrowser.getTabForBrowser(browser);
    const id = tab?.getAttribute("zen-workspace-id");
    return !!id && (D.ghost?.uuid === id || D.locked.includes(id));
  });
  return { toggleLock, newGhost, openSnapshots, undo };
}
