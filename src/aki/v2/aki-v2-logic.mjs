/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at http://mozilla.org/MPL/2.0/. */

/**
 * Pure helpers for the Aki v2 features. No Gecko APIs here, so every
 * function is unit-tested in tools/aki/tests/v2-logic.test.mjs.
 */

// ------------------------------------------------------------ volume booster

export const BOOST_MIN = 0;
export const BOOST_MAX = 400;
export const BOOST_STEP = 10;

/** Clamp a volume percentage to 0..400, rounded to whole percent. */
export function clampBoost(pct) {
  const n = Number(pct);
  if (!Number.isFinite(n)) {
    return 100;
  }
  return Math.round(Math.min(BOOST_MAX, Math.max(BOOST_MIN, n)));
}

/** Next level for Alt+Up / Alt+Down. */
export function stepBoost(pct, dir) {
  const cur = clampBoost(pct);
  const next = Math.round(cur / BOOST_STEP) * BOOST_STEP + (dir > 0 ? BOOST_STEP : -BOOST_STEP);
  return clampBoost(next);
}

/**
 * Audio graph settings for a level and preset. Above 100% the limiter gets
 * harder so the boost does not clip; "voice" lifts 1-3 kHz and cuts rumble,
 * "bass" lifts the low shelf.
 */
export function boostGraph(pct, preset = "off") {
  const gain = clampBoost(pct) / 100;
  const over = Math.max(0, gain - 1);
  const eq = { lowShelf: 0, peak: 0, highpass: 10 };
  if (preset === "voice") {
    eq.peak = 6;
    eq.highpass = 120;
  } else if (preset === "bass") {
    eq.lowShelf = 8;
  }
  return {
    gain,
    limiter: {
      threshold: over > 0 ? -6 - Math.min(18, over * 6) : -1,
      ratio: over > 0 ? 12 + Math.min(8, over * 3) : 1,
      knee: 6,
      attack: 0.003,
      release: 0.15,
    },
    eq,
  };
}

// ------------------------------------------------------------------ downloads

const RISKY = new Set([
  "exe", "msi", "msix", "appx", "bat", "cmd", "com", "scr", "pif", "ps1", "psm1", "vbs", "vbe", "js", "jse",
  "wsf", "wsh", "hta", "jar", "lnk", "reg", "dll", "cpl", "iso", "img", "vhd", "vhdx", "dmg", "pkg", "sh", "appimage", "deb", "rpm",
]);

/** Extension of a file name, lower case, without the dot ("" if none). */
export function extOf(name) {
  const m = /\.([A-Za-z0-9]+)$/.exec(String(name || "").trim());
  return m ? m[1].toLowerCase() : "";
}

/** True for files that can run code when opened. Double extensions count. */
export function isRiskyDownload(name) {
  const n = String(name || "").toLowerCase().replace(/[\s.]+$/, "");
  return RISKY.has(extOf(n));
}

// --------------------------------------------------------- ad-block health (N1)

/** The bundled ad blocker's add-on ID (distribution/extensions file name). */
export const UBO_ID = "uBlock0@raymondhill.net";

/**
 * The permission string Gecko stores when an add-on is allowed to run in
 * private windows (Extension.sys.mjs:177, PRIVATE_ALLOWED_PERMISSION). We
 * read it rather than hard-code a boolean so the check reflects the real
 * grant, which the normal_installed + private_browsing policy re-applies on
 * every startup (Extension.sys.mjs:4360-4381).
 */
export const PRIVATE_PERMISSION = "internal:privateBrowsingAllowed";

/**
 * Fold the two Gecko objects we can read for uBlock Origin into a plain
 * snapshot the health check can reason about without any Gecko APIs.
 *
 * @param {object|null} addon  AddonManager.getAddonByID result (null if absent)
 * @param {object|null} perms  ExtensionPermissions.get result, or null
 * @returns {object|null} null when the add-on is missing
 */
