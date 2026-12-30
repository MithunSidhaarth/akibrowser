/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at http://mozilla.org/MPL/2.0/. */

/**
 * Aki launch animation: the overlay and the player. Plain DOM + Web
 * Animations API, no browser-chrome globals, so the same code runs in the
 * browser window (AkiLaunch.mjs) and in the standalone preview
 * (tools/aki/launch-preview.html). Styles: aki-launch.css.
 */

import {
  EASINGS,
  MARK,
  markPathLengths,
  toCssLinear,
} from "./aki-launch-motion.mjs";

const HTML = "http://www.w3.org/1999/xhtml";
const SVG = "http://www.w3.org/2000/svg";

function el(doc, ns, tag, attrs = {}, parent = null) {
  const node = doc.createElementNS(ns, tag);
  for (const [k, v] of Object.entries(attrs)) {
    node.setAttribute(k, v);
  }
  if (parent) {
    parent.appendChild(node);
  }
  return node;
}

/**
 * Build the overlay (not yet attached). Returns { root, parts } where parts
 * maps track names (see aki-launch-motion.mjs) to elements.
 */
export function createLaunchOverlay(doc, { reduced = false } = {}) {
  const L = markPathLengths();
  const parts = {};
  const root = el(doc, HTML, "div", {
    class: "aki-launch",
    role: "presentation",
    "aria-hidden": "true",
  });
  if (reduced) {
    root.setAttribute("reduced", "true");
  }
  parts.veil = root;

  const stage = el(doc, HTML, "div", { class: "aki-launch-stage" }, root);
  parts.stage = stage;

  const halo = el(doc, HTML, "div", { class: "aki-launch-halo" }, stage);
  parts.glow = el(doc, HTML, "div", { class: "aki-launch-glow" }, halo);
  parts.ring = el(doc, HTML, "div", { class: "aki-launch-ring" }, halo);

  const mark = el(doc, HTML, "div", { class: "aki-launch-mark" }, stage);
  parts.mark = mark;
  const punch = el(doc, HTML, "div", { class: "aki-launch-punch" }, mark);
  parts["mark-punch"] = punch;

  const svg = el(doc, SVG, "svg", {
    viewBox: MARK.viewBox,
    class: "aki-launch-svg",
  }, punch);
  const defs = el(doc, SVG, "defs", {}, svg);
  const grad = el(doc, SVG, "linearGradient", {
    id: "aki-launch-grad",
    // Ported from docs/upgrade/design/site/assets/aki-mark.svg.
    x1: "30",
    y1: "26",
    x2: "98",
    y2: "102",
    gradientUnits: "userSpaceOnUse",
  }, defs);
  [0, 0.55, 1].forEach((off, i) => {
    el(doc, SVG, "stop", {
      offset: String(off),
      "stop-color": MARK.gradient[i],
    }, grad);
  });
  const sheenGrad = el(doc, SVG, "linearGradient", {
    id: "aki-launch-sheen-grad",
    x1: "0",
    y1: "0",
    x2: "1",
    y2: "0",
  }, defs);
  [
    [0, 0],
    [0.5, 0.75],
    [1, 0],
  ].forEach(([off, a]) => {
    el(doc, SVG, "stop", {
      offset: String(off),
      "stop-color": "#ffffff",
      "stop-opacity": String(a),
    }, sheenGrad);
  });
  const mask = el(doc, SVG, "mask", {
    id: "aki-launch-mask",
    maskUnits: "userSpaceOnUse",
    x: "0",
    y: "0",
    width: "128",
    height: "128",
  }, defs);
  const maskG = el(doc, SVG, "g", {
    fill: "none",
    stroke: "#fff",
    "stroke-width": String(MARK.stroke),
    "stroke-linecap": "round",
    "stroke-linejoin": "round",
  }, mask);

  const strokes = el(doc, SVG, "g", {
    fill: "none",
    stroke: "url(#aki-launch-grad)",
    "stroke-width": String(MARK.stroke),
    "stroke-linecap": "round",
    "stroke-linejoin": "round",
  }, svg);
  for (const name of Object.keys(MARK.paths)) {
    const len = L[name].toFixed(2);
    const p = el(doc, SVG, "path", {
      d: MARK.paths[name],
      class: `aki-launch-${name}`,
      "stroke-dasharray": `${len} ${len}`,
      "stroke-dashoffset": reduced ? "0" : len,
    }, strokes);
    parts[name] = p;
    el(doc, SVG, "path", { d: MARK.paths[name] }, maskG);
  }
  // Clip as well as mask so the sheen can never show outside the mark's box.
  const clip = el(doc, SVG, "clipPath", { id: "aki-launch-clip" }, defs);
  el(doc, SVG, "rect", { x: "0", y: "0", width: "128", height: "128" }, clip);
  const sheenG = el(doc, SVG, "g", {
    mask: "url(#aki-launch-mask)",
    "clip-path": "url(#aki-launch-clip)",
  }, svg);
  parts.sheen = el(doc, SVG, "rect", {
    class: "aki-launch-sheen",
    x: "0",
    y: "0",
    width: "46",
    height: "128",
    fill: "url(#aki-launch-sheen-grad)",
    transform: "translate(-120 0)",
  }, sheenG);

  const word = el(doc, HTML, "div", { class: "aki-launch-word" }, stage);
  ["a", "k", "i"].forEach((ch, i) => {
    const span = el(doc, HTML, "span", { class: "aki-launch-letter" }, word);
    span.textContent = ch;
    parts[`letter-${i}`] = span;
  });

  return { root, parts };
}

const easingCache = new Map();
function cssEasing(name) {
  if (!easingCache.has(name)) {
    const fn = EASINGS[name] || EASINGS.linear;
    easingCache.set(name, toCssLinear(fn, name.endsWith("pring") ? 56 : 40));
  }
  return easingCache.get(name);
}

/**
 * Run tracks against parts. `parts` may also carry extra targets (the exit
 * uses parts.window for the browser content). Returns a promise that
 * resolves when every animation has finished (or been cancelled).
 */
export function playTracks(parts, tracks, { speed = 1 } = {}) {
  const anims = [];
  for (const tr of tracks) {
    const target = parts[tr.part];
    if (!target || typeof target.animate !== "function") {
      continue;
    }
    const opts = {
      duration: (tr.dur * 1000) / speed,
      delay: (tr.start * 1000) / speed,
      fill: tr.part === "window" ? "backwards" : "both",
    };
    let anim;
    try {
      anim = target.animate(tr.keyframes, { ...opts, easing: cssEasing(tr.ease) });
    } catch (e) {
      // Engines without CSS linear() easing: fall back to a plain curve.
      anim = target.animate(tr.keyframes, { ...opts, easing: "ease-out" });
    }
    anims.push(anim);
  }
  const done = Promise.all(
    anims.map(a => a.finished.catch(() => null))
  ).then(() => undefined);
  return {
    done,
    animations: anims,
    finish() {
      for (const a of anims) {
        try {
          a.finish();
        } catch (e) {
          // Already finished or cancelled.
        }
      }
    },
  };
}
