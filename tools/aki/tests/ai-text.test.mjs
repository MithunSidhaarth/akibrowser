/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at http://mozilla.org/MPL/2.0/. */

import { test } from "node:test";
import assert from "node:assert/strict";
import {
  tokenize, stem, splitSentences, readingTime, clip, askPassages, summarize,
  timeWindow, recallSearch, snippet, clusterTabs, normalUrl, extractSpecs,
  compareRows, compareVerdict, PROVIDERS, providerFor, isProviderUrl,
  rewritePrompt, pagePrompt,
} from "../../../src/aki/ai/aki-ai-text.mjs";

test("tokenize drops stop words, stems, keeps unicode and numbers", () => {
  assert.deepEqual(tokenize("The running tabs are sleeping"), ["run", "tab", "sleep"]);
  assert.deepEqual(tokenize("Café 2026 über"), ["café", "2026", "über"]);
  assert.equal(stem("flies"), "fly");
  assert.deepEqual(tokenize(""), []);
  assert.deepEqual(tokenize(null), []);
});

test("splitSentences keeps abbreviations and decimals", () => {
  const s = splitSentences("Prices rose 2.5% this year. E.g. milk costs more. Dr. Lee agrees! Is it over?");
  assert.deepEqual(s, ["Prices rose 2.5% this year.", "E.g. milk costs more.", "Dr. Lee agrees!", "Is it over?"]);
  assert.deepEqual(splitSentences("no full stop"), ["no full stop"]);
  assert.deepEqual(splitSentences(""), []);
});

test("readingTime and clip", () => {
  assert.equal(readingTime("word ".repeat(460)), 2);
  assert.equal(readingTime(""), 1);
  assert.equal(clip("short"), "short");
  const c = clip("alpha beta gamma delta epsilon", 14);
  assert.ok(c.endsWith("…") && c.length <= 15, c);
});

const PAGE = [
  "Aki is a browser built on Gecko for people who keep many tabs open.",
  "The battery lasts about 18 hours on a single charge in our tests.",
  "Sleeping Spaces put the tabs of a space to sleep when you leave it, so memory is freed.",
  "Pricing starts at $1,299 for the base model with 16GB RAM and 512GB SSD storage.",
];

test("askPassages finds the answering block and quotes its sentence", () => {
  const r = askPassages(PAGE, "how long does the battery last?");
  assert.equal(r[0].index, 1);
  assert.match(r[0].quote, /18 hours/);
  assert.equal(askPassages(PAGE, "the of and").length, 0);
  assert.equal(askPassages([], "battery").length, 0);
  assert.equal(askPassages(PAGE, "memory sleep", 1)[0].index, 2);
});

test("summarize returns sentences in page order without duplicates", () => {
  const paras = [
    "Aki sleeps tabs you are not using so the browser stays light and fast.",
    "Aki sleeps tabs you are not using so the browser stays light and quick.",
    "Spaces keep work and home apart, and each space remembers its own tabs.",
    "The weather was nice today and nothing else happened here at all.",
    "Sleeping tabs come back instantly when you click them, nothing is lost.",
  ];
  const s = summarize(paras, 3);
  assert.equal(s.length, 3);
  const idx = s.map(x => x.index);
  assert.deepEqual(idx, [...idx].sort((a, b) => a - b));
  assert.ok(!(idx.includes(0) && idx.includes(1)), "near-duplicates skipped");
  assert.deepEqual(summarize([], 3), []);
});

test("timeWindow understands yesterday / today / N days ago", () => {
  const now = new Date(2026, 11, 7, 15, 0).getTime();
  const y = timeWindow("that recipe yesterday", now);
  assert.equal(y.rest, "that recipe");
  assert.equal(y.to - y.from, 86400000);
  assert.ok(y.to <= now);
  const d = timeWindow("3 days ago flights", now);
  assert.equal(d.rest, "flights");
  const none = timeWindow("flights", now);
  assert.equal(none.from, 0);
});

test("recallSearch ranks by words, title weight and time words", () => {
  const now = new Date(2026, 11, 7, 15, 0).getTime();
  const docs = [
    { url: "https://a.com/x", title: "Lemon cake recipe", text: "Bake a lemon cake with sugar and flour.", t: now - 86400000 },
    { url: "https://b.com/y", title: "Flights to Tokyo", text: "Cheap flights to Tokyo in spring.", t: now - 3 * 86400000 },
    { url: "https://c.com/z", title: "News", text: "A cake shop opened downtown.", t: now - 1000 },
  ];
  const r = recallSearch(docs, "cake recipe", now);
  assert.equal(r[0].doc.url, "https://a.com/x");
  const y = recallSearch(docs, "cake yesterday", now);
  assert.equal(y.length, 1);
  assert.equal(y[0].doc.url, "https://a.com/x");
  const onlyTime = recallSearch(docs, "today", now);
  assert.equal(onlyTime[0].doc.url, "https://c.com/z");
  assert.equal(recallSearch([], "x", now).length, 0);
});