export function adblockSnapshot(addon, perms) {
  if (!addon) {
    return null;
  }
  return {
    active: !!addon.isActive,
    userDisabled: !!addon.userDisabled,
    privateAllowed: !!perms && (perms.permissions || []).includes(PRIVATE_PERMISSION),
  };
}

/**
 * Decide whether ads are actually being blocked, from a snapshot.
 *
 *  missing      — not installed (the shipped bundle failed to land).
 *  off          — the user turned it off on purpose. Their choice: no warning
 *                 toast, but surfaced so the UI can offer a one-click turn-on.
 *  broken       — installed but not running (blocklisted, broke on update):
 *                 ads are back without the user choosing it, so warn.
 *  private-off  — running, but not allowed in private windows. This happens
 *                 only when the enterprise policy did not load; the policy
 *                 re-grants it on every normal startup. Warn (never "ok").
 *  ok           — running, private windows included.
 *
 * `fix` names what the UI should offer: "turn-on" (user's choice, no repair),
 * "grant-private" (the wrapper re-adds the private grant), "open-addons", or
 * null. `privateWindows` is surfaced for the panel / Settings.
 */
export function adblockHealth(s) {
  if (!s) {
    return { state: "missing", fix: "open-addons", privateWindows: false };
  }
  if (s.userDisabled) {
    return { state: "off", fix: "turn-on", privateWindows: s.privateAllowed };
  }
  if (!s.active) {
    return { state: "broken", fix: "open-addons", privateWindows: s.privateAllowed };
  }
  if (!s.privateAllowed) {
    return { state: "private-off", fix: "grant-private", privateWindows: false };
  }
  return { state: "ok", fix: null, privateWindows: true };
}

/**
 * Read health without any Gecko globals: the two readers are injected, so both
 * the happy path and each failure are unit-testable. A failed add-on read is
 * reported as "unknown" (transient; retried), never as "missing". A failed
 * permission read must not be mistaken for "not allowed in private windows",
 * so it is treated as allowed (and logged by the caller).
 */
export async function readHealth(getAddon, getPerms) {
  let addon;
  try {
    addon = await getAddon();
  } catch (e) {
    return { state: "unknown", fix: null, privateWindows: false };
  }
  if (!addon) {
    return adblockHealth(null);
  }
  let perms = null;
  let permsRead = true;
  try {
    perms = await getPerms();
  } catch (e) {
    permsRead = false;
  }
  const snap = adblockSnapshot(addon, perms);
  if (!permsRead) {
    snap.privateAllowed = true; // do not claim "private-off" on a failed read
  }
  return adblockHealth(snap);
}

/**
 * Toast copy for the states where ads are not being blocked as expected.
 * en-GB, no contractions, and each says tracking protection is still on
 * (house rules, docs/upgrade/design/strings-rc1.md). "off" is the user's
 * choice and "ok" is fine, so neither has copy; "unknown" is transient.
 */
export const ADBLOCK_WARNINGS = {
  missing: "uBlock Origin is not installed. Ads may load; tracking protection is still on.",
  broken: "uBlock Origin is not running. Ads may load; tracking protection is still on.",
  "private-off": "uBlock Origin is on, but not in private windows.",
  unknown: "Could not check whether ads are being blocked. Aki will try again.",
};

// ----------------------------------------------- ad-block shield + panel (design)
//
// Pure view model for the address-field shield and its panel
// (docs/upgrade/design/features/adblock.html). The health state machine above
// owns whether ads are being blocked; this layer only turns that — plus the
// per-site pause flag and the stale-lists flag — into the five panel states
// and the exact words from docs/upgrade/design/strings-rc1.md section 2.
//
// Honesty (strings-rc1 house rules): the per-page count is uBlock Origin's own.
// When Aki cannot read it (blocked === null) the number is hidden, never
// estimated and never shown as 0-blocked-so-clean. The same goes for the
// 7-day figure and the filter-list time: a row is dropped when its value is
// null rather than invented.

