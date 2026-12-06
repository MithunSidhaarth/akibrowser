/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at http://mozilla.org/MPL/2.0/. */

/**
 * AkiCursor — Aki's own cursor (dawn arrow, dawn ring for links, ink I-beam).
 * Imported per browser window from ZenPreloadedScripts.js with
 * { global: "current" }.
 *
 *  - aki.cursor.enabled (default true): the browser UI uses the Aki cursor.
 *    Reflected as :root[aki-cursor]; the window's sheet is chromeCss().
 *  - aki.cursor.pages (default true): web pages use it too, through a user
 *    stylesheet (nsIStyleSheetService), so a site's own cursor always wins.
 *
 * Both are toggles in Settings → Appearance → Cursor. Turning either off
 * takes effect at once, without a restart.
 *
 * STATUS: written against the Firefox APIs in this tree; needs a build to
 * verify (CLAUDE.md §6).
 */

import { chromeCss, pageCss } from "chrome://browser/content/aki/aki-cursor-css.mjs";

const PREF_ON = "aki.cursor.enabled";
const PREF_PAGES = "aki.cursor.pages";

const sss = Cc["@mozilla.org/content/style-sheet-service;1"].getService(Ci.nsIStyleSheetService);
const pageUri = Services.io.newURI("data:text/css;charset=utf-8," + encodeURIComponent(pageCss()));
const chromeUriString = "data:text/css;charset=utf-8," + encodeURIComponent(chromeCss());

// Every window runs this; it is idempotent, so the last one to look wins
// and they all agree.
function syncPageSheet() {
  const want = Services.prefs.getBoolPref(PREF_ON, true) && Services.prefs.getBoolPref(PREF_PAGES, true);
  const has = sss.sheetRegistered(pageUri, sss.USER_SHEET);
  try {
    if (want && !has) {
      sss.loadAndRegisterSheet(pageUri, sss.USER_SHEET);
    } else if (!want && has) {
      sss.unregisterSheet(pageUri, sss.USER_SHEET);
    }
  } catch (e) {
    console.error("AkiCursor: page sheet", e);
  }
}

function syncWindow() {
  const on = Services.prefs.getBoolPref(PREF_ON, true);
  document.documentElement.toggleAttribute("aki-cursor", on);
}

try {
  window.windowUtils.loadSheetUsingURIString(chromeUriString, window.windowUtils.AUTHOR_SHEET);
} catch (e) {
  console.error("AkiCursor: chrome sheet", e);
}
syncWindow();
syncPageSheet();

const observer = {
  observe() {
    syncWindow();
    syncPageSheet();
  },
};
Services.prefs.addObserver(PREF_ON, observer);
Services.prefs.addObserver(PREF_PAGES, observer);
window.addEventListener(
  "unload",
  () => {
    Services.prefs.removeObserver(PREF_ON, observer);
    Services.prefs.removeObserver(PREF_PAGES, observer);
  },
  { once: true }
);
