/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at http://mozilla.org/MPL/2.0/. */

/**
 * R1 Rewind — a DVR for browsing. Each time a page settles, and when you
 * leave a tab, Aki keeps a small picture of it (about 320 px wide JPEG) plus
 * the URL and scroll spot, in <profile>/aki-rewind/. Alt+Shift+Left opens a
 * strip along the bottom of the page with this tab's history as pictures;
 * "All tabs" shows everything. Click a frame to go back to that exact page
 * and spot. Kept 7 days (3000 frames at most). Never for private windows,
 * Ghost or locked spaces. Clearing history deletes it all.
 */

import { pruneRewind, rewindDuplicate } from "chrome://browser/content/aki/aki-v2-logic.mjs";

const { AkiStore } = ChromeUtils.importESModule("resource:///modules/aki/AkiStore.sys.mjs");
const lazy = {};
ChromeUtils.defineESModuleGetters(lazy, {
  SessionStore: "resource:///modules/sessionstore/SessionStore.sys.mjs",
});
const SETTLE_MS = 1500;
const THUMB_W = 320;

export async function initRewind(U, bus, { firstWindow }) {
  const { win, doc, h } = U;
  const gBrowser = win.gBrowser;
  const store = await AkiStore.open("rewind", { items: [] });
  const dir = PathUtils.join(PathUtils.profileDir, "aki-rewind");
  await IOUtils.makeDirectory(dir, { ignoreExisting: true }).catch(() => {});
  const pending = new WeakMap();

  const enabled = () => U.pref("aki.rewind.enabled", true);

  function tabKey(tab) {
    let k = "";
    try {
      k = lazy.SessionStore.getCustomTabValue(tab, "aki-rid");
    } catch (e) {}
    if (!k) {
      k = Math.random().toString(36).slice(2, 10);
      try {
        lazy.SessionStore.setCustomTabValue(tab, "aki-rid", k);
      } catch (e) {}
    }
    return k;
  }

  function skip(browser) {
    if (!enabled() || browser.browsingContext?.usePrivateBrowsing || !/^https?:/.test(browser.currentURI.spec)) {
      return true;
    }
    return !!bus.call("isGhostOrLocked", browser);
  }

  async function grab(tab) {
    const b = tab?.linkedBrowser;
    if (!b || skip(b)) {
      return;
    }
    const key = tabKey(tab);
    const url = b.currentURI.spec;
    const now = Date.now();
    const scroll = await Promise.race([U.ask(b, "AkiPage:Scroll", {}), new Promise(r => win.setTimeout(() => r(null), 300))]);
    const same = store.data.items.find(it => it.tab === key && it.url === url && now - it.t < 60000);
    if (same) {
      same.y = scroll?.y ?? same.y;
      store.save();
      return;
    }
    if (rewindDuplicate(store.data.items, key, url, now)) {
      return;
    }
    try {
      const wg = b.browsingContext?.currentWindowGlobal;
      const scale = THUMB_W / Math.max(1, b.clientWidth);
      const bm = await wg.drawSnapshot(null, scale, "rgb(255,255,255)");
      const c = h("canvas");
      c.width = bm.width;
      c.height = bm.height;
      c.getContext("2d").drawImage(bm, 0, 0);
      bm.close();
      const blob = await new Promise(r => c.toBlob(r, "image/jpeg", 0.72));
      const id = now.toString(36) + Math.random().toString(36).slice(2, 6);
      await IOUtils.write(PathUtils.join(dir, id + ".jpg"), new Uint8Array(await blob.arrayBuffer()));
      store.data.items.push({ id, tab: key, url, title: tab.label, t: now, y: scroll?.y || 0 });
      const { keep, drop } = pruneRewind(store.data.items, now);
      store.data.items = keep;
      for (const d of drop) {
        IOUtils.remove(PathUtils.join(dir, d.id + ".jpg"), { ignoreAbsent: true }).catch(() => {});
      }
      store.save();
    } catch (e) {
      // Pages that cannot be drawn (e.g. still loading) are simply skipped.
    }
  }

  bus.on("AkiPage:Shown", browser => {
    const tab = gBrowser.getTabForBrowser(browser);
    win.clearTimeout(pending.get(browser));
    pending.set(
      browser,
      win.setTimeout(() => {
        if (gBrowser.selectedBrowser === browser) {
          grab(tab);
        }
      }, SETTLE_MS)
    );
    const y = restoreY.get(browser);
    if (y) {
      restoreY.delete(browser);
      win.setTimeout(() => U.ask(browser, "AkiPage:Scroll", { y }), 500);
    }
  });
  let lastTab = gBrowser.selectedTab;
  gBrowser.tabContainer.addEventListener("TabSelect", () => {
    const prev = lastTab;
    lastTab = gBrowser.selectedTab;
    if (prev && !prev.closing && prev.linkedBrowser) {
      grab(prev);
    }
  });

  // -------------------------------------------------------------- strip

  const restoreY = new WeakMap();
  const strip = h("div", "aki-rewind", { id: "aki-rewind", role: "dialog", "aria-label": "Rewind" });
  (doc.getElementById("tabbrowser-tabbox") || doc.documentElement).appendChild(strip);
  let all = false;

  function render() {
    const key = tabKey(gBrowser.selectedTab);
    const items = store.data.items.filter(it => all || it.tab === key).sort((a, b) => a.t - b.t).slice(-120);
    const head = h("div", "aki-rewind-head");
    head.append(h("b", "", {}, "Rewind"), h("span", "", {}, all ? "Every tab, last 7 days" : "This tab, last 7 days"));
    const toggle = h("button", "aki-v2-iconbtn", { type: "button", "aria-pressed": String(all) }, "All tabs");
    toggle.addEventListener("click", () => {
      all = !all;
      render();
    });
    const close = h("button", "aki-v2-close", { type: "button", "aria-label": "Close" });
    close.addEventListener("click", hide);
    head.append(toggle, close);
    const row = h("div", "aki-rewind-row", { role: "list" });
    for (const it of items) {
      const f = h("button", "aki-rewind-frame", { type: "button", role: "listitem", title: `${it.title}\n${it.url}` });
      f.append(
        h("img", "", { src: PathUtils.toFileURI(PathUtils.join(dir, it.id + ".jpg")), alt: "", loading: "lazy" }),
        h("span", "", {}, new Date(it.t).toLocaleString(undefined, { weekday: "short", hour: "numeric", minute: "2-digit" }))
      );
      f.addEventListener("click", () => {
        const b = gBrowser.selectedBrowser;
        if (it.y) {
          restoreY.set(b, it.y);
        }
        b.fixupAndLoadURIString(it.url, { triggeringPrincipal: Services.scriptSecurityManager.getSystemPrincipal() });
        hide();
      });
      row.appendChild(f);
    }
    if (!items.length) {
      row.appendChild(h("p", "aki-v2-empty", {}, "Nothing yet. Aki starts keeping pictures as you browse."));
    }
    strip.replaceChildren(head, row);
    win.requestAnimationFrame(() => (row.scrollLeft = row.scrollWidth));
  }

  function hide() {
    strip.removeAttribute("open");
  }
  function toggle() {
    if (strip.hasAttribute("open")) {
      hide();
    } else {
      render();
      strip.setAttribute("open", "");
    }
  }
  strip.addEventListener("keydown", e => e.key === "Escape" && hide());
  U.key("rewind", "VK_LEFT", "alt,shift", toggle);

  if (firstWindow) {
    // Drop frames whose files are gone (or history cleared) on start.
    const { keep, drop } = pruneRewind(store.data.items, Date.now());
    store.data.items = keep;
    for (const d of drop) {
      IOUtils.remove(PathUtils.join(dir, d.id + ".jpg"), { ignoreAbsent: true }).catch(() => {});
    }
    store.save();
  }
  return { toggle };
}
