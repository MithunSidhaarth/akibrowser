/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at http://mozilla.org/MPL/2.0/. */

/**
 * Aki AI — the on-device text helpers behind Ask this page, TL;DR, Recall,
 * Tidy tabs and Compare tabs. Pure functions with no browser APIs, so they
 * are unit-tested in tools/aki/tests/ai-text.test.mjs and shared by the
 * window module (chrome://browser/content/aki/aki-ai-text.mjs) and the
 * Recall store (resource:///modules/aki/aki-ai-text.mjs).
 *
 * Nothing here talks to a server. The only path that sends anything off the
 * device is an explicit "Send to <provider>" click, which opens the provider
 * the user picked in Settings in a tab (see PROVIDERS).
 */

// ------------------------------------------------------------------ words

const STOP = new Set(
  ("a an and are as at be been but by can could did do does for from had has have how i if in into is it its " +
    "me my no not of on or our out so than that the their them then there these they this those to too up us " +
    "was we were what when where which while who whom why will with would you your about after again all also " +
    "any because before being both each few more most other over same should some such only own very just " +
    "than through under until down off once here further s t don now ll re ve d m o y")
    .split(/\s+/)
    .filter(Boolean)
);

/** Light English stemmer: enough to match "tabs"/"tab", "running"/"run". */
export function stem(w) {
  if (w.length <= 3 || /\d/.test(w)) {
    return w;
  }
  const rules = [
    [/ies$/, "y"],
    [/(ss)es$/, "$1"],
    [/([^s])s$/, "$1"],
    [/(.{3,})ing$/, "$1"],
    [/(.{3,})edly$/, "$1"],
    [/(.{3,})ed$/, "$1"],
    [/(.{3,})ly$/, "$1"],
  ];
  for (const [re, rep] of rules) {
    if (re.test(w)) {
      w = w.replace(re, rep);
      break;
    }
  }
  // "running" -> "runn" -> "run"
  return w.replace(/([^aeiouls])\1$/, "$1");
}