test("snippet centres on the first query word", () => {
  const t = "x ".repeat(200) + "the tokyo flight leaves at nine " + "y ".repeat(200);
  assert.match(snippet(t, "tokyo"), /tokyo flight/);
});

test("clusterTabs groups by site and shared title words, flags duplicates", () => {
  const tabs = [
    { id: 1, url: "https://github.com/a/b/pull/1", title: "Fix tabs · PR #1" },
    { id: 2, url: "https://github.com/a/b/issues/2", title: "Crash on start" },
    { id: 3, url: "https://kayak.com/flights/tokyo", title: "Flights Tokyo December" },
    { id: 4, url: "https://skyscanner.com/x", title: "Cheap Flights Tokyo" },
    { id: 5, url: "https://news.site/x", title: "Something else" },
    { id: 6, url: "https://github.com/a/b/pull/1#discussion", title: "Fix tabs · PR #1" },
  ];
  const { groups, duplicates } = clusterTabs(tabs);
  assert.deepEqual(duplicates, [6]);
  const gh = groups.find(g => g.ids.includes(1));
  assert.deepEqual(gh.ids.sort(), [1, 2]);
  assert.equal(gh.name.startsWith("GitHub"), true);
  const fl = groups.find(g => g.ids.includes(3));
  assert.deepEqual(fl.ids.sort(), [3, 4]);
  assert.match(fl.name, /Flight|Tokyo/);
  assert.ok(!groups.some(g => g.ids.includes(5)));
  assert.deepEqual(clusterTabs([]), { groups: [], duplicates: [] });
});

test("normalUrl strips hash and trailing slash", () => {
  assert.equal(normalUrl("https://a.com/x/#y"), "https://a.com/x");
  assert.equal(normalUrl("https://a.com/"), "https://a.com/");
  assert.equal(normalUrl("not a url"), "not a url");
});

test("extractSpecs + compareRows + verdict", () => {
  const a = extractSpecs("Laptop A. $1,299. Weight 1.24 kg. Battery life up to 18 hours. 16GB RAM, 512GB SSD. 4.5 out of 5");
  const b = extractSpecs("Laptop B costs $999 and weighs 1.6kg. The battery gives 12 hours. 8GB RAM. 256GB SSD. 4.7 stars");
  assert.equal(a.price.n, 1299);
  assert.equal(b.weight.n, 1600);
  assert.equal(a.battery.n, 18);
  assert.equal(a.storage.n, 512);
  const items = [{ title: "Laptop A", specs: a }, { title: "Laptop B", specs: b }];
  const rows = compareRows(items);
  const row = k => rows.find(r => r.key === k);
  assert.equal(row("price").best, 1);
  assert.equal(row("weight").best, 0);
  assert.equal(row("battery").best, 0);
  assert.equal(row("rating").best, 1);
  assert.match(compareVerdict(items, rows), /^Laptop A leads on/);
  assert.deepEqual(compareRows([{ title: "x", specs: {} }, { title: "y", specs: {} }]), []);
  assert.equal(compareVerdict([], []), "");
});

test("providers and prompts", () => {
  assert.equal(providerFor("claude").name, "Claude");
  assert.equal(providerFor("nope").name, "ChatGPT");
  assert.match(PROVIDERS.chatgpt.qUrl("a b"), /\?q=a%20b$/);
  assert.equal(PROVIDERS.gemini.qUrl, null);
  assert.ok(isProviderUrl("https://claude.ai/chat/1"));
  assert.ok(!isProviderUrl("https://example.com"));
  assert.match(rewritePrompt("shorter", " hi "), /shorter[\s\S]*"""\nhi\n"""/);
  assert.match(rewritePrompt("bogus", "x"), /grammar/);
  const p = pagePrompt("ask", { title: "T", url: "u", text: "z ".repeat(5000), question: "why?" }, 100);
  assert.ok(p.startsWith("Answer this question using the page below: why?"));
  assert.ok(p.length < 300);
});
