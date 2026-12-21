/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at http://mozilla.org/MPL/2.0/. */

/**
 * Start-theme validator (W3b). Pure logic, no browser globals, so it runs the
 * same in the parent-process MCP server, in the page's read-time re-validation
 * and under node --test. Turns an untrusted proposal (from an MCP agent or a
 * hand-edited pref) into a safe, whitelisted theme object — or rejects it.
 *
 * Contract (docs/upgrade/research/v2/start-theme-validator-cases.md +
 * start-theme-mcp.md, frozen 2026-12-21):
 *   validateStartTheme(input) -> { ok, value, errors, clamped }
 *   - Out-of-range numbers are CLAMPED; unknown keys and bad enums are
 *     REJECTED outright (nothing applied).
 *   - Hex accepts either case and is stored lowercase.
 *   - A contrast-clamped accent is ok:true with its key named in `clamped`.
 *   - Never throws; the result is always ok:true or ok:false.
 *   - No value ever a URL, image, or anything with CSS/script punctuation.
 *
 * The output is built on a null-prototype object with a whitelist loop, so a
 * malicious __proto__ / constructor / prototype key cannot pollute anything.
 */

// ---- schema (data, never code) ------------------------------------------

// Shipped theme ids: Launchpad + the one calm theme. Add ids here only when a
// theme actually ships; an id not in this list is rejected.
export const THEMES = ["launchpad", "quiet"];
export const DENSITIES = ["compact", "default", "roomy"];
export const BACKGROUNDS = ["none", "paper", "graphite", "dawn-line"];
export const LAYOUTS = ["centered", "left"];
export const WIDGET_KEYS = ["clock", "spaces", "recent", "search"];

const HEX_RE = /^#[0-9a-fA-F]{6}$/;

// Named numeric fields, each { min, max, default }. Empty in v1 of the schema
// (no numeric field ships yet); clampNumber below is the frozen "clamp"
// behaviour, unit-tested directly so the decision is locked before a field
// uses it.
export const NUMBERS = Object.create(null);

export const DEFAULTS = Object.freeze({
  theme: "launchpad",
  // The Designer's AA-tuned dawn coral (tokens-chrome.css
  // --aki-accent-text-coral, light): it already passes AA on the default
  // paper background, so the default theme is a fixed point of the clamp.
  accent: "#a8411a",
  density: "default",
  background: "paper",
  layout: "centered",
  widgets: Object.freeze({ clock: true, spaces: true, recent: false, search: true }),
});

// Background preset -> the colour the accent is checked against (contrast).
// Only used to clamp the accent; never applied as a value itself.
const BG_COLOR = {
  none: "#f4f2ee",
  paper: "#f4f2ee",
  graphite: "#1b1b1f",
  "dawn-line": "#fcfbfd",
};

// Stable output key order (A7).
const ORDER = ["theme", "accent", "density", "background", "layout", "widgets"];

// Size and depth caps (R10, R11).
const MAX_BYTES = 4096;
const MAX_DEPTH = 5;
const MAX_ARRAY = 10000;
const MAX_STRING = 64;
const AA_TEXT = 4.5;

// Keys that must never be accepted as data (R9).
const FORBIDDEN_KEYS = new Set(["__proto__", "constructor", "prototype"]);

// ---- WCAG contrast (inline; same maths as docs/.../contrast.mjs) ----------

function hexToRgb(hex) {
  const h = hex.slice(1);
  return [0, 2, 4].map(i => parseInt(h.slice(i, i + 2), 16));
}
function luminance([r, g, b]) {
  const f = c => {
    const s = c / 255;
    return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
  };
  return 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(b);
}
export function contrastRatio(hexA, hexB) {
  const la = luminance(hexToRgb(hexA));
  const lb = luminance(hexToRgb(hexB));
  return (Math.max(la, lb) + 0.05) / (Math.min(la, lb) + 0.05);
}

/**
 * Nearest accent that reaches AA against `bg`: step the accent toward the
 * extreme (black on a light background, white on a dark one) until it passes,
 * or return that extreme. Deterministic, returns a lowercase #rrggbb.
 */
export function clampAccentToAA(accent, bg) {
  if (contrastRatio(accent, bg) >= AA_TEXT) {
    return accent;
  }
  const target = luminance(hexToRgb(bg)) > 0.5 ? [0, 0, 0] : [255, 255, 255];
  const from = hexToRgb(accent);
  const toHex = rgb =>
    "#" + rgb.map(c => Math.round(c).toString(16).padStart(2, "0")).join("");
  for (let t = 0.1; t <= 1.0001; t += 0.1) {
    const mixed = from.map((c, i) => c + (target[i] - c) * t);
    const hex = toHex(mixed);
    if (contrastRatio(hex, bg) >= AA_TEXT) {
      return hex;
    }
  }
  return toHex(target);
}

// ---- helpers --------------------------------------------------------------

const isPlainObject = v =>
  v !== null && typeof v === "object" && !Array.isArray(v);

/** True if any nested string/array/depth cap is exceeded. */
function tooBig(v, depth = 1) {
  if (depth > MAX_DEPTH) {
    return true;
  }
  if (typeof v === "string") {
    return v.length > MAX_STRING;
  }
  if (Array.isArray(v)) {
    return v.length > MAX_ARRAY || v.some(x => tooBig(x, depth + 1));
  }
  if (isPlainObject(v)) {
    return Object.values(v).some(x => tooBig(x, depth + 1));
  }
  return false;
}

