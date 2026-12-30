/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at http://mozilla.org/MPL/2.0/. */

/**
 * Aki launch animation: easing + choreography. Pure data and functions, no
 * browser globals, so tools/aki/tests can unit-test them.
 *
 * Built from the user's two motion kits:
 *
 *  - motionspec (github.com/MithunSidhaarth/motionspec, MIT): the easing set
 *    below is a straight port of motionspec/ease.py (spring, out_expo,
 *    in_out_expo, out_back, bezier, prog, stagger, punch, drift), and the
 *    reveal follows its `endcard` scene: glow, logo on a damped spring,
 *    name fading in after it, one sonar ring keeping the finished card alive.
 *    Its quality rubric sets the timing rules: first motion within 0.6 s,
 *    no still stretch over 1.2 s.
 *  - Dawn Line (the "AKI SETUP" installer kit): its colours
 *    (#FF9688 → #EE7FC0 → #AA7DE6 on #FCFBFD), its 600 / -0.04em display
 *    type and its sweep curve cubic-bezier(.6,0,.2,1), used here for the
 *    arc draw and the light sheen.
 *
 * Every easing is turned into a CSS linear() string so the Web Animations
 * API can run it on the compositor; no requestAnimationFrame loop.
 */

// ---- easing (port of motionspec/ease.py) --------------------------------

export const clamp = (x, a = 0, b = 1) => (x < a ? a : x > b ? b : x);

/** Progress of a window that starts at t0 and lasts dur, clamped to [0,1]. */
export function prog(t, t0, dur) {
  return dur > 0 ? clamp((t - t0) / dur) : Number(t >= t0);
}

export const linear = x => x;
export const outCubic = x => 1 - (1 - x) ** 3;
export const inOutCubic = x =>
  x < 0.5 ? 4 * x ** 3 : 1 - (-2 * x + 2) ** 3 / 2;
export const outExpo = x => (x >= 1 ? 1 : 1 - 2 ** (-10 * x));
export function inOutExpo(x) {
  if (x <= 0) return 0;
  if (x >= 1) return 1;
  return x < 0.5 ? 2 ** (20 * x - 10) / 2 : (2 - 2 ** (-20 * x + 10)) / 2;
}
export function outBack(x, s = 1.7) {
  x -= 1;
  return 1 + (s + 1) * x ** 3 + s * x ** 2;
}

/**
 * Damped spring step response sampled at x in [0,1]. Starts at 0, settles
 * to 1; lower zeta = more bounce. Same maths as motionspec's spring().
 */
export function spring(x, zeta = 0.55, cycles = 2.5) {
  if (x <= 0) return 0;
  if (x >= 1) return 1;
  const w = 2 * Math.PI * cycles;
  const d = Math.sqrt(Math.max(1e-6, 1 - zeta * zeta));
  const decay = Math.exp(-zeta * w * x * 0.5);
  return (
    1 -
    decay *
      (Math.cos(d * w * x * 0.5) + (zeta / d) * Math.sin(d * w * x * 0.5))
  );
}

/** CSS / After Effects style cubic-bezier. Returns f(x). */
export function bezier(x1, y1, x2, y2) {
  return x => {
    if (x <= 0) return 0;
    if (x >= 1) return 1;
    let lo = 0;
    let hi = 1;
    for (let i = 0; i < 24; i++) {
      const m = (lo + hi) / 2;
      const bx =
        3 * (1 - m) ** 2 * m * x1 + 3 * (1 - m) * m ** 2 * x2 + m ** 3;
      if (bx < x) lo = m;
      else hi = m;
    }
    const m = (lo + hi) / 2;
    return 3 * (1 - m) ** 2 * m * y1 + 3 * (1 - m) * m ** 2 * y2 + m ** 3;
  };
}

/** Dawn Line's sweep curve. */
export const dawnSweep = bezier(0.6, 0, 0.2, 1);

/** Scale multiplier for a short pulse: 1 -> 1+amount -> 1 (motionspec punch). */
export const punch = (k, amount = 0.06) =>
  k > 0 && k < 1 ? 1 + amount * Math.sin(k * Math.PI) : 1;

export const EASINGS = {
  linear,
  outCubic,
  inOutCubic,
  outExpo,
  inOutExpo,
  outBack: x => outBack(x),
  dawnSweep,
  // The mark lands on a soft spring: one small overshoot, then still.
  markSpring: x => spring(x, 0.62, 2),
  // The stem has a touch more bounce, like it is set down.
  stemSpring: x => spring(x, 0.5, 2.5),
  // The window settling in behind the mark: critically calm.
  settle: x => spring(x, 0.85, 1.6),
  punch: x => punch(x, 0.05),
};

