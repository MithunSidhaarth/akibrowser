/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at http://mozilla.org/MPL/2.0/. */

/**
 * The Rail's behaviour; its look is in aki-rail.css, and the folded
 * (spaces-only) content geometry is in aki-rail-columns.css (Dev 3). Parts:
 *
 *  - Fold controller. Aki owns the fold *per window*. Zen's own collapse is a
 *    single global pref, so in rail mode we HOLD Zen expanded and fold this
 *    window ourselves by setting #main-window[aki-rail-folded="true"]. The
 *    CSS (ours + Dev 3's) renders the rail off that one attribute. The fold
 *    state is: a remembered manual choice if the user has made one, else the
 *    1440px breakpoint. Folding/unfolding is an instant commit here; the
 *    Step Aside plate motion animates it (still to come).
 *
 *  - Rail-owned sidebar toggle (#aki-rail-toggle). A plain button Aki injects
 *    and owns, outside CustomizableUI, so a corrupted toolbar-customization
 *    state can't hide it (unlike Zen's removable #zen-expand-sidebar-button —
 *    the v1.2 top-menu failure mode). It drives the fold controller.
 *
 *  - Dawn load line. A 2px line across the top of a page while its tab loads.
 *    This file only sets [aki-load] on the tab's .browserStack from the tab's
 *    busy attribute; the line itself is CSS (.browserStack::before).
 *
 * Contract for Dev 3's aki-rail-columns.css: react to
 * #main-window[aki-rail-folded="true"]; the window is otherwise held expanded.
 *
 * Off unless aki.v2.rail is true. STATUS: needs a build to verify.
 */

const PREF = "aki.v2.rail";
const FOLD_PREF = "aki.v2.rail.fold"; // 0 = auto (1440 breakpoint), 1 = folded, 2 = expanded
const BREAKPOINT = "(max-width: 1439px)";
const SVGNS = "http://www.w3.org/2000/svg";
const TOGGLE_ID = "aki-rail-toggle";

// Step Aside plate motion timings (spec: v2-rail.html "The page steps back").
const OPEN = { ms: 360, ease: "cubic-bezier(.16, 1, .3, 1)" };
const CLOSE = { ms: 220, ease: "cubic-bezier(.7, 0, .84, 0)" };

export function initRail(U) {
  setupLoadLine(U);
  const fold = setupFold(U);
  setupToggle(U, fold);
  setupPlate(U, fold);
}

// --- Fold controller -------------------------------------------------------

function setupFold(U) {
  const { win, doc } = U;
  const root = doc.getElementById?.("main-window") || doc.documentElement;
  if (!win.matchMedia || !root || !root.setAttribute) {
    return null; // not a real browser window (or a test harness without one)
  }
  const mql = win.matchMedia(BREAKPOINT);
  const subs = [];

  // The manual fold choice is per WINDOW (null = follow the breakpoint), so
  // folding one window never reaches another. FOLD_PREF only seeds a new
  // window's default and persists the last choice across restarts; it is NOT
  // observed here — observing it is what used to fold every open window at
  // once (F2).
  const seed = U.pref(FOLD_PREF, 0);
  let manual = seed === 1 || seed === 2 ? seed : null;

  const railOn = () => U.pref(PREF, false);
  const isFolded = () => {
    if (manual !== null) {
      return manual === 1; // 1 = folded, 2 = expanded
    }
    return mql.matches; // auto: the 1440px breakpoint
  };

  function apply() {
    if (railOn() && isFolded()) {
      root.setAttribute("aki-rail-folded", "true");
    } else {
      root.removeAttribute("aki-rail-folded");
    }
    for (const fn of subs) {
      fn();
    }
  }

  // Keep Zen's sidebar expanded while the rail is on, so there is one known
  // baseline (expanded) that the folded CSS overrides down to the 56px rail.
  function holdExpanded() {
    if (railOn() && !U.pref("zen.view.sidebar-expanded", true)) {
      U.setPref("zen.view.sidebar-expanded", true);
    }
  }

  let animator = null;
  function toggle() {
    // Flip to the opposite of what is shown now. commit() records the choice
    // for THIS window, persists it as the remembered new-window default, and
    // applies it here; an animator, if set, plays the Step Aside motion around
    // that commit and must call it exactly once.
    const next = isFolded() ? 2 : 1; // folded now -> expand (2); else fold (1)
    const commit = () => {
      manual = next;
      U.setPref(FOLD_PREF, next); // persist only; not observed (per-window fold)
      apply();
    };
    if (animator) {
      animator(next === 1, commit); // true = folding
    } else {
      commit();
    }
  }

  mql.addEventListener("change", apply);
  U.watchPref(PREF, () => {
    holdExpanded();
    apply();
  });
  U.watchPref("zen.view.sidebar-expanded", holdExpanded);
  holdExpanded();
  apply();

  return {
    toggle,
    isFolded,
    subscribe: fn => subs.push(fn),
    setAnimator: fn => {
      animator = fn;
    },
  };
}

