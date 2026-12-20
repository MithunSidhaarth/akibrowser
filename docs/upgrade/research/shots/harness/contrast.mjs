// WCAG 2.x contrast calculator for the Aki audit + proposed tokens. node contrast.mjs
const hex = (h) => { h = h.replace("#", ""); if (h.length === 3) h = [...h].map((c) => c + c).join(""); return [0, 2, 4].map((i) => parseInt(h.slice(i, i + 2), 16)); };
const lin = (v) => { v /= 255; return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; };
const L = ([r, g, b]) => 0.2126 * lin(r) + 0.7152 * lin(g) + 0.0722 * lin(b);
const mix = (fg, bg, a) => fg.map((c, i) => Math.round(c * a + bg[i] * (1 - a)));
const cr = (a, b) => { const [x, y] = [L(a), L(b)].sort((p, q) => q - p); return (x + 0.05) / (y + 0.05); };
// spec: [label, fg hex, bg hex, fgAlpha(optional)]
const grade = (r) => (r >= 7 ? "AAA" : r >= 4.5 ? "AA" : r >= 3 ? "AA-large/UI only" : "FAIL");
const row = ([label, fg, bg, a = 1]) => { const B = hex(bg); const F = a < 1 ? mix(hex(fg), B, a) : hex(fg); const r = cr(F, B); return `| ${label} | ${fg}${a < 1 ? " @" + a : ""} on ${bg} | ${r.toFixed(2)} | ${grade(r)} |`; };
const sections = {
  "EXISTING code (audit)": [
    ["button label white on gradient start (aki-live-widgets.css:12-13,42)", "#ffffff", "#ff9e7a"],
    ["button label white on gradient mid", "#ffffff", "#ff7eb0"],
    ["button label white on gradient end", "#ffffff", "#8d7bff"],
    ["launchpad muted text (launchpad.html:13 --mute)", "#a59fb2", "#0d0b12"],
    ["launchpad placeholder (#7d778a)", "#7d778a", "#0d0b12"],
    ["dev-prompt placeholder 'run anything' (dev-prompt.html:22)", "#fff3ee", "#1a0f1f", 0.35],
    ["spatial-night note 9px (spatial-night.html:36)", "#ece9ff", "#07060c", 0.4],
    ["spatial-night label 11px (spatial-night.html:21)", "#ece9ff", "#07060c", 0.55],
    ["quiet hint 10.5px (quiet.html:~58 rgba(30,45,65,.45))", "#1e2d41", "#ffffff", 0.45],
    ["quiet name label (rgba(30,45,65,.6))", "#1e2d41", "#ffffff", 0.6],
    ["widgets muted default (rgba(22,32,44,.62))", "#16202c", "#ffffff", 0.62],
    ["global focus ring #8d7bff on white (common.css:49)", "#8d7bff", "#ffffff"],
    ["global focus ring #8d7bff on #0d0b12", "#8d7bff", "#0d0b12"],
    ["dev-index ink on salmon", "#1a0f1f", "#ff9e7a"],
  ],
  "PROPOSED dark": [
    ["text on bg", "#f4f1fa", "#0e0c14"],
    ["text on surface-2", "#f4f1fa", "#1d1a27"],
    ["text-muted on bg", "#a9a3b8", "#0e0c14"],
    ["text-muted on surface-2", "#a9a3b8", "#1d1a27"],
    ["text-faint (large/decor only) on bg", "#7f7a8f", "#0e0c14"],
    ["accent-text coral on bg", "#ff9e7a", "#0e0c14"],
    ["accent-text pink on bg", "#ff7eb0", "#0e0c14"],
    ["accent-text violet-light on bg", "#a99cff", "#0e0c14"],
    ["accent-text cyan on bg", "#59d0ff", "#0e0c14"],
    ["ink-on-accent (dark ink) on coral fill", "#17131f", "#ff9e7a"],
    ["ink-on-accent on pink fill", "#17131f", "#ff7eb0"],
    ["ink-on-accent on violet fill", "#17131f", "#8d7bff"],
    ["focus ring violet-light on bg", "#a99cff", "#0e0c14"],
    ["focus ring on surface-2", "#a99cff", "#1d1a27"],
  ],
  "PROPOSED light": [
    ["text on bg", "#17131f", "#f7f5fa"],
    ["text on surface", "#17131f", "#ffffff"],
    ["text-muted on bg", "#5a5568", "#f7f5fa"],
    ["text-muted on surface", "#5a5568", "#ffffff"],
    ["text-faint (large/decor only) on bg", "#857f94", "#f7f5fa"],
    ["accent-text violet-deep on surface", "#5b46e0", "#ffffff"],
    ["accent-text pink-deep on surface", "#c2347a", "#ffffff"],
    ["accent-text coral-deep on surface", "#b4471f", "#ffffff"],
    ["accent-text cyan-deep on surface", "#0b6fa1", "#ffffff"],
    ["ink-on-accent on coral fill", "#17131f", "#ff9e7a"],
    ["focus ring violet-deep on bg", "#5b46e0", "#f7f5fa"],
    ["border-strong UI (3:1 target) #8a8499 on surface", "#8a8499", "#ffffff"],
  ],
};
for (const [t, rows] of Object.entries(sections)) { console.log(`\n### ${t}\n| pair | colours | ratio | grade |\n|---|---|---|---|`); rows.forEach((r) => console.log(row(r))); }