/** Lower-cased, stemmed, stop-word-free tokens. Unicode letters and digits. */
export function tokenize(text) {
  const out = [];
  const words = String(text || "")
    .toLowerCase()
    .normalize("NFKC")
    .match(/[\p{L}\p{N}][\p{L}\p{N}'’.-]*/gu);
  for (let w of words || []) {
    w = w.replace(/['’.-]+$/g, "").replace(/['’]s$/, "");
    if (!w || STOP.has(w) || (w.length < 2 && !/\d/.test(w))) {
      continue;
    }
    out.push(stem(w));
  }
  return out;
}

/** Split text into sentences. Keeps "e.g.", "Dr.", decimals and URLs intact. */
export function splitSentences(text) {
  const t = String(text || "").replace(/\s+/g, " ").trim();
  if (!t) {
    return [];
  }
  // Break after . ! ? (and closing quotes) only when whitespace follows, so
  // decimals ("2.5") and URLs stay whole; CJK stops break on their own.
  const pieces = t.split(/(?<=[.!?]["'”’)\]]*)\s+|(?<=[。！？])/u);
  const parts = [];
  let buf = "";
  for (const m of pieces) {
    buf = buf ? buf + " " + m : m;
    const lastWord = (buf.trimEnd().match(/(\S+)$/) || [""])[0];
    // Don't break after abbreviations and initials.
    if (/^(e\.g|i\.e|etc|vs|mr|mrs|ms|dr|prof|inc|ltd|no|fig|st|approx|[A-Z])\.$/i.test(lastWord)) {
      continue;
    }
    parts.push(buf.trim());
    buf = "";
  }
  if (buf.trim()) {
    parts.push(buf.trim());
  }
  // Merge pieces that start lower-case (a split we shouldn't have made).
  const merged = [];
  for (const p of parts) {
    if (merged.length && /^[a-z]/.test(p)) {
      merged[merged.length - 1] += " " + p;
    } else {
      merged.push(p);
    }
  }
  return merged.filter(s => s.length > 1);
}

/** Minutes to read `text` at ~230 wpm, at least 1. */
export function readingTime(text) {
  const n = (String(text || "").match(/\S+/g) || []).length;
  return Math.max(1, Math.round(n / 230));
}

/** Cut `text` to about `max` chars on a word boundary, with an ellipsis. */
export function clip(text, max = 160) {
  const t = String(text || "").replace(/\s+/g, " ").trim();
  if (t.length <= max) {
    return t;
  }
  const cut = t.slice(0, max);
  const sp = cut.lastIndexOf(" ");
  return (sp > max * 0.6 ? cut.slice(0, sp) : cut).replace(/[,;:.\s]+$/, "") + "…";
}

// ------------------------------------------------------------------- BM25

function bm25Index(docs) {
  const toks = docs.map(d => (Array.isArray(d) ? d : tokenize(d)));
  const df = new Map();
  let total = 0;
  for (const t of toks) {
    total += t.length;
    for (const w of new Set(t)) {
      df.set(w, (df.get(w) || 0) + 1);
    }
  }
  return { toks, df, n: toks.length, avg: total / Math.max(1, toks.length) || 1 };
}

function bm25Score(index, i, qTerms, k1 = 1.4, b = 0.72) {
  const t = index.toks[i];
  if (!t.length) {
    return 0;
  }
  const tf = new Map();
  for (const w of t) {
    tf.set(w, (tf.get(w) || 0) + 1);
  }
  let s = 0;
  for (const q of qTerms) {
    const f = tf.get(q);
    if (!f) {
      continue;
    }
    const df = index.df.get(q) || 0;
    const idf = Math.log(1 + (index.n - df + 0.5) / (df + 0.5));
    s += (idf * f * (k1 + 1)) / (f + k1 * (1 - b + (b * t.length) / index.avg));
  }
  return s;
}

// --------------------------------------------------------- Ask this page

/**
 * Find the passages of a page that best answer `question`.
 * @param {string[]} paras  page blocks in reading order
 * @returns {{index:number, score:number, quote:string, text:string}[]}
 *   best first; `quote` is the best-matching sentence of that block.
 */
export function askPassages(paras, question, k = 3) {
  const q = [...new Set(tokenize(question))];
  if (!q.length || !paras || !paras.length) {
    return [];
  }
  const index = bm25Index(paras);
  const scored = [];
  for (let i = 0; i < paras.length; i++) {
    const s = bm25Score(index, i, q);
    if (s > 0) {
      scored.push({ index: i, score: s });
    }
  }
  scored.sort((a, b) => b.score - a.score || a.index - b.index);
  return scored.slice(0, k).map(({ index: i, score }) => {
    const sents = splitSentences(paras[i]);
    let best = sents[0] || paras[i];
    let bestS = -1;
    for (const s of sents) {
      const st = new Set(tokenize(s));
      let hit = 0;
      for (const w of q) {
        if (st.has(w)) {
          hit++;
        }
      }
      // Prefer more hits, then shorter (denser) sentences.
      const sc = hit - s.length / 2000;
      if (sc > bestS) {
        bestS = sc;
        best = s;
      }
    }
    return { index: i, score, quote: clip(best, 280), text: paras[i] };
  });
}

// ------------------------------------------------------------------ TL;DR

/**
 * Extractive summary: the `n` most central sentences, in page order.
 * Scores each sentence by the tf-idf weight of its words across the page,
 * with a small bonus for sentences near the start (where pages put their
 * point) and a penalty for very short or very long ones.
 * @returns {{text:string, index:number}[]} index = block the sentence is in
 */
export function summarize(paras, n = 5) {
  const sents = [];
  (paras || []).forEach((p, bi) => {
    for (const s of splitSentences(p)) {
      const words = (s.match(/\S+/g) || []).length;
      if (words >= 6 && words <= 60) {
        sents.push({ text: s, index: bi, toks: tokenize(s) });
      }
    }
  });
  if (!sents.length) {
    return [];
  }
  const df = new Map();
  for (const s of sents) {
    for (const w of new Set(s.toks)) {
      df.set(w, (df.get(w) || 0) + 1);
    }
  }
  const N = sents.length;
  const tf = new Map();
  for (const s of sents) {
    for (const w of s.toks) {
      tf.set(w, (tf.get(w) || 0) + 1);
    }
  }
  const weight = w => (tf.get(w) || 0) * Math.log(1 + N / (df.get(w) || 1));
  sents.forEach((s, i) => {
    const uniq = new Set(s.toks);
    let sc = 0;
    for (const w of uniq) {
      sc += weight(w);
    }
    sc /= Math.sqrt(Math.max(4, uniq.size));
    sc *= 1 + 0.35 * Math.max(0, 1 - i / Math.max(8, N * 0.3));
    s.score = sc;
  });
  const seen = [];
  const picked = [];
  for (const s of [...sents].sort((a, b) => b.score - a.score)) {
    if (picked.length >= n) {
      break;
    }
    // Skip near-duplicates of a sentence already picked.
    const set = new Set(s.toks);
    const dup = seen.some(o => {
      let inter = 0;
      for (const w of set) {
        if (o.has(w)) {
          inter++;
        }
      }
      return inter / Math.max(1, Math.min(set.size, o.size)) > 0.7;
    });
    if (!dup) {
      picked.push(s);
      seen.push(set);
    }
  }
  return picked
    .sort((a, b) => sents.indexOf(a) - sents.indexOf(b))
    .map(s => ({ text: s.text, index: s.index }));
}

// ----------------------------------------------------------------- Recall

const DAY = 86400000;

/** Pull "yesterday", "last week", "today", "this morning"… out of a query. */
export function timeWindow(query, now = Date.now()) {
  let q = " " + String(query || "").toLowerCase() + " ";
  const start = new Date(now);
  start.setHours(0, 0, 0, 0);
  const sod = start.getTime();
  const rules = [
    [/\b(this morning)\b/, () => [sod, sod + DAY / 2]],
    [/\b(today)\b/, () => [sod, now + 1]],
    [/\b(yesterday)\b/, () => [sod - DAY, sod]],
    [/\b(this week)\b/, () => [sod - 6 * DAY, now + 1]],
    [/\b(last week|past week)\b/, () => [sod - 14 * DAY, sod - 6 * DAY]],
    [/\b(last month|past month)\b/, () => [sod - 60 * DAY, sod - 29 * DAY]],
    [/\b(this month)\b/, () => [sod - 30 * DAY, now + 1]],
    [/\b(\d+) days? ago\b/, m => [sod - Number(m[1]) * DAY, sod - (Number(m[1]) - 1) * DAY]],
  ];
  for (const [re, fn] of rules) {
    const m = q.match(re);
    if (m) {
      q = q.replace(m[0], " ");
      const [from, to] = fn(m);
      return { from, to, rest: q.replace(/\s+/g, " ").trim(), label: m[0].trim() };
    }
  }
  return { from: 0, to: Infinity, rest: q.trim(), label: "" };
}

/**
 * Search pages you've visited, in plain words.
 * @param {{url:string,title:string,text:string,t:number}[]} docs
 * @returns {{doc:object, score:number, snippet:string}[]} best first
 */
export function recallSearch(docs, query, now = Date.now(), k = 8) {
  const win = timeWindow(query, now);
  const pool = (docs || []).filter(d => d && d.t >= win.from && d.t < win.to);
  const q = [...new Set(tokenize(win.rest))];
  if (!pool.length) {
    return [];
  }
  if (!q.length) {
    // Only a time phrase ("yesterday"): newest first.
    return [...pool]
      .sort((a, b) => b.t - a.t)
      .slice(0, k)
      .map(doc => ({ doc, score: 0, snippet: clip(doc.text, 160) }));
  }
  // Title words count three times.
  const index = bm25Index(
    pool.map(d => {
      const tt = tokenize(d.title + " " + hostOf(d.url));
      return [...tt, ...tt, ...tt, ...tokenize(d.text)];
    })
  );
  const out = [];
  for (let i = 0; i < pool.length; i++) {
    let s = bm25Score(index, i, q);
    if (s <= 0) {
      continue;
    }
    // Gentle recency boost: a week-old page keeps ~85% of its score.
    const age = Math.max(0, now - pool[i].t) / DAY;
    s *= 0.7 + 0.3 * Math.exp(-age / 14);
    out.push({ doc: pool[i], score: s, snippet: snippet(pool[i].text, win.rest) });
  }
  out.sort((a, b) => b.score - a.score || b.doc.t - a.doc.t);
  return out.slice(0, k);
}

/** The ~`max` chars of `text` around the first word of `query` it contains. */
export function snippet(text, query, max = 160) {
  const t = String(text || "").replace(/\s+/g, " ").trim();
  const q = tokenize(query);
  if (!q.length || t.length <= max) {
    return clip(t, max);
  }
  const lower = t.toLowerCase();
  let at = -1;
  for (const w of q) {
    const i = lower.indexOf(w);
    if (i >= 0 && (at < 0 || i < at)) {
      at = i;
    }
  }
  if (at < 0) {
    return clip(t, max);
  }
  let start = Math.max(0, at - Math.floor(max / 3));
  if (start > 0) {
    const sp = t.indexOf(" ", start);
    start = sp >= 0 && sp < at ? sp + 1 : start;
  }
  const body = clip(t.slice(start), max);
  return (start > 0 ? "…" : "") + body;
}

// -------------------------------------------------------------- Tidy tabs

export function hostOf(url) {
  try {
    return new URL(url).hostname.replace(/^www\./, "");
  } catch (e) {
    return "";
  }
}

/** URL without its #hash and trailing slash, for duplicate checks. */
export function normalUrl(url) {
  try {
    const u = new URL(url);
    u.hash = "";
    let s = u.href;
    if (s.endsWith("/") && u.pathname !== "/") {
      s = s.slice(0, -1);
    }
    return s;
  } catch (e) {
    return String(url || "");
  }
}

const SITE_NAMES = {
  "github.com": "GitHub",
  "youtube.com": "YouTube",
  "google.com": "Google",
  "docs.google.com": "Docs",
  "mail.google.com": "Mail",
  "stackoverflow.com": "Stack Overflow",
  "reddit.com": "Reddit",
  "x.com": "X",
  "twitter.com": "X",
  "wikipedia.org": "Wikipedia",
  "en.wikipedia.org": "Wikipedia",
  "amazon.com": "Shopping",
  "figma.com": "Figma",
  "notion.so": "Notion",
  "linear.app": "Linear",
};

function siteName(host) {
  if (SITE_NAMES[host]) {
    return SITE_NAMES[host];
  }
  const parts = host.split(".");
  const core = parts.length > 2 ? parts[parts.length - 2] : parts[0];
  return core ? core[0].toUpperCase() + core.slice(1) : "Other";
}

function titleCase(w) {
  return w ? w[0].toUpperCase() + w.slice(1) : w;
}

/**
 * Suggest groups for a window's tabs.
 * @param {{id:any,url:string,title:string}[]} tabs  unpinned, ungrouped tabs
 * @returns {{groups:{name:string, ids:any[]}[], duplicates:any[]}}
 *   groups have 2+ tabs; `duplicates` are ids of later copies of a URL.
 */
export function clusterTabs(tabs) {
  const seen = new Map();
  const duplicates = [];
  const live = [];
  for (const t of tabs || []) {
    const key = normalUrl(t.url);
    if (seen.has(key) && /^https?:/.test(t.url || "")) {
      duplicates.push(t.id);
      continue;
    }
    seen.set(key, t.id);
    live.push({ ...t, host: hostOf(t.url), words: new Set(tokenize(t.title).filter(w => w.length > 2)) });
  }

  // Union-find: same site, or titles that share enough words.
  const parent = live.map((_, i) => i);
  const find = i => (parent[i] === i ? i : (parent[i] = find(parent[i])));
  const join = (a, b) => (parent[find(a)] = find(b));
  for (let i = 0; i < live.length; i++) {
    for (let j = i + 1; j < live.length; j++) {
      const a = live[i];
      const b = live[j];
      if (a.host && a.host === b.host) {
        join(i, j);
        continue;
      }
      let inter = 0;
      for (const w of a.words) {
        if (b.words.has(w)) {
          inter++;
        }
      }
      const uni = a.words.size + b.words.size - inter;
      if (inter >= 2 && uni && inter / uni >= 0.25) {
        join(i, j);
      }
    }
  }
  const buckets = new Map();
  live.forEach((t, i) => {
    const r = find(i);
    if (!buckets.has(r)) {
      buckets.set(r, []);
    }
    buckets.get(r).push(t);
  });

  const groups = [];
  const used = new Set();
  for (const members of buckets.values()) {
    if (members.length < 2) {
      continue;
    }
    let name = groupName(members);
    while (used.has(name)) {
      name += " ·";
    }
    used.add(name);
    groups.push({ name, ids: members.map(m => m.id) });
  }
  groups.sort((a, b) => b.ids.length - a.ids.length);
  return { groups, duplicates };
}

function groupName(members) {
  const hosts = new Set(members.map(m => m.host).filter(Boolean));
  // Words shared by most titles make the best name ("Flights", "Recipes").
  const count = new Map();
  for (const m of members) {
    for (const w of m.words) {
      count.set(w, (count.get(w) || 0) + 1);
    }
  }
  const common = [...count.entries()]
    .filter(([w, c]) => c >= Math.max(2, Math.ceil(members.length * 0.6)) && !/^\d+$/.test(w))
    .sort((a, b) => b[1] - a[1] || b[0].length - a[0].length)
    .map(([w]) => w);
  if (hosts.size === 1) {
    const site = siteName([...hosts][0]);
    return common.length && !site.toLowerCase().includes(common[0]) ? `${site} · ${titleCase(common[0])}` : site;
  }
  if (common.length) {
    return common.slice(0, 2).map(titleCase).join(" ");
  }
  return [...hosts].slice(0, 2).map(siteName).join(" + ") || "Group";
}

// ----------------------------------------------------------- Compare tabs

const SPEC_RULES = [
  {
    key: "price",
    label: "Price",
    better: "low",
    re: /(?:[$€£₹¥]\s?\d{1,3}(?:[,\s]\d{3})*(?:\.\d{1,2})?|\d{1,3}(?:[,\s]\d{3})*(?:\.\d{1,2})?\s?(?:USD|EUR|GBP|INR|Rs\.?))/i,
    num: s => parseFloat(s.replace(/[^\d.]/g, "")),
  },
  {
    key: "rating",
    label: "Rating",
    better: "high",
    re: /\b([0-4](?:\.\d)?|5(?:\.0)?)\s?(?:\/\s?5|out of 5|stars?)\b/i,
    num: s => parseFloat(s),
  },
  { key: "weight", label: "Weight", better: "low", re: /\b\d+(?:\.\d+)?\s?(?:kg|g|lbs?|oz)\b/i, num: weightGrams },
  {
    key: "battery",
    label: "Battery",
    better: "high",
    re: /\b\d+(?:\.\d+)?\s?(?:hours?|hrs?|h|Wh|mAh)\b/i,
    num: s => parseFloat(s),
    near: /batter/i,
  },
  { key: "screen", label: "Screen", better: null, re: /\b\d{1,2}(?:\.\d)?\s?(?:-?inch(?:es)?|in\b|″|")/i, num: s => parseFloat(s) },
  { key: "storage", label: "Storage", better: "high", re: /\b\d+\s?(?:TB|GB)\s?(?:SSD|storage|NVMe|HDD)\b/i, num: storageGB },
  { key: "memory", label: "Memory", better: "high", re: /\b\d+\s?GB\s?(?:RAM|memory|unified memory|LPDDR\d?x?|DDR\d)\b/i, num: s => parseFloat(s) },
];

function weightGrams(s) {
  const n = parseFloat(s);
  if (/kg/i.test(s)) return n * 1000;
  if (/lb/i.test(s)) return n * 453.6;
  if (/oz/i.test(s)) return n * 28.35;
  return n;
}
function storageGB(s) {
  const n = parseFloat(s);
  return /TB/i.test(s) ? n * 1024 : n;
}

/** Pull price, rating, weight, battery, screen, storage, memory out of page text. */
export function extractSpecs(text) {
  const t = String(text || "").replace(/\s+/g, " ");
  const out = {};
  for (const r of SPEC_RULES) {
    let m = null;
    if (r.near) {
      // Prefer a match within 60 chars of the hint word ("battery").
      const re = new RegExp(r.re.source, "gi");
      let x;
      while ((x = re.exec(t))) {
        const around = t.slice(Math.max(0, x.index - 60), x.index + x[0].length + 60);
        if (r.near.test(around)) {
          m = x;
          break;
        }
      }
    } else {
      m = t.match(r.re);
    }
    if (m) {
      const value = m[0].trim();
      const n = r.num(value);
      if (Number.isFinite(n) && n > 0) {
        out[r.key] = { value, n };
      }
    }
  }
  return out;
}

/**
 * Build compare rows across pages. Each row marks the best page when the
 * spec has an obvious direction (cheaper, lighter, longer battery…).
 * @param {{title:string, specs:object}[]} items
 * @returns {{key:string,label:string,cells:(string|null)[],best:number}[]}
 *   only rows at least two pages have; best = -1 when there is no winner.
 */
export function compareRows(items) {
  const rows = [];
  for (const r of SPEC_RULES) {
    const cells = items.map(it => (it.specs && it.specs[r.key]) || null);
    if (cells.filter(Boolean).length < 2) {
      continue;
    }
    let best = -1;
    if (r.better) {
      let bv = null;
      cells.forEach((c, i) => {
        if (!c) return;
        if (bv === null || (r.better === "low" ? c.n < bv : c.n > bv)) {
          bv = c.n;
          best = i;
        }
      });
      // No winner if they tie.
      if (cells.filter(c => c && c.n === bv).length > 1) {
        best = -1;
      }
    }
    rows.push({ key: r.key, label: r.label, cells: cells.map(c => (c ? c.value : null)), best });
  }
  return rows;
}

/** One-line verdict from compare rows: which page wins the most rows. */
export function compareVerdict(items, rows) {
  const wins = items.map(() => []);
  for (const r of rows) {
    if (r.best >= 0) {
      wins[r.best].push(r.label.toLowerCase());
    }
  }
  let top = -1;
  wins.forEach((w, i) => {
    if (w.length && (top < 0 || w.length > wins[top].length)) {
      top = i;
    }
  });
  if (top < 0) {
    return "";
  }
  return `${clip(items[top].title, 48)} leads on ${wins[top].join(", ")}.`;
}

// ------------------------------------------------------------- providers

/**
 * AI services Aki can hand a question, a page or a screenshot to. Aki never
 * signs in or calls their APIs: it opens the provider in a tab, where the
 * user's own session (if they're logged in) is used, and fills the message
 * box. The user presses send.
 *  - qUrl: a URL that pre-fills the prompt, where the provider supports one.
 */
export const PROVIDERS = {
  chatgpt: {
    name: "ChatGPT",
    url: "https://chatgpt.com/",
    qUrl: q => "https://chatgpt.com/?q=" + encodeURIComponent(q),
    hosts: ["chatgpt.com", "chat.openai.com"],
  },
  claude: {
    name: "Claude",
    url: "https://claude.ai/new",
    qUrl: q => "https://claude.ai/new?q=" + encodeURIComponent(q),
    hosts: ["claude.ai"],
  },
  gemini: {
    name: "Gemini",
    url: "https://gemini.google.com/app",
    qUrl: null,
    hosts: ["gemini.google.com"],
  },
  perplexity: {
    name: "Perplexity",
    url: "https://www.perplexity.ai/",
    qUrl: null,
    hosts: ["perplexity.ai", "www.perplexity.ai"],
  },
};

export function providerFor(id) {
  return PROVIDERS[id] || PROVIDERS.chatgpt;
}

/** True when `url` is one of the AI providers (Recall never indexes them). */
export function isProviderUrl(url) {
  const h = hostOf(url);
  return Object.values(PROVIDERS).some(p => p.hosts.includes(h));
}

export const REWRITE_KINDS = {
  shorter: "Make this shorter, keep the meaning and tone",
  friendlier: "Rewrite this to sound friendlier and warmer",
  formal: "Rewrite this to sound more formal and professional",
  grammar: "Fix the spelling and grammar only, change nothing else",
  english: "Translate this into natural English",
};

/** The prompt sent to the provider for "Rewrite → <kind>". */
export function rewritePrompt(kind, text) {
  const ask = REWRITE_KINDS[kind] || REWRITE_KINDS.grammar;
  return `${ask}. Reply with only the rewritten text.\n\n"""\n${String(text || "").trim()}\n"""`;
}

/** The prompt for "Send to <provider>" from Ask / TL;DR, with the page inlined. */
export function pagePrompt(kind, { title, url, text, question }, max = 6000) {
  const body = clip(text, max);
  const head =
    kind === "ask"
      ? `Answer this question using the page below: ${String(question || "").trim()}`
      : "Summarise the page below in 5 short bullet points.";
  return `${head}\n\nPage: ${title || ""}\n${url || ""}\n\n"""\n${body}\n"""`;
}