// --- Rail-owned sidebar toggle ---------------------------------------------

function setAttrs(el, attrs) {
  for (const [k, v] of Object.entries(attrs)) {
    el.setAttribute(k, v);
  }
}

/** One "sidebar panel" glyph for both states: a rounded rect with a left
 *  column divider. 18px, 1.5 stroke, currentColor so CSS colours it. Built as
 *  DOM (not innerHTML) so nothing is parsed from a string. */
function sidebarGlyph(doc) {
  const svg = doc.createElementNS(SVGNS, "svg");
  setAttrs(svg, {
    viewBox: "0 0 24 24",
    width: "18",
    height: "18",
    fill: "none",
    stroke: "currentColor",
    "stroke-width": "1.5",
    "stroke-linecap": "round",
    "stroke-linejoin": "round",
    "aria-hidden": "true",
  });
  const rect = doc.createElementNS(SVGNS, "rect");
  setAttrs(rect, { x: "3", y: "4", width: "18", height: "16", rx: "2" });
  const line = doc.createElementNS(SVGNS, "line");
  setAttrs(line, { x1: "7.5", y1: "4", x2: "7.5", y2: "20" });
  svg.append(rect, line);
  return svg;
}

function labelFor(expanded) {
  return expanded ? "Fold sidebar" : "Open sidebar";
}

// Expanded means the sidebar is open (not a rail). With the fold controller
// that is !folded; without one, fall back to Zen's own expanded attribute.
function isExpanded(doc, fold) {
  return fold ? !fold.isFolded() : doc.documentElement.hasAttribute("zen-sidebar-expanded");
}

function syncToggleState(doc, fold) {
  const btn = doc.getElementById(TOGGLE_ID);
  if (!btn) {
    return;
  }
  const expanded = isExpanded(doc, fold);
  const label = labelFor(expanded);
  btn.setAttribute("aria-expanded", expanded ? "true" : "false");
  btn.setAttribute("aria-label", label);
  btn.setAttribute("title", label);
}

function makeToggle(U, foot, fold) {
  const { doc } = U;
  if (doc.getElementById(TOGGLE_ID)) {
    return;
  }
  const btn = U.h("button", "aki-rail-toggle", { id: TOGGLE_ID, type: "button" });
  btn.appendChild(sidebarGlyph(doc));
  btn.addEventListener("click", () => {
    // Flip the label now for the instant (<50ms) answer, then fold.
    const willExpand = !isExpanded(doc, fold);
    btn.setAttribute("aria-expanded", willExpand ? "true" : "false");
    btn.setAttribute("aria-label", labelFor(willExpand));
    if (fold) {
      fold.toggle();
    } else {
      // No per-window controller (e.g. a popup window): use Zen's own command.
      doc.getElementById("cmd_zenToggleSidebar")?.doCommand();
    }
  });
  // First child: the toggle sits at the top of the rail stack, above spaces.
  foot.prepend(btn);
  syncToggleState(doc, fold);
}

function removeToggle(doc) {
  doc.getElementById(TOGGLE_ID)?.remove();
}

function setupToggle(U, fold) {
  const { doc } = U;
  const foot = doc.getElementById?.("zen-sidebar-foot-buttons");
  if (!foot) {
    return; // no rail chrome in this window (or a test harness)
  }
  const sync = () => (U.pref(PREF, false) ? makeToggle(U, foot, fold) : removeToggle(doc));
  sync();
  U.watchPref(PREF, sync);
  // Keep the label and aria-expanded in step as the fold state changes.
  if (fold) {
    fold.subscribe(() => syncToggleState(doc, fold));
  } else {
    U.watchPref("zen.view.sidebar-expanded", () => syncToggleState(doc, fold));
  }
}

// --- Dawn load line --------------------------------------------------------

