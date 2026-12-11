import { test } from "node:test";
import assert from "node:assert/strict";
import * as L from "../../../src/aki/v2/aki-v2-logic.mjs";

test("boost clamps and steps", () => {
  assert.equal(L.clampBoost(999), 400);
  assert.equal(L.clampBoost(-5), 0);
  assert.equal(L.clampBoost("abc"), 100);
  assert.equal(L.stepBoost(100, 1), 110);
  assert.equal(L.stepBoost(395, 1), 400);
  assert.equal(L.stepBoost(3, -1), 0);
});

test("boost graph hardens limiter above 100%", () => {
  const a = L.boostGraph(100);
  const b = L.boostGraph(300, "voice");
  assert.equal(a.gain, 1);
  assert.equal(a.limiter.ratio, 1);
  assert.ok(b.limiter.ratio > 12 && b.limiter.threshold < -6);
  assert.equal(b.eq.highpass, 120);
  assert.equal(L.boostGraph(150, "bass").eq.lowShelf, 8);
});

test("skip silence waits, then speeds up, then drops back", () => {
  let s = { baseRate: 1.25 };
  s = L.silenceStep(s, 0.001, 0);
  assert.equal(s.rate, 1.25);
  s = L.silenceStep(s, 0.001, 500);
  assert.equal(s.rate, 3);
  s = L.silenceStep(s, 0.2, 600);
  assert.equal(s.rate, 1.25);
  assert.equal(s.quietSince, null);
  assert.ok(L.rms([0.5, -0.5]) > 0.49);
});

test("risky downloads", () => {
  assert.ok(L.isRiskyDownload("setup.EXE"));
  assert.ok(L.isRiskyDownload("invoice.pdf.exe"));
  assert.ok(L.isRiskyDownload("run.ps1 "));
  assert.ok(!L.isRiskyDownload("photo.jpg"));
  assert.ok(!L.isRiskyDownload("README"));
});

test("permission expiry and sweep", () => {
  assert.equal(L.expiryMs("hour"), 3600000);
  assert.equal(L.expiryMs("never"), -1);
  assert.ok(L.sweepDue(0, 1));
  assert.ok(!L.sweepDue(1000, 1000 + 86400000));
  assert.ok(L.sweepDue(0, 31 * 86400000));
});

test("shelf prune keeps pinned and recent", () => {
  const now = 10 * 86400000;
  const items = [
    { t: now - 1000, kind: "text" },
    { t: now - 2 * 86400000, kind: "text" },
    { t: now - 9 * 86400000, kind: "link", pinned: true },
  ];
  const out = L.pruneShelf(items, now);
  assert.equal(out.length, 2);
  assert.ok(out[1].pinned);
  assert.equal(L.shelfItem({}, 1), null);
  assert.equal(L.shelfItem({ url: "https://a.com", title: "A" }, 1).kind, "link");
  assert.equal(L.shelfItem({ url: "javascript:alert(1)", text: "hi" }, 1).kind, "text");
});

test("snapshots", () => {
  const s = L.makeSnapshot("w1", "Work", [{ url: "https://a.com", title: "A" }, { url: "about:blank" }, { url: "javascript:x" }], 5);
  assert.equal(s.tabs.length, 1);
  const list = [];
  for (let i = 0; i < 30; i++) {
    list.push({ space: "w1", t: i, auto: i % 2 === 0 });
  }
  const kept = L.pruneSnapshots(list, 20);
  assert.equal(kept.length, 20);
  assert.equal(kept.filter(x => !x.auto).length, 15);
  const evening = new Date(2026, 11, 11, 20).getTime();
  assert.ok(L.eveningDue(0, evening));
  assert.ok(!L.eveningDue(evening - 1000, evening));
  assert.ok(!L.eveningDue(0, new Date(2026, 11, 11, 9).getTime()));
});

test("highlight anchors survive repeated text", () => {
  const text = "the cat sat. the cat ran. the dog sat.";
  const a = L.makeAnchor(text, 13, 20); // second "the cat"
  assert.equal(a.exact, "the cat");
  assert.deepEqual(L.findAnchor(text, a), { start: 13, end: 20 });
  assert.equal(L.findAnchor(text, { exact: "zebra", prefix: "", suffix: "" }), null);
  const md = L.highlightsMarkdown({ url: "https://x.com", title: "X", items: [{ anchor: a, note: "nice" }] });
  assert.match(md, /> the cat/);
  assert.equal(L.pageKey("https://x.com/a?utm_source=t&id=2#top"), "https://x.com/a?id=2");
});

test("dark and tint", () => {
  assert.ok(L.needsDark("rgb(255, 255, 255)", false));
  assert.ok(!L.needsDark("rgb(20, 20, 20)", false));
  assert.ok(!L.needsDark("rgb(255, 255, 255)", true));
  assert.ok(L.needsDark("rgba(0, 0, 0, 0)", false));
  assert.equal(L.darkFilter(10), "invert(0.40) hue-rotate(180deg)");
  assert.deepEqual(L.averageColor([255, 0, 0, 255, 255, 255, 255, 255, 0, 0, 0, 0]), [255, 0, 0]);
  assert.deepEqual(L.siteTint(null), [238, 127, 192]);
  assert.equal(L.siteTint([255, 0, 0]).length, 3);
  assert.equal(L.normaliseLook("x"), "orbit");
  assert.ok(L.relockDue(0, 0, 1));
  assert.ok(!L.relockDue(1000, 1000, 2000));
});

test("page watch prices", () => {
  assert.equal(L.parsePrice("₹1,299.00"), 1299);
  assert.equal(L.parsePrice("Now 1.299,50 €"), 1299.5);
  assert.equal(L.parsePrice("$5"), 5);
  assert.equal(L.parsePrice("In stock"), null);
  assert.equal(L.describeChange("$20", "$15").kind, "drop");
  assert.equal(L.describeChange("$20", "$25").kind, "rise");
  assert.equal(L.describeChange("a", "b").kind, "change");
  assert.equal(L.describeChange("a", "a"), null);
});

test("rewind prune and duplicates", () => {
  const now = 10 * 86400000;
  const { keep, drop } = L.pruneRewind([{ t: now - 1 }, { t: now - 8 * 86400000 }], now);
  assert.equal(keep.length, 1);
  assert.equal(drop.length, 1);
  assert.ok(L.rewindDuplicate([{ tab: "a", url: "u", t: now - 1000 }], "a", "u", now));
  assert.ok(!L.rewindDuplicate([{ tab: "a", url: "u", t: now - 70000 }], "a", "u", now));
});

test("link unwrapping", () => {
  assert.equal(L.unwrapLink("https://www.google.com/url?q=https://example.com/a&sa=D"), "https://example.com/a");
  assert.equal(L.unwrapLink("https://l.facebook.com/l.php?u=https%3A%2F%2Fnews.site%2Fx"), "https://news.site/x");
  assert.equal(L.unwrapLink("https://www.google.com/amp/s/example.com/story"), "https://example.com/story");
  assert.equal(L.unwrapLink("https://www.google.com/url?q=javascript:alert(1)"), null);
  assert.equal(L.unwrapLink("https://example.com/url?q=https://x.com"), null);
  assert.equal(L.unwrapLink("not a url"), null);
});
