# Tara mockups: contrast and checks

Measured, not estimated: `_tools/tara-contrast.mjs` hides all text, screenshots the real render, takes the **brightest pixel under each text box**, then composites the real text colour on it. Pass = WCAG AA (4.5:1 text, 3:1 for 24 px+ or 18.66 px bold).

| Scope | Result |
|---|---|
| Widgets desk, Ribbon layout, 4 skies (dawn, day, sunset, night) x 3 widget looks (Frost, Tint, Etched) | **Every text node passes AA.** Worst case sits at 1.11x of its requirement. |
| Not measured | Library / Shelves / Monolith positions (same pane + card styles, different sky patch), Mono and Frost-tint icon labels on a *Wallpaper* or *Live desktop* background (the mock only has Sky). |

The first run failed: pane labels and app names at dawn and day reached only 3.0 to 4.2:1. Fix: pane scrim 50% to 67%, top light 16% to 10%, labels pure white, tint glow 55% to 22%. Re-run is clean.

Site pages: text on the near-black page uses `#f3f5fb` (body), `#c4cad9` (secondary), `#9aa3b8` (muted). Muted on `#06070d` is about 7:1. Not re-measured by script.

## Other rules, and how the mocks meet them
- **Baked frost.** No `backdrop-filter` anywhere. Each glass element draws its own patch of the sky gradient (`background-position` from its offset), exactly the app's recipe. One exception: switching sky animates three registered colour properties for 0.7 s (a repaint, once per click, never continuous).
- **Compositor-only motion.** Window drag, reveal, tilt, folders: `transform`, `translate`, `opacity` only. Clouds drift with `transform`. The scrubber writes colours directly while dragging (user-driven, not an animation).
- **Reduced motion.** CSS `prefers-reduced-motion` stops clouds, caret, tilt and transitions; the search demo types instantly.
- **Third-party requests.** None. System fonts, inline SVG, one local PNG (Tara's own icon). No WebGL, no framework, no scroll hijack.