/**
 * Turn an easing function into a CSS linear() easing string so the Web
 * Animations API can run motionspec's curves natively. `samples` points
 * (inclusive of both ends) are enough for a smooth spring at 60 fps.
 */
export function toCssLinear(fn, samples = 40) {
  const n = Math.max(2, Math.floor(samples));
  const pts = [];
  for (let i = 0; i < n; i++) {
    const v = fn(i / (n - 1));
    pts.push(String(Math.round(v * 10000) / 10000));
  }
  return `linear(${pts.join(", ")})`;
}

// ---- the mark ------------------------------------------------------------

/**
 * The Aki brand mark (docs/upgrade/design/site/assets/aki-mark.svg, 128x128
 * box): a ring (a full circle, r=26 centred at 60.25,64) and a vertical stem
 * at x=93.75 — the simplified "a". `len` is each stroke's length, used to draw
 * it with stroke-dasharray; see markPathLengths(). The ring is written as two
 * half-arcs so a single stroke-dashoffset reveals the whole circle. The stroke
 * weight, the gradient and the geometry are a straight port of that SVG.
 * `outer` is the ring, kept under that name so the draw choreography and the
 * sheen mask are unchanged (and so it never collides with the sonar `ring`
 * halo element in the player).
 */
export const MARK = {
  viewBox: "0 0 128 128",
  stroke: 15,
  gradient: ["#FF9E7A", "#FF7EB0", "#8D7BFF"],
  paths: {
    outer: "M 34.25 64 a 26 26 0 1 0 52 0 a 26 26 0 1 0 -52 0",
    stem: "M 93.75 38 L 93.75 90",
  },
};

/** Length of an SVG elliptical arc with equal radii from p0 to p1. */
export function arcLength(r, p0, p1, largeArc) {
  const chord = Math.hypot(p1[0] - p0[0], p1[1] - p0[1]);
  let theta = 2 * Math.asin(clamp(chord / (2 * r), 0, 1));
  if (largeArc) theta = 2 * Math.PI - theta;
  return r * theta;
}

export function markPathLengths() {
  return {
    outer: 2 * Math.PI * 26, // the full ring's circumference
    stem: 90 - 38,
  };
}

// ---- choreography ----------------------------------------------------------

/**
 * Seconds. INTRO plays as soon as the window exists; the browser is
 * revealed (EXIT) once it is ready and the intro has finished, or at
 * MAX_WAIT at the latest so a slow session restore never holds the user.
 */
export const TIMING = {
  // Never hold the window longer than 1.2 s (2026-12-20 cut list): the intro
  // is played faster to fit, and a slow start no longer extends it.
  introEnd: 1.2,
  maxWait: 1.2,
  exit: 0.7,
  reducedHold: 0.45,
  reducedExit: 0.25,
};

/**
 * The intro as a list of tracks. Each track names a part of the overlay
 * (see AkiLaunchPlayer), its keyframes, when it starts, how long it runs
 * and which easing. Kept as data so tests can check the rubric.
 */