/** The five panel states, chosen from the health check + two extra flags. */
export function adblockPanelState(health, { paused = false, listsStale = false } = {}) {
  const s = health && health.state;
  // A fault wins over everything: if the blocker is not installed or not
  // running, nothing is being blocked, so pause/stale do not apply.
  if (s === "missing" || s === "broken") {
    return "not-running";
  }
  if (s === "off") {
    return "turned-off";
  }
  if (s === "unknown") {
    // Transient read failure: do not claim "on" (which would imply a clean
    // page we have not confirmed) nor "not running" (a fault we have not seen).
    return "unknown";
  }
  // From here health is "ok" or "private-off": the blocker is running.
  if (paused) {
    return "paused";
  }
  if (listsStale) {
    return "lists-stale";
  }
  return "on";
}

function requestsBlockedLine(n) {
  return (n === 1 ? "1 request" : `${n} requests`) + " blocked on this page by uBlock Origin";
}

/**
 * Full view model for the shield button and the panel.
 *
 * @param {object} input
 *   health        {state,...} from adblockHealth/readHealth
 *   host          current site host (plain text)
 *   paused        true if the user paused uBO on this site (build-read; default false)
 *   listsStale    true if the filter lists are out of date (build-read; default false)
 *   blocked        per-page blocked count, or null when Aki cannot read it
 *   trackers7d     tracking-protection 7-day count, or null
 *   filterUpdated  preformatted "today, 08:14"-style time, or null
 *   staleDays      whole days since the last filter update (for lists-stale), or null
 *   privateWindows true if uBO is allowed in private windows
 *   fmt            number formatter for grouped figures (default String)
 */
export function adblockView(input = {}) {
  const {
    health = { state: "unknown" },
    host = "",
    paused = false,
    listsStale = false,
    blocked = null,
    trackers7d = null,
    filterUpdated = null,
    staleDays = null,
    privateWindows = false,
    fmt = String,
  } = input;

  const state = adblockPanelState(health, { paused, listsStale });
  const running = state === "on" || state === "paused" || state === "lists-stale";
  const hasCount = Number.isFinite(blocked);

  // Shield glyph + label. "filled" (Dawn fill) only when running and the page
  // had something blocked; the count rides along only when readable.
  const shield = { state, filled: state === "on" && hasCount && blocked > 0, count: hasCount ? blocked : null };
  if (state === "paused") {
    shield.label = "Ad blocking is paused on this site.";
  } else if (state === "on" || state === "lists-stale") {
    shield.label = hasCount
      ? `Ad blocking is on. uBlock Origin blocked ${blocked} requests on this page.`
      : "Ad blocking is on.";
  } else if (state === "turned-off") {
    shield.label = "Ad blocking is off.";
  } else if (state === "not-running") {
    shield.label = "Ad blocking is not running.";
  } else {
    shield.label = "Ad blocking: checking.";
  }

  // Panel. Link reads "Blocker settings" while uBO runs, "Settings" otherwise.
  const link = running ? "Blocker settings" : "Settings";
  const rows = [];
  let header;
  let body;
  let button;

  switch (state) {
    case "on":
    case "unknown": {
      header = "Ad blocking is on";
      body = hasCount ? requestsBlockedLine(blocked) : null;
      if (Number.isFinite(trackers7d)) {
        rows.push(["Trackers stopped, last 7 days", fmt(trackers7d)]);
      }
      if (filterUpdated) {
        rows.push(["Filter lists", `Updated ${filterUpdated}`]);
      }
      // Only claim private-window cover when it is really granted; never claim
      // "Included" when it is not (no designer string for "not included" yet).
      if (privateWindows) {
        rows.push(["Private windows", "Included"]);
      }
      button = "Pause on this site";
      break;
    }
    case "paused":
      header = `Paused on ${host}`;
      body = "Ads and trackers can load on this site until you resume.";
      rows.push(["Other sites", "Still protected"]);
      button = "Resume on this site";
      break;
    case "turned-off":
      header = "Ad blocking is off";
      body = "You turned it off. Ads and trackers can load on every site. Tracking protection is still on.";
      rows.push(["Tracking protection", "Still on"]);
      button = "Turn on";
      break;
    case "lists-stale":
      header = "Filter lists are out of date";
      body = hasCount ? requestsBlockedLine(blocked) : null;
      if (Number.isFinite(staleDays)) {
        rows.push(["Last update", `${staleDays} days ago`]);
      }
      rows.push(["Blocking", "Still on, using the last good lists"]);
      button = "Update now";
      break;
    case "not-running":
    default:
      header = "uBlock Origin is not running";
      body = "Ads may load on this page. Tracking protection is still on.";
      rows.push(["Cause", "The blocker did not start"]);
      rows.push(["Tracking protection", "Still on"]);
      button = "Repair";
      break;
  }

  return { state, shield, header, body, rows, button, link };
}

