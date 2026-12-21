// Research harness (slice D). Serves src/aki/newtab/ read-only on localhost and
// screenshots every theme. Does NOT modify product files.
// Usage: node shoot-themes.mjs <repoRoot> <outDir>  (needs `playwright` resolvable)
import http from "node:http";
import fs from "node:fs";
import path from "node:path";
import { chromium } from "playwright";

const root = path.resolve(process.argv[2], "src/aki/newtab");
const out = path.resolve(process.argv[3]);
const mime = { ".html": "text/html", ".js": "text/javascript", ".css": "text/css", ".webp": "image/webp", ".png": "image/png" };
const server = http.createServer((req, res) => {
  const p = path.join(root, decodeURIComponent(new URL(req.url, "http://x").pathname));
  if (!p.startsWith(root) || !fs.existsSync(p) || fs.statSync(p).isDirectory()) { res.writeHead(404); return res.end(); }
  res.writeHead(200, { "content-type": mime[path.extname(p)] || "application/octet-stream" });
  fs.createReadStream(p).pipe(res);
}).listen(0);
await new Promise((r) => server.once("listening", r));
const base = `http://localhost:${server.address().port}`;

const themes = fs.readdirSync(path.join(root, "themes")).filter((f) => f.endsWith(".html")).map((f) => f.slice(0, -5));

// STUB bridge: what a build would hand over. Invented data, harness only.
const stub = () => {
  const now = Date.now();
  const mk = (id, title, host, space, spaceName, extra = {}) => ({ id, title, host, url: "https://" + host + "/", icon: "", space, spaceName, lastAccessed: now - id * 240000, resting: false, playing: false, muted: false, ...extra });
  window.__akiNewtab = {
    spaces: [
      { name: "Work", meta: "3 TABS", last: "Sprint board", tabs: ["Sprint board", "Inbox (3)", "Docs"], tabIds: [1, 2, 3], c: "linear-gradient(135deg,#ff9e7a,#ff7eb0)", uuid: "w", active: true },
      { name: "Study", meta: "2 TABS", last: "Rust book", tabs: ["Rust book", "Notes"], tabIds: [4, 5], c: "linear-gradient(135deg,#8d7bff,#59d0ff)", uuid: "s" },
    ],
    openTabs: [mk(1, "Sprint board", "linear.app", "w", "Work"), mk(2, "Inbox (3) - me", "mail.google.com", "w", "Work"), mk(3, "Docs", "docs.example.com", "w", "Work"), mk(4, "The Rust Book", "doc.rust-lang.org", "s", "Study", { resting: true }), mk(5, "Lo-fi mornings", "youtube.com", "s", "Study", { playing: true })],
    media: [{ id: 5, title: "Lo-fi mornings", artist: "Example", art: "", icon: "", host: "youtube.com", playing: true, muted: false, canNext: true, canPrev: true, canToggle: true, position: 80, duration: 200, at: now }],
    reading: { title: "The Rust Book", left: "doc.rust-lang.org · Study · 12 min ago", tabId: 4, progress: null },
    playing: { title: "Lo-fi mornings", from: "playing in a tab", tabId: 5 },
    tiles: [{ url: "https://github.com/", title: "github.com", icon: "" }, { url: "https://linear.app/", title: "linear.app", icon: "" }],
    dev: { ports: [{ port: 5173, up: true, title: "Vite App" }], prs: [] },
    actions: new Proxy({}, { get: () => () => 0 }),
  };
  window.AkiStats = { summary: () => ({ trackersBlocked: 37, savedLabel: "0.4 GB" }) };
};

const browser = await chromium.launch();
const metrics = {};
async function shot(id, name, { w, h, reduced, data, settle }) {
  const ctx = await browser.newContext({ viewport: { width: w, height: h }, reducedMotion: reduced ? "reduce" : "no-preference", deviceScaleFactor: 1 });
  const page = await ctx.newPage();
  const errs = [];
  page.on("pageerror", (e) => errs.push(String(e)));
  page.on("console", (m) => { if (m.type() === "error") errs.push(m.text()); });
  const reqs = [];
  page.on("request", (r) => { if (!r.url().startsWith(base)) reqs.push(r.url()); });
  await page.route((u) => !u.href.startsWith(base), (r) => r.abort());
  if (data) await page.addInitScript(stub);
  await page.goto(`${base}/aki-newtab.html?theme=${id}`);
  await page.waitForTimeout(settle);
  await page.screenshot({ path: path.join(out, name + ".png") });
  const fr = page.frames().find((f) => f.url().includes("/themes/"));
  const m = await fr.evaluate(() => {
    const all = [...document.querySelectorAll("*")];
    let blur = 0, filt = 0, anim = 0;
    for (const e of all) { const s = getComputedStyle(e); if (s.backdropFilter && s.backdropFilter !== "none") blur++; if (s.filter && s.filter !== "none") filt++; if (/infinite/.test(s.animationIterationCount) && s.animationName !== "none") anim++; }
    const de = document.documentElement;
    return { nodes: all.length, backdrop: blur, filter: filt, infiniteAnims: anim, runningAnims: document.getAnimations().length,
      hOverflow: de.scrollWidth > innerWidth + 1, vOverflow: de.scrollHeight > innerHeight + 1,
      scripts: [...document.scripts].map((s) => s.getAttribute("src")).filter(Boolean).length,
      minFont: Math.min(...all.filter((e) => e.childNodes.length && [...e.childNodes].some((n) => n.nodeType === 3 && n.textContent.trim())).map((e) => parseFloat(getComputedStyle(e).fontSize))),
      text: document.body.innerText.replace(/\s+/g, " ").slice(0, 400) };
  });
  metrics[name] = { ...m, errs, external: reqs };
  await ctx.close();
}
for (const id of themes) {
  await shot(id, `${id}-desktop`, { w: 1440, h: 900, reduced: true, data: false, settle: 1200 });
  await shot(id, `${id}-mobile`, { w: 390, h: 844, reduced: true, data: false, settle: 1200 });
  await shot(id, `${id}-desktop-motion`, { w: 1440, h: 900, reduced: false, data: false, settle: 3500 });
  await shot(id, `${id}-desktop-stubdata`, { w: 1440, h: 900, reduced: true, data: true, settle: 1200 });
}
fs.writeFileSync(path.join(out, "harness", "metrics.json"), JSON.stringify(metrics, null, 1));
await browser.close(); server.close();
console.log("done", themes.length);