function setupLoadLine(U) {
  const { win, doc } = U;
  const tabs = win.gBrowser.tabContainer;
  let on = false;

  function update(tab) {
    const stack = tab.linkedBrowser?.closest(".browserStack");
    if (!stack) {
      return;
    }
    if (!tab.hasAttribute("busy")) {
      if (stack.hasAttribute("aki-load")) {
        stack.setAttribute("aki-load", "done");
      }
      return;
    }
    if (stack.getAttribute("aki-load") === "start") {
      return;
    }
    // Snap back to an empty line (invisible), then draw from zero on the next
    // frame. Check again there: a load that already ended, or a rail that was
    // turned off, must not leave a line behind.
    stack.removeAttribute("aki-load");
    win.requestAnimationFrame(() => {
      if (on && tab.hasAttribute("busy")) {
        stack.setAttribute("aki-load", "start");
      }
    });
  }

  const onTabAttr = e => {
    if (e.detail?.changed?.includes("busy")) {
      update(e.target);
    }
  };

  // Listen only while the rail is on. Turning it off clears every line, so
  // turning it back on never shows one left over from an old load.
  function sync() {
    on = U.pref(PREF, false);
    if (on) {
      tabs.addEventListener("TabAttrModified", onTabAttr);
      return;
    }
    tabs.removeEventListener("TabAttrModified", onTabAttr);
    for (const stack of doc.querySelectorAll(".browserStack[aki-load]")) {
      stack.removeAttribute("aki-load");
    }
  }
  sync();
  U.watchPref(PREF, sync);
}

// --- Step Aside plate motion -----------------------------------------------
// When the sidebar folds/unfolds, its right edge moves by the plate width, so
// the page reflows with its right edge fixed. A narrower page rewraps, and no
// transform morphs one wrapped layout into another, so we commit the new
// layout once, hidden under a frozen snapshot of the page (the "still"), then
// dissolve the still into the live page at rest. Three tiers, each a safe
// fall-back of the one above:
//   1. snapshot still  the full Step Aside (needs drawSnapshot + a plain tab)
//   2. raised panel    the plate slides over the page, one visible reflow
//   3. instant commit  reduced motion, no plate, or anything above threw
// The commit always runs exactly once, so a failure costs only the animation,
// never the fold. STATUS: the motion needs a build to verify (compositor
// frames, snapshot timing — see v2-rail.html's build gates); the fall-backs
// make it safe to ship with aki.v2.rail OFF meanwhile.

function reducedMotion(win) {
  try {
    return win.matchMedia("(prefers-reduced-motion: reduce)").matches;
  } catch (e) {
    return true; // if we can't tell, don't animate
  }
}

function cssPx(win, el, name, fallbackPx) {
  const v = parseFloat(win.getComputedStyle(el).getPropertyValue(name));
  return Number.isFinite(v) ? v : fallbackPx;
}

// The snapshot still needs a plain content tab: no split view, no Glance, and
// a live window global to capture from.
function canCapture(win, doc) {
  const root = doc.documentElement;
  if (root.hasAttribute("zen-split-view-enabled") || doc.querySelector(".zen-glance-overlay")) {
    return false;
  }
  return !!win.gBrowser?.selectedBrowser?.browsingContext?.currentWindowGlobal;
}

function setupPlate(U, fold) {
  if (!fold) {
    return; // no per-window controller (popup window / test harness)
  }
  const { win, doc } = U;
  let running = null; // { finish() } while a motion is in flight

  fold.setAnimator((toFolded, commit) => {
    let done = false;
    const commitOnce = () => {
      if (!done) {
        done = true;
        commit();
      }
    };
    // A toggle mid-motion: jump the running one to its end (and its commit),
    // then start fresh, so the fold never rests in a half state.
    if (running) {
      try {
        running.finish();
      } catch (e) {
        /* ignore */
      }
      running = null;
    }
    const plate = doc.getElementById("zen-tabs-wrapper");
    const card = win.gBrowser?.selectedBrowser?.closest?.(".browserSidebarContainer");
    if (reducedMotion(win) || !plate || !card) {
      commitOnce(); // tier 3
      return;
    }
    const onEnd = () => (running = null);
    try {
      running = canCapture(win, doc)
        ? stepAside(U, toFolded, commitOnce, plate, card, onEnd) // tier 1
        : raisedPanel(U, toFolded, commitOnce, plate, onEnd); // tier 2
    } catch (e) {
      console.error("AkiV2 rail: Step Aside failed; instant commit", e);
      commitOnce();
      running = null;
    }
  });
}

// Tier 2: commit first, then slide the plate in/out over the page. One reflow
// frame (accepted). Compositor-only (transform).
function raisedPanel(U, toFolded, commitOnce, plate, onEnd) {
  const { doc } = U;
  const t = toFolded ? CLOSE : OPEN;
  doc.documentElement.setAttribute("aki-rail-animating", toFolded ? "close" : "open");
  commitOnce(); // the page reflows once, now, under the sliding plate
  const anim = plate.animate(
    [
      { transform: `translateX(${toFolded ? 0 : -100}%)` },
      { transform: `translateX(${toFolded ? -100 : 0}%)` },
    ],
    { duration: t.ms, easing: t.ease, fill: "both" }
  );
  const cleanup = () => {
    try {
      anim.cancel();
    } catch (e) {
      /* ignore */
    }
    doc.documentElement.removeAttribute("aki-rail-animating");
    onEnd();
  };
  anim.finished.then(cleanup, cleanup);
  return {
    finish: () => {
      try {
        anim.finish();
      } catch (e) {
        /* ignore */
      }
      cleanup();
    },
  };
}

