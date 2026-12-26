/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at http://mozilla.org/MPL/2.0/. */

/*
 * Shared search-submit helper for the start-page themes. On submit, a value
 * that looks like a URL is opened directly; anything else is a search. The
 * themes run inside the start-page iframe, so we navigate the top-level tab
 * (window.top). On a build the search goes through AkiData.search, which uses
 * the browser's default engine (C-32), which itself falls back to DuckDuckGo
 * if no engine is available, so a search never fails silently. The bare
 * DuckDuckGo URL below is only the static-preview fallback (no browser, no
 * engine to ask) — kept privacy-first to match the build path.
 */
function akiWireSearch(form, input) {
  if (!form || !input) return;
  form.addEventListener("submit", function (e) {
    e.preventDefault();
    var v = (input.value || "").trim();
    if (!v) return;
    var looksUrlFirst = /^https?:\/\//i.test(v) || /^[\w-]+(\.[\w-]+)+(\/\S*)?$/.test(v);
    // On a build, non-URLs go through the browser's default search engine.
    if (!looksUrlFirst && window.AkiData && window.AkiData.search(v)) return;
    var looksUrl = /^https?:\/\//i.test(v) || /^[\w-]+(\.[\w-]+)+(\/\S*)?$/.test(v);
    var dest = looksUrl
      ? (/^https?:\/\//i.test(v) ? v : "https://" + v)
      : "https://duckduckgo.com/?q=" + encodeURIComponent(v);
    // AkiData.open loads through the browser on a build (a privileged start
    // page can't always navigate itself) and falls back to location here.
    if (window.AkiData) {
      window.AkiData.open(dest);
      return;
    }
    try {
      window.top.location.href = dest;
    } catch (err) {
      window.location.href = dest;
    }
  });
}