// ---------------------------------------------------------------- permissions

export const EXPIRING_PERMS = ["camera", "microphone", "geo", "desktop-notification", "screen", "xr"];

/** How long a grant lasts, in ms, for the aki.privacy.permission-expiry pref. */
export function expiryMs(setting) {
  switch (setting) {
    case "visit":
      return 0; // session-only; handled with EXPIRE_SESSION
    case "hour":
      return 60 * 60 * 1000;
    case "day":
      return 24 * 60 * 60 * 1000;
    default:
      return -1; // never: leave the grant alone
  }
}

/** True when the monthly permission sweep is due. */
export function sweepDue(lastSweepMs, now, days = 30) {
  return !lastSweepMs || now - lastSweepMs >= days * 24 * 60 * 60 * 1000;
}

// ----------------------------------------------------------------------- shelf

export const SHELF_TTL_MS = 24 * 60 * 60 * 1000;
export const SHELF_MAX = 60;

/** Drop unpinned items older than a day, newest first, at most SHELF_MAX. */
export function pruneShelf(items, now) {
  return (items || [])
    .filter(it => it && (it.pinned || now - (it.t || 0) < SHELF_TTL_MS))
    .sort((a, b) => (b.t || 0) - (a.t || 0))
    .slice(0, SHELF_MAX);
}

/** Make a shelf item from dropped data. Returns null if there is nothing. */
export function shelfItem({ url, text, image, title }, now) {
  if (image) {
    return { kind: "image", data: String(image), title: String(title || "Image").slice(0, 120), t: now };
  }
  if (url && /^https?:\/\//i.test(url)) {
    return { kind: "link", url: String(url).slice(0, 4096), title: String(title || url).slice(0, 200), t: now };
  }
  const tx = String(text || "").trim();
  if (tx) {
    return { kind: "text", text: tx.slice(0, 20000), title: tx.slice(0, 80), t: now };
  }
  return null;
}

// ------------------------------------------------------------------ snapshots

/** A space snapshot from plain tab records ({url,title,pinned,scroll}). */
export function makeSnapshot(spaceId, spaceName, tabs, now, auto = false) {
  return {
    id: `${spaceId}:${now}`,
    space: spaceId,
    name: spaceName,
    t: now,
    auto,
    tabs: (tabs || [])
      .filter(t => t && /^(https?|about|file|chrome):/.test(t.url || "") && t.url !== "about:blank")
      .map(t => ({ url: t.url, title: String(t.title || "").slice(0, 200), pinned: !!t.pinned, scroll: t.scroll || null })),
  };
}

