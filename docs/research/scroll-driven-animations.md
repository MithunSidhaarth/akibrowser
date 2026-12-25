# CSS scroll-driven animations in Gecko 161 (Aki's engine) and for site visitors

Tags: **[D]** documented by the cited source; **[I]** inference; **[?]** needs a check in a build.

## Answer
**Yes, supported.** Firefox shipped CSS scroll-driven animations (`animation-timeline`, `scroll()`, `view()`) enabled by default in **Firefox 159** [D: [InfoQ](https://infoq.com/news/2026/12/firefox-159-scroll-animations), [gihyo.jp](https://gihyo.jp/article/2026/10/css-scroll-driven-animations), Mozilla [intent to ship](https://groups.google.com/a/mozilla.org/g/dev-platform/c/uLZPrpA5Ic0)]. Before that it sat behind `layout.css.scroll-driven-animations.enabled` (since 111) [D: [MDN experimental features](https://developer.mozilla.org/Firefox/Experimental_features)]. Aki's engine is Firefox **161.0.1** (`surfer.json`), two majors later, so the feature should be on by default in the browser itself [I]. Other engines: Chrome and Edge 115, Safari 26 [D: gihyo.jp summary of MDN data].

## Caveats
- Sources disagree slightly on the date (the intent-to-ship message reads September 2026; gihyo says October 2026). I could not open caniuse or MDN's compatibility table in my search, so check one of them before relying on a version number.
- Don't confuse it with **scroll-triggered animations**, a newer, separate feature that was still unsupported in Firefox in a March 2026 roundup [D: [web.dev](https://web.dev/blog/web-platform-03-2026)]. Use only `animation-timeline: view()` / `scroll()`.
- A Mozilla bug reports incorrect rendering on one demo site [D: [bug 1947353](https://bugzilla.mozilla.org/show_bug.cgi?id=1947353)]; its status was not checked. Test the real page in Firefox.
- [?] In an Aki build, confirm `layout.css.scroll-driven-animations.enabled` is true in `about:config` (nothing in our prefs touches it, but I did not check a build).

## What to do on the site
Use it as a **progressive enhancement**: wrap in `@supports (animation-timeline: view())`, give a plain stacked layout otherwise, and honour `prefers-reduced-motion`. Visitors on Firefox older than 159 (and old Safari) get the fallback. Animate only `transform` and `opacity` so it stays on the compositor, and no `filter: blur`.
