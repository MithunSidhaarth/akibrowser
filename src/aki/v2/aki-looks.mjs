/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at http://mozilla.org/MPL/2.0/. */

/**
 * v2 design: one look (orbit: deep night with one dawn glow on the active
 * tab) plus the details that go with it. Styles live in aki-looks.css,
 * keyed on :root[aki-look].
 *
 *  X1 line icons (aki.design.line-icons): one thin icon set for the main
 *     toolbar buttons, in aki-looks.css.
 *  X2 site tint (aki.design.site-tint): the sidebar takes a faint colour from
 *     the current site's icon, pulled toward the nearest dawn colour.
 *  X3 motion: one spring and three durations as CSS variables; everything
 *     stops under reduced motion.
 */

import { averageColor, siteTint } from "chrome://browser/content/aki/aki-v2-logic.mjs";

export function initLooks(U, bus) {
  const { win, doc } = U;
  const gBrowser = win.gBrowser;
  const root = doc.documentElement;

  const syncIcons = () => root.toggleAttribute("aki-line-icons", U.pref("aki.design.line-icons", true));
  root.setAttribute("aki-look", "orbit");
  syncIcons();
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
      // No site colour (new tab, blank page): clear the override so the CSS
      // default (--aki-site-tint: var(--zen-primary-color)) shows the active
      // space's own accent as a whisper, instead of a fixed dawn pink.
      root.style.removeProperty("--aki-site-tint");
      return;
    }
    const img = new win.Image();
    img.onload = () => {
      try {
        const ctx = tintCanvas.getContext("2d", { willReadFrequently: true });
        ctx.clearRect(0, 0, 16, 16);
        ctx.drawImage(img, 0, 0, 16, 16);
        const rgb = averageColor(ctx.getImageData(0, 0, 16, 16).data);
        // No usable colour → fall back to the space accent (CSS default).
        if (rgb) {
          root.style.setProperty("--aki-site-tint", `rgb(${siteTint(rgb).join(",")})`);
        } else {
          root.style.removeProperty("--aki-site-tint");
        }
      } catch (e) {
        root.style.removeProperty("--aki-site-tint");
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

  return {};
}