/** Keep the newest `keep` snapshots per space; auto ones never push out manual ones. */
export function pruneSnapshots(list, keep = 20) {
  const bySpace = new Map();
  for (const s of [...(list || [])].sort((a, b) => b.t - a.t)) {
    const arr = bySpace.get(s.space) || [];
    arr.push(s);
    bySpace.set(s.space, arr);
  }
  const out = [];
  for (const arr of bySpace.values()) {
    const manual = arr.filter(s => !s.auto).slice(0, keep);
    const auto = arr.filter(s => s.auto).slice(0, Math.max(0, keep - manual.length));
    out.push(...manual, ...auto);
  }
  return out.sort((a, b) => b.t - a.t);
}

/** True when the evening auto-snapshot should run (once a day after `hour`). */
export function eveningDue(lastAutoMs, now, hour = 19) {
  const d = new Date(now);
  if (d.getHours() < hour) {
    return false;
  }
  const start = new Date(d.getFullYear(), d.getMonth(), d.getDate(), hour).getTime();
  return !lastAutoMs || lastAutoMs < start;
}

// ----------------------------------------------------------------- highlights

/** A text-quote anchor for a selection: the exact text plus a little context. */
export function makeAnchor(fullText, start, end, ctx = 32) {
  const exact = fullText.slice(start, end);
  return {
    exact,
    prefix: fullText.slice(Math.max(0, start - ctx), start),
    suffix: fullText.slice(end, end + ctx),
  };
}

/**
 * Find an anchor in page text. Prefers the occurrence whose surrounding text
 * best matches prefix/suffix. Returns {start,end} or null.
 */
export function findAnchor(fullText, anchor) {
  if (!anchor || !anchor.exact) {
    return null;
  }
  let best = null;
  let bestScore = -1;
  let i = fullText.indexOf(anchor.exact);
  while (i !== -1) {
    const pre = fullText.slice(Math.max(0, i - anchor.prefix.length), i);
    const suf = fullText.slice(i + anchor.exact.length, i + anchor.exact.length + anchor.suffix.length);
    const score = commonSuffix(pre, anchor.prefix) + commonPrefix(suf, anchor.suffix);
    if (score > bestScore) {
      bestScore = score;
      best = { start: i, end: i + anchor.exact.length };
    }
    i = fullText.indexOf(anchor.exact, i + 1);
  }
  return best;
}

function commonPrefix(a, b) {
  let n = 0;
  while (n < a.length && n < b.length && a[n] === b[n]) {
    n++;
  }
  return n;
}

function commonSuffix(a, b) {
  let n = 0;
  while (n < a.length && n < b.length && a[a.length - 1 - n] === b[b.length - 1 - n]) {
    n++;
  }
  return n;
}

/** Markdown export of one page's highlights. */
export function highlightsMarkdown(page) {
  const lines = [`# ${page.title || page.url}`, "", `<${page.url}>`, ""];
  for (const h of page.items || []) {
    lines.push(`> ${h.anchor.exact.replace(/\s+/g, " ").trim()}`);
    if (h.note) {
      lines.push("", h.note.trim());
    }
    lines.push("");
  }
  return lines.join("\n");
}

/** Normalise a URL for highlight storage: no hash, no tracking params. */
export function pageKey(url) {
  try {
    const u = new URL(url);
    u.hash = "";
    for (const k of [...u.searchParams.keys()]) {
      if (/^(utm_|fbclid$|gclid$|mc_|igshid$|ref$|ref_src$)/i.test(k)) {
        u.searchParams.delete(k);
      }
    }
    return u.toString();
  } catch (e) {
    return String(url || "");
  }
}

// -------------------------------------------------------------- dark & tint

/** Relative luminance (0..1) of an [r,g,b] colour, 0..255 channels. */
export function luminance([r, g, b]) {
  const lin = c => {
    c /= 255;
    return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  };
  return 0.2126 * lin(r) + 0.7152 * lin(g) + 0.0722 * lin(b);
}

