/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at http://mozilla.org/MPL/2.0/. */

/**
 * v2 design: four looks plus the details that go with any of them.
 *
 *  Looks (aki.design.look, Settings → Appearance → Look): crystal (light
 *  glass), orbit (deep night with one dawn glow on the active tab),
 *  hairline (toolbars fold into a 2 px dawn line until you point at them),
 *  depth (pages float as cards on a tinted space colour), or classic (v1).
 *  Styles live in aki-looks.css, keyed on :root[aki-look].
 *
 *  X1 line icons (aki.design.line-icons): one thin icon set for the main
 *     toolbar buttons, in aki-looks.css.
 *  X2 site tint (aki.design.site-tint): the sidebar takes a faint colour from
 *     the current site's icon, pulled toward the nearest dawn colour.
 *  X3 motion: one spring and three durations as CSS variables; everything
 *     stops under reduced motion.
 *  X4 sounds (aki.sounds.enabled, off by default): soft synthesised clicks
 *     for tab close, space switch and download done. No audio files.
 */

import { averageColor, siteTint, normaliseLook, soundRecipe } from "chrome://browser/content/aki/aki-v2-logic.mjs";

export function initLooks(U, bus) {
  const { win, doc } = U;
  const gBrowser = win.gBrowser;
  const root = doc.documentElement;

  const syncLook = () => root.setAttribute("aki-look", normaliseLook(U.pref("aki.design.look", "orbit")));
  const syncIcons = () => root.toggleAttribute("aki-line-icons", U.pref("aki.design.line-icons", true));
  syncLook();
  syncIcons();
  U.watchPref("aki.design.look", syncLook);
  U.watchPref("aki.design.line-icons", syncIcons);

  // --------------------------------------------------------- X2 site tint

  const tintCanvas = doc.createElementNS("http://www.w3.org/1999/xhtml", "canvas");
  tintCanvas.width = tintCanvas.height = 16;

  function tint() {
    if (!U.pref("aki.design.site-tint", true)) {
      root.style.removeProperty("--aki-site-tint");
      return;
    }
    const icon = gBrowser.selectedTab?.querySelector(".tab-icon-image");
    const src = icon?.src;
    if (!src) {
      root.style.setProperty("--aki-site-tint", `rgb(${siteTint(null).join(",")})`);
      return;
    }
    const img = new win.Image();
    img.onload = () => {
      try {
        const ctx = tintCanvas.getContext("2d", { willReadFrequently: true });
        ctx.clearRect(0, 0, 16, 16);
        ctx.drawImage(img, 0, 0, 16, 16);
        const rgb = averageColor(ctx.getImageData(0, 0, 16, 16).data);
        root.style.setProperty("--aki-site-tint", `rgb(${siteTint(rgb).join(",")})`);
      } catch (e) {
        root.style.setProperty("--aki-site-tint", `rgb(${siteTint(null).join(",")})`);
      }
    };
    img.src = src;
  }
  gBrowser.tabContainer.addEventListener("TabSelect", tint);
  gBrowser.tabContainer.addEventListener("TabAttrModified", e => {
    if (e.target === gBrowser.selectedTab && e.detail?.changed?.includes("image")) {
      tint();
    }
  });
  U.watchPref("aki.design.site-tint", tint);
  tint();

  // ------------------------------------------------------------ X4 sounds

  let ctx = null;
  function play(kind) {
    if (!U.pref("aki.sounds.enabled", false) || win.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      return;
    }
    try {
      ctx ??= new win.AudioContext();
      const [f0, ms, g, f1] = soundRecipe(kind);
      const o = ctx.createOscillator();
      const v = ctx.createGain();
      const t = ctx.currentTime;
      o.type = "sine";
      o.frequency.setValueAtTime(f0, t);
      o.frequency.exponentialRampToValueAtTime(f1, t + ms / 1000);
      v.gain.setValueAtTime(0.0001, t);
      v.gain.exponentialRampToValueAtTime(g, t + 0.01);
      v.gain.exponentialRampToValueAtTime(0.0001, t + ms / 1000);
      o.connect(v).connect(ctx.destination);
      o.start(t);
      o.stop(t + ms / 1000 + 0.02);
    } catch (e) {}
  }
  gBrowser.tabContainer.addEventListener("TabClose", () => play("close"));
  win.addEventListener("ZenWorkspacesUIUpdate", () => play("space"));
  bus.on("download-done", () => play("download"));

  return { play };
}
