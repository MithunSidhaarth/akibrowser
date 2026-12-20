// Builds the drop-in asset package: icon/package/<repo-relative paths>. Copy the folder's contents over the repo root.
// Masters live in ../icon/. Sizes mirror what configs/branding/release/ has today (checked 2026-12-20).
import { chromium } from "playwright"; import fs from "node:fs"; import path from "node:path"; import { execFileSync } from "node:child_process";
const icon = path.resolve(import.meta.dirname, "../icon"); const pkg = path.join(icon, "package");
const R = "configs/branding/release"; const AND = "android/app/src/main/res";
fs.rmSync(pkg, { recursive: true, force: true });
const put = (rel, data) => { const f = path.join(pkg, rel); fs.mkdirSync(path.dirname(f), { recursive: true }); fs.writeFileSync(f, data); };
const svgText = (n) => fs.readFileSync(path.join(icon, n), "utf8");
const manifest = [];
const b = await chromium.launch(); const pg = await b.newPage({ deviceScaleFactor: 1 });
// raster an svg text at w x h, transparent background
async function raster(svg, w, h = w) {
  const s = svg.replace("<svg ", `<svg width="${w}" height="${h}" `);
  await pg.setViewportSize({ width: w, height: h }); await pg.setContent(`<body style="margin:0;background:transparent">${s}</body>`);
  return pg.screenshot({ omitBackground: true, clip: { x: 0, y: 0, width: w, height: h } });
}
const add = (rel, data, note) => { put(rel, data); manifest.push([rel, note]); };

// 1. app icon pngs: plate. The small plate (flat, heavier) is used at 24 px and below.
for (const s of [16, 22, 24, 32, 48, 64, 128, 256, 512, 1024]) {
  const svg = svgText(s <= 24 ? "aki-plate-small.svg" : "aki-plate.svg");
  add(`${R}/logo${s}.png`, await raster(svg, s), `${s} x ${s}, ${s <= 24 ? "small plate" : "plate"}`);
}
const big = await raster(svgText("aki-plate.svg"), 1024);
add(`${R}/logo.png`, big, "1024 x 1024, plate"); add(`${R}/logo-mac.png`, big, "1024 x 1024, plate (unused on Windows)");
// 2. ico: frames 16..256 already built by build-icon.mjs
for (const n of ["firefox.ico", "firefox64.ico"]) add(`${R}/${n}`, fs.readFileSync(path.join(icon, "aki.ico")), "14 frames 16 to 256, PNG-compressed");
add(`${R}/pbmode.ico`, fs.readFileSync(path.join(icon, "aki-private.ico")), "14 frames 16 to 256, ink private plate");
// 3. Start tiles: unplated mark on transparent; the tile colour comes from surfer.json backgroundColor
const mark = svgText("aki-mark.svg"); const markPrivate = svgText("aki-mark-white.svg").replaceAll("#FFFFFF", "#B4A9FF");
add(`${R}/VisualElements_70.png`, await raster(mark, 126), "126 x 126, mark only, transparent (same size as today's PrivateBrowsing_70)");
add(`${R}/VisualElements_150.png`, await raster(mark, 270), "270 x 270, mark only, transparent");
add(`${R}/PrivateBrowsing_70.png`, await raster(markPrivate, 126), "126 x 126, violet mark only, transparent");
add(`${R}/PrivateBrowsing_150.png`, await raster(markPrivate, 270), "270 x 270, violet mark only, transparent");
// 4. About page
add(`${R}/content/about-logo.svg`, mark, "mark, gradient"); add(`${R}/content/about-logo.png`, await raster(mark, 512), "512 x 512"); add(`${R}/content/about-logo@2x.png`, await raster(mark, 1024), "1024 x 1024");
add(`${R}/content/about-logo-private.svg`, markPrivate, "mark, violet"); add(`${R}/content/about-logo-private.png`, await raster(markPrivate, 192), "192 x 192"); add(`${R}/content/about-logo-private@2x.png`, await raster(markPrivate, 384), "384 x 384");
const wmw = svgText("aki-wordmark-white.svg").replace("<svg ", '<svg width="106" height="60" ');
add(`${R}/content/about-wordmark.svg`, wmw, "wordmark, white, 106 x 60 (today's is white: check the About dialog background on a build)");
add(`${R}/content/firefox-wordmark.svg`, wmw, "same file");
// 5. installer art
add("tools/aki-setup/ui/aki-icon.png", await raster(svgText("aki-plate.svg"), 112), "112 x 112, plate");
// wizard watermark 164 x 314 bmp: ink field, gradient mark, white wordmark. Composed with Pillow so the BMP is 24-bit.
const tmp = path.join(pkg, "_wm"); fs.mkdirSync(tmp, { recursive: true });
fs.writeFileSync(path.join(tmp, "mark.png"), await raster(mark, 104)); fs.writeFileSync(path.join(tmp, "word.png"), await raster(wmw, 88, 50));
const py = `from PIL import Image
bg=Image.new("RGB",(164,314),(23,19,31)); m=Image.open(r"${path.join(tmp, "mark.png").replace(/\\/g, "/")}").convert("RGBA"); w=Image.open(r"${path.join(tmp, "word.png").replace(/\\/g, "/")}").convert("RGBA")
bg.paste(m,(30,70),m); bg.paste(w,(38,190),w); bg.save(r"${path.join(pkg, R, "wizWatermark.bmp").replace(/\\/g, "/")}")`;
fs.mkdirSync(path.join(pkg, R), { recursive: true }); execFileSync("python", ["-c", py]); fs.rmSync(tmp, { recursive: true, force: true });
manifest.push([`${R}/wizWatermark.bmp`, "164 x 314, 24-bit BMP, ink field, gradient mark, white wordmark"]);
await b.close();