export function introTracks(lengths = markPathLengths()) {
  const L = lengths;
  const t = [
    // Dawn glow blooms behind the mark (motionspec endcard: glow first).
    {
      part: "glow",
      start: 0.0,
      dur: 0.95,
      ease: "outExpo",
      keyframes: [
        { opacity: 0, transform: "scale(0.55)" },
        { opacity: 1, transform: "scale(1)" },
      ],
    },
    // The mark arrives on a spring (endcard: logo on spring(prog(t,.1,.9))).
    {
      part: "mark",
      start: 0.08,
      dur: 0.95,
      ease: "markSpring",
      keyframes: [
        { transform: "scale(0.86)" },
        { transform: "scale(1)" },
      ],
    },
    {
      part: "mark",
      start: 0.08,
      dur: 0.3,
      ease: "outCubic",
      keyframes: [{ opacity: 0 }, { opacity: 1 }],
    },
    // The ring draws like the sun coming up (Dawn Line sweep curve).
    {
      part: "outer",
      start: 0.12,
      dur: 0.9,
      ease: "dawnSweep",
      keyframes: [
        { strokeDashoffset: `${L.outer}` },
        { strokeDashoffset: "0" },
      ],
    },
    // Stem is set down last, with a little spring.
    {
      part: "stem",
      start: 0.7,
      dur: 0.55,
      ease: "stemSpring",
      keyframes: [
        { strokeDashoffset: `${L.stem}`, opacity: 0.2 },
        { strokeDashoffset: "0", opacity: 1 },
      ],
    },
    // The settle beat: one soft punch as the mark completes.
    {
      part: "mark-punch",
      start: 1.02,
      dur: 0.34,
      ease: "linear",
      keyframes: [
        { transform: "scale(1)" },
        { transform: "scale(1.045)", offset: 0.45, easing: "ease-out" },
        { transform: "scale(1)" },
      ],
    },
    // A light sheen sweeps across the finished mark (Dawn Line sweep).
    {
      part: "sheen",
      start: 1.04,
      dur: 0.62,
      ease: "dawnSweep",
      keyframes: [
        { transform: "translateX(-120px)" },
        { transform: "translateX(150px)" },
      ],
    },
    // One sonar ring (endcard keeps a finished card alive with these).
    {
      part: "ring",
      start: 1.06,
      dur: 1.1,
      ease: "outCubic",
      keyframes: [
        { opacity: 0, transform: "scale(0.7)" },
        { opacity: 0.38, transform: "scale(0.78)", offset: 0.06 },
        { opacity: 0, transform: "scale(2.1)" },
      ],
    },
  ];
  // Wordmark letters: motionspec stagger(start, step, dur, out_cubic),
  // lifting out of a blur (Apple's text-in).
  ["a", "k", "i"].forEach((ch, i) => {
    t.push({
      part: `letter-${i}`,
      start: 0.78 + i * 0.07,
      dur: 0.62,
      ease: "outCubic",
      keyframes: [
        { opacity: 0, transform: "translateY(14px)", filter: "blur(8px)" },
        { opacity: 1, transform: "translateY(0)", filter: "blur(0px)" },
      ],
    });
  });
  return t;
}

/** The hand-off: mark lifts away, the window settles in behind it. */
export function exitTracks() {
  return [
    {
      part: "stage",
      start: 0,
      dur: 0.4,
      ease: "inOutCubic",
      keyframes: [
        { opacity: 1, transform: "scale(1)", filter: "blur(0px)" },
        { opacity: 0, transform: "scale(0.92)", filter: "blur(6px)" },
      ],
    },
    {
      part: "veil",
      start: 0.14,
      dur: 0.5,
      ease: "outCubic",
      keyframes: [{ opacity: 1 }, { opacity: 0 }],
    },
    {
      part: "window",
      start: 0.1,
      dur: 0.6,
      ease: "settle",
      keyframes: [
        { transform: "scale(0.975)", opacity: 0.6 },
        { transform: "scale(1)", opacity: 1 },
      ],
    },
  ];
}

/** Reduced motion: no movement, just the finished mark and a crossfade. */
export function reducedTracks() {
  return {
    intro: [],
    exit: [
      {
        part: "veil",
        start: 0,
        dur: TIMING.reducedExit,
        ease: "linear",
        keyframes: [{ opacity: 1 }, { opacity: 0 }],
      },
    ],
  };
}

/** Playback speed that fits the authored intro into TIMING.introEnd. */
export const introSpeed = tracks => Math.max(1, tracksEnd(tracks) / TIMING.introEnd);

/** End of a list of tracks, in seconds. */
export const tracksEnd = tracks =>
  tracks.reduce((m, tr) => Math.max(m, tr.start + tr.dur), 0);

/**
 * How long to keep the overlay before the exit, given when the browser
 * reported ready (seconds since the intro started, or null if not yet).
 */
export function revealAt(readyAt, { reduced = false } = {}) {
  const min = reduced ? TIMING.reducedHold : TIMING.introEnd;
  if (readyAt == null) return TIMING.maxWait;
  return clamp(readyAt, min, TIMING.maxWait);
}

/**
 * Whether this window plays the launch animation.
 *  enabled       aki.launch.enabled
 *  everyWindow   aki.launch.every-window (otherwise first window only)
 *  firstWindow   this is the first browser window of this app session
 *  welcomePending the first-run welcome will show (it has its own intro)
 *  headless / kiosk / automation: never.
 */
export function shouldPlay({
  enabled = true,
  everyWindow = false,
  firstWindow = true,
  welcomePending = false,
  headless = false,
  kiosk = false,
  automation = false,
  popup = false,
} = {}) {
  if (!enabled || headless || kiosk || automation || popup) return false;
  if (welcomePending) return false;
  return everyWindow || firstWindow;
}
