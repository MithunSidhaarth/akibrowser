/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at http://mozilla.org/MPL/2.0/. */

// Library page: highlights (F3). Reads the same
// profile stores the window modules write (AkiStore), so edits here show up
// everywhere. Page text is shown with textContent only.

import { highlightsMarkdown } from "chrome://browser/content/aki/aki-v2-logic.mjs";

const { AkiStore } = ChromeUtils.importESModule("resource:///modules/aki/AkiStore.sys.mjs");
const $ = id => document.getElementById(id);
const el = (tag, cls, text) => {
  const e = document.createElement(tag);
  if (cls) {
    e.className = cls;
  }
  if (text !== undefined) {
    e.textContent = text;
  }
  return e;
};
const when = t => new Date(t).toLocaleString(undefined, { day: "numeric", month: "short", hour: "numeric", minute: "2-digit" });

const hl = await AkiStore.open("highlights", { pages: {} });

function openUrl(url) {
  const w = Services.wm.getMostRecentWindow("navigator:browser");
  w?.gBrowser.addTrustedTab(url, { inBackground: false });
  if (w) {
    w.gBrowser.selectedTab = w.gBrowser.tabs.at(-1);
  }
}

function link(url, text) {
  const a = el("a", "", text || url);
  a.href = "#";
  a.addEventListener("click", e => {
    e.preventDefault();
    openUrl(url);
  });
  return a;
}

function renderHighlights() {
  const q = $("q").value.trim().toLowerCase();
  const pages = Object.entries(hl.data.pages)
    .map(([key, p]) => ({ key, ...p }))
    .filter(p => p.items?.length)
    .sort((a, b) => Math.max(...b.items.map(i => i.t)) - Math.max(...a.items.map(i => i.t)));
  const list = $("hl-list");
  list.replaceChildren();
  for (const p of pages) {
    const items = p.items.filter(i => !q || i.anchor.exact.toLowerCase().includes(q) || (i.note || "").toLowerCase().includes(q) || (p.title || "").toLowerCase().includes(q));
    if (!items.length) {
      continue;
    }
    const card = el("article", "aki-card");
    const head = el("header");
    const copy = el("button", "", "Copy as Markdown");
    copy.addEventListener("click", async () => {
      await navigator.clipboard.writeText(highlightsMarkdown(p));
      copy.textContent = "Copied";
      setTimeout(() => (copy.textContent = "Copy as Markdown"), 1500);
    });
    head.append(link(p.url, p.title || p.url), copy);
    card.appendChild(head);
    for (const i of items) {
      const bq = el("blockquote", "", i.anchor.exact);
      bq.style.borderLeftColor = i.color || "#ee7fc0";
      card.appendChild(bq);
      if (i.note) {
        card.appendChild(el("p", "note", i.note));
      }
      const del = el("button", "", "Delete");
      del.style.marginTop = "6px";
      del.addEventListener("click", () => {
        hl.data.pages[p.key].items = hl.data.pages[p.key].items.filter(x => x.id !== i.id);
        hl.save();
        renderHighlights();
      });
      card.appendChild(del);
    }
    list.appendChild(card);
  }
  if (!list.children.length) {
    list.appendChild(el("p", "aki-empty", q ? "No highlights match." : "No highlights yet. Select text on any page and press Alt+Shift+H."));
  }
}

$("q").addEventListener("input", renderHighlights);
hl.onChange(renderHighlights);
renderHighlights();