/** The frozen numeric rule: NaN/Infinity/non-number reject; else clamp. */
export function clampNumber(value, min, max) {
  if (typeof value !== "number" || !Number.isFinite(value)) {
    return { ok: false };
  }
  return { ok: true, value: value < min ? min : value > max ? max : value };
}

function hasForbiddenKey(v, depth = 1) {
  if (depth > MAX_DEPTH) {
    return false;
  }
  // Recurse through arrays too, so a forbidden key buried inside an array
  // (e.g. [{ __proto__: {...} }]) is still caught. Unreachable today — an
  // array-typed field is rejected by the enum/size gate before the output is
  // built — but this is the prototype-pollution guard, so it stays correct
  // regardless of which fields are added later (defence in depth).
  if (Array.isArray(v)) {
    return v.some(x => hasForbiddenKey(x, depth + 1));
  }
  if (!isPlainObject(v)) {
    return false;
  }
  for (const k of Object.keys(v)) {
    if (FORBIDDEN_KEYS.has(k)) {
      return true;
    }
    if (hasForbiddenKey(v[k], depth + 1)) {
      return true;
    }
  }
  return false;
}

// ---- the validator --------------------------------------------------------

/**
 * @param {unknown} input  A parsed proposal, or a pref string (JSON) to read.
 * @returns {{ok:boolean, value:object, errors:string[], clamped:string[]}}
 *   ok:false -> value is the defaults (safe fallback), errors names the keys.
 *   ok:true  -> value is the whitelisted result, clamped names any key the
 *               validator adjusted rather than rejected (e.g. accent).
 */
export function validateStartTheme(input) {
  const defaults = () => {
    const v = Object.create(null);
    for (const k of ORDER) {
      v[k] = k === "widgets" ? { ...DEFAULTS.widgets } : DEFAULTS[k];
    }
    return v;
  };
  // Always hand back a plain-prototype object (the null-proto form is only for
  // building safely); a mixed prototype would break callers' deep comparisons.
  const toPlain = v => ({ ...v, widgets: { ...v.widgets } });
  const fail = keys => ({ ok: false, value: toPlain(defaults()), errors: keys, clamped: [] });

  // Accept a JSON string (read-time re-validation of the stored pref).
  if (typeof input === "string") {
    if (input.length > MAX_BYTES) {
      return fail(["_size"]);
    }
    try {
      input = JSON.parse(input);
    } catch {
      return fail(["_json"]);
    }
  }

  if (!isPlainObject(input)) {
    return fail(["_root"]);
  }
  // Serialised-size cap and prototype-pollution guard before we read anything.
  let serialised;
  try {
    serialised = JSON.stringify(input);
  } catch {
    return fail(["_json"]);
  }
  if (serialised.length > MAX_BYTES) {
    return fail(["_size"]);
  }
  if (hasForbiddenKey(input) || tooBig(input)) {
    return fail(hasForbiddenKey(input) ? ["_proto"] : ["_size"]);
  }

  const errors = [];
  const clamped = [];
  const out = defaults();
  const known = new Set(ORDER);

  for (const key of Object.keys(input)) {
    if (!known.has(key)) {
      errors.push(key); // unknown key: reject, never strip (R4)
    }
  }

  if ("theme" in input) {
    if (THEMES.includes(input.theme)) {
      out.theme = input.theme;
    } else {
      errors.push("theme");
    }
  }

  if ("accent" in input) {
    if (typeof input.accent === "string" && HEX_RE.test(input.accent)) {
      out.accent = input.accent.toLowerCase();
    } else {
      errors.push("accent");
    }
  }

  if ("density" in input) {
    if (DENSITIES.includes(input.density)) {
      out.density = input.density;
    } else {
      errors.push("density");
    }
  }

  if ("background" in input) {
    if (BACKGROUNDS.includes(input.background)) {
      out.background = input.background;
    } else {
      errors.push("background");
    }
  }

  if ("layout" in input) {
    if (LAYOUTS.includes(input.layout)) {
      out.layout = input.layout;
    } else {
      errors.push("layout");
    }
  }

  if ("widgets" in input) {
    const w = input.widgets;
    if (!isPlainObject(w)) {
      errors.push("widgets");
    } else {
      for (const k of Object.keys(w)) {
        if (!WIDGET_KEYS.includes(k)) {
          errors.push("widgets." + k); // unknown widget: reject
        } else if (typeof w[k] !== "boolean") {
          errors.push("widgets." + k); // boolean only
        } else {
          out.widgets[k] = w[k];
        }
      }
    }
  }

  if (errors.length) {
    return { ok: false, value: toPlain(defaults()), errors, clamped: [] };
  }
  // Contrast-clamp the EFFECTIVE accent (supplied or default) against the
  // resolved background, so the page is always readable and the result is a
  // fixed point of the validator (re-validating it changes nothing).
  const fixed = clampAccentToAA(out.accent, BG_COLOR[out.background]);
  if (fixed !== out.accent) {
    out.accent = fixed;
    clamped.push("accent");
  }
  return { ok: true, value: toPlain(out), errors: [], clamped };
}
