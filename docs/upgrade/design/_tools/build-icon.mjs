// One source of truth for the Aki app icon. Writes SVG masters, per-size PNG frames and Windows .ico files.
// node build-icon.mjs   (needs playwright; see package.json)
// Geometry: a geometric single-storey "a": a ring and a full-height stem merged on the right. No spiral, so it cannot read as a "9".
import fs from "node:fs"; import path from "node:path"; import { chromium } from "playwright";
const out = path.resolve(import.meta.dirname, "../icon"); const frames = path.join(out, "frames"); fs.mkdirSync(frames, { recursive: true });

const INK = "#17131F";
const STOPS = `<stop offset="0" stop-color="#FF9E7A"/><stop offset=".55" stop-color="#FF7EB0"/><stop offset="1" stop-color="#8D7BFF"/>`;   // brand gradient: the mark on dark plates, the 2 px rule
// Plate stops are one step deeper than the brand gradient so the plate edge holds on a light taskbar (coral end 1.82:1 -> 2.50:1, small plate 2.89:1) and ink stays above 4.6:1.
const PLATE = `<stop offset="0" stop-color="#F2784F"/><stop offset=".55" stop-color="#EE5A96"/><stop offset="1" stop-color="#7F6CF0"/>`;
// geometry per tier (128 box). r = ring centre-line radius, w = stroke. Small tier is heavier so the counter stays open at 16px.
// k = stem offset right of the ring centre-line, as a share of the stroke: it opens a clean notch between bowl and stem.
const G = { large: { r: 26, w: 15, k: .5, inset: 4, rx: 28 }, small: { r: 23, w: 19, k: .3, inset: 2, rx: 30 } };
const mark = (t, stroke) => { const { r, w, k } = G[t]; const sx = r + w * k, half = (2 * r + w + w * k) / 2, cx = 64 - half + r + w / 2; // centre the whole glyph
  return `<g fill="none" stroke="${stroke}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"><circle cx="${cx}" cy="64" r="${r}"/><path d="M${cx + sx} ${64 - r}V${64 + r}"/></g>`; };
const plate = (t, fill, extra = "") => { const { inset, rx } = G[t], s = 128 - inset * 2; return `<rect x="${inset}" y="${inset}" width="${s}" height="${s}" rx="${rx}" fill="${fill}"/>${extra}`; };
const svg = (body, defs = "") => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 128 128"><defs>${defs}</defs>${body}</svg>\n`;
const dawn = `<linearGradient id="dawn" x1="8" y1="4" x2="120" y2="124" gradientUnits="userSpaceOnUse">${PLATE}</linearGradient>`;
const markGrad = `<linearGradient id="mg" x1="30" y1="26" x2="98" y2="102" gradientUnits="userSpaceOnUse">${STOPS}</linearGradient>`;
const rim = (t, a, sw) => { const { inset, rx } = G[t], i = inset + sw / 2, s = 128 - 2 * i; return `<rect x="${i}" y="${i}" width="${s}" height="${s}" rx="${rx - sw / 2}" fill="none" stroke="#B4A9FF" stroke-opacity="${a}" stroke-width="${sw}"/>`; };

const masters = {
  "aki-plate.svg": svg(plate("large", "url(#dawn)") + mark("large", INK), dawn),
  "aki-plate-small.svg": svg(plate("small", "#EE5A96") + mark("small", INK)),
  "aki-private.svg": svg(plate("large", INK, rim("large", .5, 2)) + mark("large", "url(#mg)"), markGrad),
  "aki-private-small.svg": svg(plate("small", INK, rim("small", .75, 6)) + mark("small", "#FF7EB0")),
  "aki-mark.svg": svg(mark("large", "url(#mg)"), markGrad),                // unplated, for dark surfaces and the Start tile
  "aki-mark-ink.svg": svg(mark("large", INK)),                             // unplated mono, for light surfaces
  "aki-mark-white.svg": svg(mark("large", "#FFFFFF")),
};
for (const [n, s] of Object.entries(masters)) fs.writeFileSync(path.join(out, n), s);

// Windows frame list (Microsoft app-icon-construction): taskbar 24/30/36/48/60/72/96, small UI 16/20/24/32/40/64, Start 80, store 256.
const SIZES = [16, 20, 24, 30, 32, 36, 40, 48, 60, 64, 72, 80, 96, 256];
const pick = (size, kind) => `${kind === "private" ? "aki-private" : "aki-plate"}${size <= 24 ? "-small" : ""}.svg`;
const b = await chromium.launch(); const page = await b.newPage({ viewport: { width: 300, height: 300 }, deviceScaleFactor: 1 });
const png = {};
for (const kind of ["app", "private"]) for (const size of SIZES) {
  const file = pick(size, kind), data = fs.readFileSync(path.join(out, file)).toString("base64");
  await page.setContent(`<body style="margin:0;background:transparent"><img id="i" width="${size}" height="${size}" src="data:image/svg+xml;base64,${data}" style="display:block">`);
  await page.waitForFunction(() => document.getElementById("i").complete);
  const buf = await page.locator("#i").screenshot({ omitBackground: true });
  png[`${kind}-${size}`] = buf; fs.writeFileSync(path.join(frames, `${kind === "app" ? "aki" : "aki-private"}-${size}.png`), buf);
}
await b.close();

// ICO writer: PNG-compressed frames (Vista and later). 256 is stored as 0 in the directory.
const ico = (kind) => { const list = SIZES.map(s => ({ s, d: png[`${kind}-${s}`] })); const head = Buffer.alloc(6 + 16 * list.length); head.writeUInt16LE(1, 2); head.writeUInt16LE(list.length, 4);
  let off = head.length; list.forEach(({ s, d }, i) => { const o = 6 + i * 16; head[o] = s === 256 ? 0 : s; head[o + 1] = head[o]; head.writeUInt16LE(1, o + 4); head.writeUInt16LE(32, o + 6); head.writeUInt32LE(d.length, o + 8); head.writeUInt32LE(off, o + 12); off += d.length; });
  return Buffer.concat([head, ...list.map(x => x.d)]); };
fs.writeFileSync(path.join(out, "aki.ico"), ico("app")); fs.writeFileSync(path.join(out, "aki-private.ico"), ico("private"));
console.log("wrote", Object.keys(masters).length, "svg,", Object.keys(png).length, "png,", "2 ico");