/** Parse "rgb(a)" or "#rrggbb" into [r,g,b,a]. Returns null if unknown. */
export function parseColor(s) {
  s = String(s || "").trim();
  let m = /^rgba?\(\s*([\d.]+)[,\s]+([\d.]+)[,\s]+([\d.]+)(?:[,\s/]+([\d.]+%?))?\s*\)$/i.exec(s);
  if (m) {
    let a = m[4] === undefined ? 1 : m[4].endsWith("%") ? parseFloat(m[4]) / 100 : parseFloat(m[4]);
    return [+m[1], +m[2], +m[3], a];
  }
  m = /^#([0-9a-f]{6})$/i.exec(s);
  if (m) {
    const n = parseInt(m[1], 16);
    return [(n >> 16) & 255, (n >> 8) & 255, n & 255, 1];
  }
  return null;
}

/** WCAG contrast ratio between two opaque [r,g,b] colours (>= 1). */
export function contrastRatio(a, b) {
  const la = luminance(a);
  const lb = luminance(b);
  return (Math.max(la, lb) + 0.05) / (Math.min(la, lb) + 0.05);
}

/** Mix two sRGB [r,g,b] colours bg*(1-p) + space*p, matching color-mix(in srgb). */
function mixSrgb(bg, space, p) {
  return [0, 1, 2].map(i => Math.round(bg[i] * (1 - p) + space[i] * p));
}

/**
 * Space-light wash percentage with the safety clamp (design spaces hand-off).
 *
 * The sidebar is tinted by the active space's colour: color-mix(in srgb, bg
 * `100-p`%, space `p`%). Too strong a tint can push muted/faint text under
 * 4.5:1, so this picks the largest of `start` (0.07 light / 0.06 dark), then
 * 0.03, then 0 whose wash still keeps contrastRatio(textFaint, wash) >= 4.5.
 *
 * Any unparseable or fully transparent colour yields 0 (no tint) — the tint is
 * decoration, so when in doubt it is dropped, never guessed. Returns a number
 * in [0, start]; multiply by 100 for the color-mix percentage.
 */
export function spaceLightPercent({ space, bg, textFaint, start = 0.07 } = {}) {
  const sp = parseColor(space);
  const bgc = parseColor(bg);
  const tf = parseColor(textFaint);
  if (!sp || !bgc || !tf || sp[3] === 0) {
    return 0;
  }
  for (const p of [start, 0.03]) {
    if (contrastRatio(tf, mixSrgb(bgc, sp, p)) >= 4.5) {
      return p;
    }
  }
  return 0;
}

/**
 * AA-clamp the active space colour for a thin UI accent (the rail's 3px space
 * edge). A UI component needs >= 3:1 against its background (WCAG 1.4.11
 * non-text contrast). If the space colour already clears `min` against `bg` it
 * is returned unchanged; otherwise it is mixed toward `ink` (the chrome's
 * high-contrast text colour, which contrasts `bg` by definition) in steps
 * until it clears, so a pale theme colour never leaves an invisible edge.
 * Unparseable/transparent space, or a missing bg, yields "" so CSS falls back
 * to its own default — the edge is decoration, never guessed. Returns
 * "rgb(r, g, b)".
 */
export function spaceEdgeColor({ space, bg, ink = "#000", min = 3 } = {}) {
  const sp = parseColor(space);
  const bgc = parseColor(bg);
  if (!sp || !bgc || sp[3] === 0) {
    return "";
  }
  const rgb = c => `rgb(${c[0]}, ${c[1]}, ${c[2]})`;
  if (contrastRatio(sp, bgc) >= min) {
    return rgb(sp);
  }
  const ic = parseColor(ink) || [0, 0, 0];
  for (const p of [0.3, 0.5, 0.7, 0.85, 1]) {
    const mixed = mixSrgb(sp, ic, p); // sp*(1-p) + ink*p
    if (contrastRatio(mixed, bgc) >= min) {
      return rgb(mixed);
    }
  }
  return rgb(ic);
}