// 6. Android. Mark geometry (128 box): ring c(60.25,64) r26, stem x93.75 from y38 to 90, stroke 15, round. Farthest point from centre is 47,
// so scale .70 keeps it inside the 66 dp safe circle (47 x .70 = 32.9). Mark is then 52 dp wide, 48% of the 108 dp canvas.
const S = 0.70, T = (54 - 64 * S).toFixed(2);
const ring = "M34.25 64a26 26 0 1 0 52 0a26 26 0 1 0 -52 0", stem = "M93.75 38V90";
const fg = (stroke) => `<?xml version="1.0" encoding="utf-8"?>
<!-- Aki mark. Adaptive icon layer: 108 dp canvas, mark scaled .70 so it stays inside the 66 dp safe circle. -->
<vector xmlns:android="http://schemas.android.com/apk/res/android" xmlns:aapt="http://schemas.android.com/aapt"
    android:width="108dp" android:height="108dp" android:viewportWidth="108" android:viewportHeight="108">
    <group android:scaleX="${S}" android:scaleY="${S}" android:pivotX="0" android:pivotY="0" android:translateX="${T}" android:translateY="${T}">
        <path android:pathData="${ring} ${stem}" android:fillColor="#00000000" android:strokeWidth="15" android:strokeLineCap="round" android:strokeLineJoin="round"${stroke}
    </group>
</vector>
`;
const grad = `>
            <aapt:attr name="android:strokeColor">
                <gradient android:type="linear" android:startX="30" android:startY="26" android:endX="98" android:endY="102">
                    <item android:offset="0" android:color="#FFFF9E7A" />
                    <item android:offset="0.55" android:color="#FFFF7EB0" />
                    <item android:offset="1" android:color="#FF8D7BFF" />
                </gradient>
            </aapt:attr>
        </path>`;
add(`${AND}/drawable/ic_launcher_fg.xml`, fg(grad), "foreground, gradient mark, 108 dp canvas");
add(`${AND}/drawable/ic_launcher_mono.xml`, fg(` android:strokeColor="#FFFFFFFF" />`), "monochrome layer: one opaque colour, the system tints it");
add(`${AND}/drawable/ic_launcher_bg.xml`, `<?xml version="1.0" encoding="utf-8"?>\n<shape xmlns:android="http://schemas.android.com/apk/res/android" android:shape="rectangle">\n    <solid android:color="#FF17131F" />\n</shape>\n`, "background, flat ink #17131F");
add(`${AND}/mipmap-anydpi-v26/ic_launcher.xml`, `<?xml version="1.0" encoding="utf-8"?>\n<adaptive-icon xmlns:android="http://schemas.android.com/apk/res/android">\n    <background android:drawable="@drawable/ic_launcher_bg" />\n    <foreground android:drawable="@drawable/ic_launcher_fg" />\n    <monochrome android:drawable="@drawable/ic_launcher_mono" />\n</adaptive-icon>\n`, "points the monochrome layer at its own drawable");
// 7. masters for branding-src/
for (const n of ["aki-mark.svg", "aki-mark-white.svg", "aki-mark-ink.svg", "aki-plate.svg", "aki-plate-small.svg", "aki-private.svg", "aki-private-small.svg", "aki-wordmark.svg", "aki-wordmark-white.svg"]) add(`branding-src/${n}`, svgText(n), "master");

fs.writeFileSync(path.join(pkg, "MANIFEST.txt"), manifest.map(([f, n]) => `${f}\t${n}`).join("\n") + "\n");
console.log(manifest.length, "files in", pkg);