// Tier 1: the full Step Aside. Capture the live page, commit the reflowed
// layout hidden under the still (live at opacity .001 so it keeps painting),
// slide the plate + still, then dissolve the still into the live page once.
function stepAside(U, toFolded, commitOnce, plate, card, onEnd) {
  const { win, doc } = U;
  const t = toFolded ? CLOSE : OPEN;
  const W = Math.round(plate.getBoundingClientRect().width) || cssPx(win, doc.documentElement, "--aki-plate-w", 180);
  const dir = toFolded ? -1 : 1; // the plate leaves (-) or arrives (+)
  const anims = [];
  let stage = null;
  let aborted = false;

  const cleanup = () => {
    for (const a of anims) {
      try {
        a.cancel();
      } catch (e) {
        /* ignore */
      }
    }
    if (stage) {
      stage.remove();
    }
    card.style.removeProperty("opacity");
    doc.documentElement.removeAttribute("aki-rail-animating");
    onEnd();
  };

  (async () => {
    try {
      const wg = win.gBrowser.selectedBrowser.browsingContext.currentWindowGlobal;
      const dpr = Math.min(win.devicePixelRatio || 1, 2);
      const bitmap = await wg.drawSnapshot(null, dpr, "rgb(255,255,255)");
      if (aborted) {
        bitmap.close();
        return;
      }
      // Freeze the page into a zero-copy canvas over the card (no PNG
      // round-trip). Read the size before the transfer: the bitmap detaches.
      const rect = card.getBoundingClientRect();
      stage = U.h("canvas", "aki-rail-still");
      stage.width = bitmap.width;
      stage.height = bitmap.height;
      stage.getContext("bitmaprenderer").transferFromImageBitmap(bitmap);
      stage.style.cssText = `left:${rect.left}px; top:${rect.top}px; width:${rect.width}px; height:${rect.height}px;`;
      // Next sibling of #tabbrowser-tabbox: above the card, below the plate,
      // not clipped to the content column (the commit resizes the tabbox).
      const tabbox = doc.getElementById("tabbrowser-tabbox");
      const host = tabbox?.parentNode || card.parentNode;
      host.insertBefore(stage, tabbox ? tabbox.nextSibling : null);

      doc.documentElement.setAttribute("aki-rail-animating", toFolded ? "close" : "open");
      // Commit now, hidden: the live page stays at .001 so it keeps painting
      // and reflows, covered by the still until the dissolve.
      card.style.opacity = "0.001";
      commitOnce();

      anims.push(
        plate.animate(
          [{ transform: `translateX(${toFolded ? 0 : -100}%)` }, { transform: `translateX(${toFolded ? -100 : 0}%)` }],
          { duration: t.ms, easing: t.ease, fill: "both" }
        )
      );
      // The still slides half the edge travel so centred content lands where
      // the reflow puts it.
      anims.push(
        stage.animate([{ transform: "translateX(0)" }, { transform: `translateX(${(-dir * W) / 2}px)` }], {
          duration: t.ms,
          easing: t.ease,
          fill: "both",
        })
      );
      if (!toFolded) {
        // Open only: a shallow settle on the still, never on the live page.
        anims.push(
          stage.animate([{ scale: "1" }, { scale: ".985", offset: 0.5 }, { scale: "1" }], {
            duration: t.ms,
            easing: "linear",
            fill: "both",
          })
        );
      }
      // Reveal the live page under the still, then dissolve the still once.
      const revealAt = toFolded ? 0.55 : 0.61; // ~120ms close / ~220ms open
      anims.push(
        card.animate([{ opacity: 0.001 }, { opacity: 0.001, offset: revealAt }, { opacity: 1 }], {
          duration: t.ms,
          fill: "both",
        })
      );
      anims.push(
        stage.animate([{ opacity: 1, offset: revealAt }, { opacity: 0 }], {
          duration: t.ms,
          easing: "linear",
          fill: "both",
        })
      );
      await Promise.all(anims.map(a => a.finished)).catch(() => {});
    } catch (e) {
      console.error("AkiV2 rail: still capture/animate failed; committing", e);
      commitOnce(); // never leave the fold half-done
    } finally {
      if (!aborted) {
        cleanup();
      }
    }
  })();

  return {
    finish: () => {
      aborted = true;
      commitOnce();
      for (const a of anims) {
        try {
          a.finish();
        } catch (e) {
          /* ignore */
        }
      }
      cleanup();
    },
  };
}