/**
 * Should "Dark everywhere" darken this page? Only when the page is light and
 * does not already offer its own dark scheme.
 */
export function needsDark(bgColor, pageSupportsDark) {
  if (pageSupportsDark) {
    return false;
  }
  const c = parseColor(bgColor);
  if (!c || c[3] === 0) {
    return true; // transparent canvas = default white
  }
  return luminance(c) > 0.45;
}

/** CSS filter strength for the 0..100 darkness slider. */
export function darkFilter(strength) {
  const s = Math.min(100, Math.max(40, Number(strength) || 90)) / 100;
  return `invert(${s.toFixed(2)}) hue-rotate(180deg)`;
}

const DAWN = [
  [255, 150, 136],
  [238, 127, 192],
  [170, 125, 230],
];

/** Average colour of RGBA pixel data, skipping transparent and near-white/black pixels. */
export function averageColor(data) {
  let r = 0;
  let g = 0;
  let b = 0;
  let n = 0;
  for (let i = 0; i + 3 < data.length; i += 4) {
    if (data[i + 3] < 128) {
      continue;
    }
    const mx = Math.max(data[i], data[i + 1], data[i + 2]);
    const mn = Math.min(data[i], data[i + 1], data[i + 2]);
    if (mx > 240 && mn > 240) {
      continue;
    }
    if (mx < 20) {
      continue;
    }
    r += data[i];
    g += data[i + 1];
    b += data[i + 2];
    n++;
  }
  return n ? [Math.round(r / n), Math.round(g / n), Math.round(b / n)] : null;
}

/** Blend a site colour 60/40 toward the nearest dawn stop; null → middle stop. */
export function siteTint(rgb) {
  if (!rgb) {
    return DAWN[1].slice();
  }
  let near = DAWN[0];
  let d = Infinity;
  for (const s of DAWN) {
    const dd = (s[0] - rgb[0]) ** 2 + (s[1] - rgb[1]) ** 2 + (s[2] - rgb[2]) ** 2;
    if (dd < d) {
      d = dd;
      near = s;
    }
  }
  return rgb.map((c, i) => Math.round(c * 0.6 + near[i] * 0.4));
}

// ------------------------------------------------------------ link unwrapping

const REDIRECTORS = [
  [/^(www\.)?google\.[a-z.]+$/, /^\/url$/, ["q", "url"]],
  [/^l\.facebook\.com$|^lm\.facebook\.com$/, /^\/l\.php$/, ["u"]],
  [/^l\.instagram\.com$/, /^\/$/, ["u"]],
  [/^out\.reddit\.com$/, /^\//, ["url"]],
  [/^(www\.)?youtube\.com$/, /^\/redirect$/, ["q"]],
  [/^(www\.)?linkedin\.com$/, /^\/redir\/redirect$/, ["url"]],
  [/^slack-redir\.net$/, /^\/link$/, ["url"]],
  [/^(www\.)?bing\.com$/, /^\/ck\/a$/, []],
];

/**
 * If `href` is a known redirect hop or a Google AMP page, return the real
 * destination (http/https only); otherwise null.
 */
export function unwrapLink(href) {
  let u;
  try {
    u = new URL(href);
  } catch (e) {
    return null;
  }
  const host = u.hostname;
  const amp = /^(www\.)?google\.[a-z.]+$/.test(host) && /^\/amp\/s\/(.+)$/.exec(u.pathname);
  if (amp) {
    return safeHttp("https://" + amp[1]);
  }
  for (const [h, p, keys] of REDIRECTORS) {
    if (h.test(host) && p.test(u.pathname)) {
      for (const k of keys) {
        const v = u.searchParams.get(k);
        if (v) {
          return safeHttp(v);
        }
      }
    }
  }
  return null;
}

function safeHttp(s) {
  try {
    const u = new URL(s);
    return /^https?:$/.test(u.protocol) ? u.toString() : null;
  } catch (e) {
    return null;
  }
}
