# D. Start themes and design system (research, 2026-12-20)

Researcher slice D. Research only: no product code was changed. Everything below is judged **statically** (Playwright + Chromium 1208). Nothing was run in Gecko or in an Aki build.

## 1. Summary

- 18 themes exist (`src/aki/newtab/themes/*.html+js`), not 9. Default is `launchpad` (`prefs/zen/aki-newtab.yaml:12`; `docs/aki-features.md` §1 still says `future-spatial`, so that doc is stale).
- **Keep 4, cut 14.** Keepers: `quiet` (8), `launchpad` (7.5), `columns` (7.5), `board` (7, fold into Launchpad as its light variant). Then build 2 of the 3 new concepts (Ledger, Workbench) → a final set of 5 to 6 themes.
- **Worst honesty problem:** with no bridge, several themes show invented spaces ("Work 6 TABS", "Study 9 TABS", "Shop 2 DEALS", `aki-start-data.js:107-120`) with no sample label. Confirmed unlabelled in `ice`, `ring`, `cards`, `columns`, `future-spatial`, `spatial-sheets`; `launchpad`, `spatial-carousel`, `spatial-night`, `spatial-orb`, `dev-index` do label it. Invented stats (`:229`) are labelled in `launchpad` and `spatial-night`. `aki-live.js:8` claims "Nothing here is sample data", which is false for the spaces shown by the Launchpad A to H designs (they call `d.spaces()`).
- **Worst accessibility problem:** white text on the Dawn gradient primary buttons is 2.0 to 2.4:1 (`aki-live-widgets.css:12-13,42`). It affects every Launchpad-family theme. The global focus ring `#8d7bff` is 3.3:1 on white.
- **Worst performance offenders:** `ice` (11 backdrop-filters, 100px blur fog), `shard` (8 backdrop-filters, three 80 to 90px blur blobs), `future-orb` and `spatial-orb` (infinite morph and 3D orbit animation).
- Nine themes are fixed 1040×680 stages scaled by `aki-fit.js:12-15`. At a 390px width they render at about 0.375× (text under 5px effective). Irrelevant on a normal desktop window, bad in narrow or split windows.
- Dead or fake features: `future-orb` ("Talk to Aki" with no assistant, `future-orb.js:20`). `dev-prompt` shows `Ctrl 1/G/J` shortcut labels with no key handler (`dev-prompt.js:29-60` versus key handlers at `:113-117`), claims "in a split" (`:29`) but just navigates, and shows a fake `aki ~ main` prompt.
- The design system fix is small: system fonts only, weight floor 400, a solid accent button with dark ink (never white on gradient), one focus colour per mode, gradient reserved for the mark and a 2px rule. Tokens and computed WCAG ratios are in §6.
- Three new concepts are sketched and screenshotted: **Ledger** (editorial, list-first), **Harbour** (space-first), **Workbench** (command palette, every shortcut real).

## 2. Screenshots index and grades

Method: `harness/shoot-themes.mjs` serves `src/aki/newtab/` read-only on localhost and loads `aki-newtab.html?theme=<id>` (the real shell). All external requests are blocked, and none were attempted (`metrics.json: external = []`, 0 JS errors in all 72 runs).

Captures per theme, all in [`shots/`](shots/):
- `<id>-desktop.png`: 1440×900, reduced motion, no bridge (what a plain browser shows).
- `<id>-mobile.png`: 390×844.
- `<id>-desktop-motion.png`: motion on, after 3.5s.
- `<id>-desktop-stubdata.png`: with an **invented** stub bridge (2 spaces, 5 tabs, 1 media item), to see layouts with data. Stub data is not real.
- Contact sheets: [sheet-mobile-1](shots/sheet-mobile-1.png), [-2](shots/sheet-mobile-2.png), [-3](shots/sheet-mobile-3.png).
- Raw numbers: [`shots/harness/metrics.json`](shots/harness/metrics.json).

Scores are 1 to 10. T = taste, U = usefulness, H = honesty of data, P = performance, A = accessibility. Overall is the mean rounded to 0.5. Counts come from `metrics.json` (DOM nodes, backdrop-filter elements, filter elements) and `grep`.

| Theme | Shots | T | U | H | P | A | **All** | Why (code evidence) |
|---|---|---|---|---|---|---|---|---|
| quiet | [d](shots/quiet-desktop.png) [m](shots/quiet-mobile.png) | 8 | 7 | 9 | 9 | 6 | **8** | The most restrained and adult. One bar, quick tabs, one status line (`quiet.html`, 80 lines). Empty states are plain ("connect", "add city"). 0 backdrop-filters. Hint text `rgba(30,45,65,.45)` on white is 2.6:1 (`quiet.html:56`). The page is a white void when empty. |
| launchpad | [d](shots/launchpad-desktop.png) [m](shots/launchpad-mobile.png) | 7 | 8 | 8 | 8 | 6 | **7.5** | Best product value: command bar plus 1-9 quick tabs plus spaces plus focus. It labels sample data ("(sample)", `launchpad.js:247,256`). Dark only. Glossy 5-layer tile shadows (`launchpad.html:45-50`) read as 2012. The green glowing dot is `launchpad.html:23`. 390px: horizontal overflow (metrics). |
| columns | [d](shots/columns-desktop.png) [m](shots/columns-mobile.png) | 7 | 7 | 6 | 10 | 7 | **7.5** | Spaces as columns with open/resting/playing counts. It is the only theme that makes spaces the product. 0 blur. Off-build it shows invented "6 TABS" headers (`columns.js:85`) while the body says "show here in Aki". Light only. |
| board | [d](shots/board-desktop.png) [m](shots/board-mobile.png) | 6 | 7 | 8 | 8 | 7 | **7** | A calm warm-light widget board. It is the light twin of Launchpad (same widgets). One `blur(` only. Generic. The "wiggle" edit mode is an infinite animation (`board.html:53`), edit mode only. |
| cards | [d](shots/cards-desktop.png) [m](shots/cards-mobile.png) | 7 | 6 | 8 | 7 | 6 | **6.5** | Tall cards that are ~70% empty. Promotional CTAs ("Open Gmail", "Open YouTube") sit on default tabs. 8 backdrop-filters. Content clipped on the right (horizontal scroll). |
| deck | [d](shots/deck-desktop.png) [m](shots/deck-mobile.png) | 6 | 6 | 8 | 8 | 5 | **6.5** | Terminal look with real `/add /space /focus` commands (`docs/aki-features.md` §7). 11px mono at low contrast. Blinking caret (`deck.html:43`). Overlaps dev-prompt. |
| dev-index | [d](shots/dev-index-desktop.png) [m](shots/dev-index-mobile.png) | 6 | 5 | 8 | 9 | 6 | **6.5** | Loud full-bleed salmon, brutalist. Honest empty state ("shown on a build", `dev-index.js:27`). "Docs" and "Snippets" are hard-coded lists. Niche. 390px: tiny (stage scaling). |
| ice | [d](shots/ice-desktop.png) [m](shots/ice-mobile.png) | 6 | 6 | 6 | 5 | 6 | **6** | Glossy dock plus a sidebar of sample space initials ("Wo St Pe Sa Mu Sh") with no sample label (`ice.js:45`). 11 backdrop-filters, `.fog` `blur(100px)` (`ice.html:39,44`). |
| shard | [d](shots/shard-desktop.png) [m](shots/shard-mobile.png) | 6 | 6 | 7 | 4 | 6 | **6** | Pastel gradient plus glass cards: the generic "AI dashboard" look. 8 backdrop-filters, three 80-90px blur blobs (`shard.html:26-28,39`). 390px: top bar clipped, horizontal overflow. |
| dev-prompt | [d](shots/dev-prompt-desktop.png) [m](shots/dev-prompt-mobile.png) | 6 | 5 | 4 | 9 | 5 | **6** | `/port /mdn /gh /json /ts /space /npm` are mostly real, but the `Ctrl 1/G/J` labels have no handlers (`dev-prompt.js:29-60` vs `:113-117`). "in a split" is false (`:29`). Fake `aki ~ main`. Placeholder 3.0:1 (`dev-prompt.html:22`). The port probe is real (`aki-newtab-bridge.js:396-420`). |
| ring | [d](shots/ring-desktop.png) [m](shots/ring-mobile.png) | 5 | 4 | 8 | 6 | 5 | **5.5** | Glossy planet orbs plus "Point at a planet" is a gimmick. A mobile-clipped ring. The `▶` in `ring.js` is the only pictograph glyph in the codebase. |
| future-spatial | [d](shots/future-spatial-desktop.png) [m](shots/future-spatial-mobile.png) | 6 | 3 | 6 | 7 | 5 | **5.5** | A big clock in a window that already has an OS clock. Tilting panes are decoration. Sample spaces unlabelled (`future-spatial.js:22`), "The slow web is back / 8 min left" is invented (`aki-start-data.js:255`). Footer copy "Panes tilt toward your pointer, like glass in space" is marketing text in UI. |
| spatial-night | [d](shots/spatial-night-desktop.png) [m](shots/spatial-night-mobile.png) | 7 | 3 | 7 | 6 | 4 | **5.5** | Prettiest dark. Its privacy panel (trackers and memory) is the one reusable idea. Text down to 9px at 3.3:1 (`spatial-night.html:36`). Infinite blur(80px) aurora (`:18`). Labels sample honestly (`spatial-night.js:16`). No focus-visible rule. |
| spatial-exploded | [d](shots/spatial-exploded-desktop.png) [m](shots/spatial-exploded-mobile.png) | 6 | 1 | 9 | 7 | 5 | **5.5** | "The browser, taken apart." is a marketing illustration, not a start page. No data, so honest by absence. |
| spatial-carousel | [d](shots/spatial-carousel-desktop.png) [m](shots/spatial-carousel-mobile.png) | 5 | 3 | 7 | 6 | 4 | **5** | Rotated side cards show **mirrored, unreadable text** (visible in the desktop shot). Marks "SAMPLE" (`spatial-carousel.js:25`). Low-contrast 11px mono. |
| spatial-sheets | [d](shots/spatial-sheets-desktop.png) [m](shots/spatial-sheets-mobile.png) | 6 | 3 | 5 | 6 | 5 | **5** | Invented tab names ("Sprint board", "Team inbox", "Q1 plan", "Analytics") each labelled "OPEN" with no sample flag (`spatial-sheets.js:45`). 4 `filter` elements. |
| spatial-orb | [d](shots/spatial-orb-desktop.png) [m](shots/spatial-orb-mobile.png) | 4 | 2 | 6 | 4 | 4 | **4** | Infinite 36s 3D orbit (`spatial-orb.html:18,21`). Back faces show mirrored text. Blurred gradient block behind the cards. 6 backdrop-filters. No focus-visible. |
| future-orb | [d](shots/future-orb-desktop.png) [m](shots/future-orb-mobile.png) | 4 | 2 | 3 | 5 | 4 | **3.5** | "Talk to Aki" promises an assistant that the code admits is "not wired yet" (`future-orb.js:19`). Decoration only. Infinite `border-radius` + rotate morph under `blur(14px)` (`future-orb.html:16-19`), which is a paint cost rather than a compositor one. No focus-visible. With reduced motion it renders as a **blurred square** ([shot](shots/future-orb-desktop.png) vs [motion](shots/future-orb-desktop-motion.png)). |

Cross-cutting findings (verified in code or shots):
1. **Fonts.** `Geist` is used only "if installed" (`aki-newtab-common.css:9,17`), so most users get Segoe UI, and weight 300 (16 uses in the theme HTML) renders as Segoe UI Light. That looks thin and weak in the spatial/future shots.
2. **Letterbox.** `aki-fit.js:12-15` + `aki-newtab.html:10` show a `#e9eaf4` band on both sides of the stage themes at 1440×900. The band colour differs from the theme background (visible in every future/spatial shot).
3. **Default quick tabs.** `aki-live.js:101-108` seeds Mail, Calendar, GitHub, YouTube, WhatsApp and ChatGPT when there is no history. It is not fake data, but it is presumptuous and promotes third parties by default. It conflicts with "no sponsored anything". Seed from Places top sites only, otherwise show an empty "Add your first quick tab".
4. **Live render cost.** `aki-live.js:201` ticks once a second only while a focus timer runs or media is playing. Acceptable.
5. **Reduced motion.** One global guard (`aki-newtab-common.css:49-54`). It is good, and it also forces `transition:none` on state changes. Fine.
6. **Dev port probe** (`aki-newtab-bridge.js:394-420`) fetches 8 localhost ports as the system principal only while a `dev-*` theme is selected. It is bounded. The privilege level is worth the security reviewer's attention (slice C).
7. **Honest on-build behaviour already exists.** `d.reading()` and `d.playing()` return "Nothing to pick up yet / Nothing playing" on a build (`aki-start-data.js:251-262`). The invented-data path is only the off-build fallback. It is still what Settings thumbnails, the website and screenshots can show.

## 3. Cut and keep

**CUT (14):** cards, shard, ice, ring, deck, dev-prompt, dev-index, future-spatial, future-orb, spatial-carousel, spatial-sheets, spatial-night, spatial-exploded, spatial-orb.
Why: either duplicate a keeper, are decoration without function, or are slow. Cutting also removes the 18-thumbnail Settings picker and about 3,000 lines. Harvest first: spatial-night's privacy-stat panel (into Ledger), deck's real slash commands (into Workbench), dev-prompt's port probe and `/mdn /npm /json` (into Workbench behind an opt-in).

**KEEP (4) and what to fix:**
- **quiet** (default candidate for new users). Add a real empty state (not a white void): one line plus an "Add quick tab" button. Raise `.hint` and `.n` to ≥ 4.5:1 (`#5a5568`). Drop the haze blob. Keep the status line.
- **launchpad** (power default). Replace the glossy tile (`launchpad.html:45-50`) with a flat 56px tile (neutral surface plus real favicon, letter fallback on `--surface-2`). Replace the white-on-gradient buttons with the solid accent button (§6). Remove the green glow dot. Add a light mode (absorb **board**). Seed no vendor defaults (finding 3).
- **columns** (rename "Spaces"). Never render invented space counts: when there is no bridge, show one explanatory panel. Add dark mode. Make the column header the only click target (it already is). It is the best home for Aki's space identity.
- **board** → merge into launchpad as its light variant, then delete as a separate theme.

After the cut, add **Ledger** and **Workbench** (§5). Harbour is a stretch goal. Final set: quiet, launchpad, spaces, ledger, workbench.

## 4. Competitor research

| Browser | What it does (source) | Genuinely good | Gimmick or avoid |
|---|---|---|---|
| Arc | Ctrl+T opens a Command Bar that also finds and switches to an existing tab, so no duplicate tabs ([Computerworld](https://www.computerworld.com/article/2098433/arc-browser-for-windows-better-than-chrome.html)). Little Arc for links from other apps ([Podfeet](https://www.podfeet.com/blog/2023/03/arc-web-browser/)). A proposal for a home page exists only as a [Medium post](https://medium.com/@abhimanyouknow/arcs-home-page-navigating-the-nexus-f709c274b0cf), not a shipped feature. | New tab **is** search and jump, not a dashboard. Dedupes tabs. | Nothing. I did not confirm a "Today" tab or a Library page in the sources found, so I make no claim about them. |
| Zen | No built-in start page. Docs cover Essentials, Pinned, Glance and workspaces ([docs](https://docs.zen-browser.app/welcome-to-zen)). Users install add-ons such as ZenTab ([AMO](https://addons.mozilla.org/addon/zentab/)). | Users who pick Zen accept a plain new tab. | Add-on "Liquid Glass" new tabs are the same glassmorphism as our spatial themes. |
| Vivaldi | User-owned Speed Dials: five sizes, titles shown, hidden or on hover, manual sort only ([help](https://help.vivaldi.com/article/speed-dials/), [start page](https://help.vivaldi.com/desktop/navigation/start-page/)). | The user decides everything. No ranking or injected content. | None. It is visually busy, which is its trade-off. |
| Brave | Customize Dashboard toggles widgets (clock 12/24h, top sites, Brave News off by default) ([support](https://support.brave.app/hc/en-us/articles/360040912932-How-do-I-customize-my-New-Tab-Page)). Sponsored images appear by default in every fourth new tab ([Brave blog](https://brave.com/blog/introducing-sponsored-images-in-brave/)). | Per-widget toggles. | Sponsored tiles on by default. Aki's rule "no sponsored anything" is a real differentiator. |
| Opera GX | Mods change speed dial layout, wallpapers, sounds and music ([Opera](https://www.opera.com/gx/features/mods)). GX Corner shows games, news and deals; users report animated wallpapers make it "near unusable" ([forum](https://forums.opera.com/post/309735)). | Start page opacity, blur and vignette are tuned by the user. | Sounds, live wallpapers and a deals feed. Performance cost, the opposite of "light". |
| Safari | Start page sections are individually toggled in one Edit mode: Favorites, Frequently Visited, Privacy Report, Siri Suggestions, Reading List, optional background ([Apple](https://support.apple.com/en-us/guide/safari/ibrw01514823/16.0/mac/11.0)). | **Closest to Aki's ideal.** Real data only, one switch per section, a Privacy Report as a count, not a dashboard. | Siri Suggestions is opaque. |
| Raycast | Empty search shows Favorites and recents. When nothing matches, **fallback commands** (e.g. web search) run ([search bar](https://manual.raycast.com/search-bar), [fallbacks](https://manual.raycast.com/fallback-commands)). | The right command-bar model: favorites on empty, recents, and web search as the fallback. Every shortcut shown is bound. | n/a |
| Linear | UI refresh built a theme system in LCH from base colour, accent and a contrast variable, including a high-contrast mode ([how we redesigned the Linear UI](https://linear.app/now/how-we-redesigned-the-linear-ui), [changelog](https://linear-web.pages.dev/changelog/2026-03-12-ui-refresh)). A third-party breakdown calls it a "three-variable theme"; treat that analysis as unofficial. | Few tokens, a contrast knob for accessibility, calm density. | n/a |

Takeaways: (1) search-first with real recents beats a widget wall; (2) per-section toggles with real data only (Safari); (3) never ship sponsored or promotional content (Brave, GX); (4) a visible contrast setting is cheap with a token system (Linear).

## 5. Three new theme concepts

Shared rules: system fonts, weight ≥ 400, tokens from §6, no `backdrop-filter`, no infinite animation, one accent colour in use per screen, Dawn gradient only as a 2 to 3px rule or the mark. Data comes only from `AkiData`/`AkiLive` (the bridge). A module with no data **hides or says so in a sentence**, and no sample numbers are rendered anywhere. Light and dark follow `prefers-color-scheme`, with an override in Settings. Sketches are static HTML with invented content and a "Sketch · sample content" tag. Theme and empty states are selectable with `?theme=light|dark` and `?empty=1`. Files live in [`shots/concepts/`](shots/concepts/) (`tokens.css`, `common.js`, three `.html`).

### 5.1 Ledger (editorial, list-first) · [light](shots/concepts/ledger-light.png) · [dark](shots/concepts/ledger-dark.png) · [empty](shots/concepts/ledger-empty.png) · [mobile](shots/concepts/ledger-mobile.png)
- **Grid:** one centred column, max 1040px, 12 columns. Header row, a 56px search bar, then 8/4 columns: "Pick up where you left off" (5 rows) and "Spaces". An "Often" chip row below.
- **Modules and sources:**
  - Date line: `Date()`. Local, always true.
  - Tracker count: `AkiStats.summary()` (`aki-start-data.js:221-229`). Hidden when `AkiData.live` is false (never the `142` sample).
  - Pick-up rows: `bridge.openTabs` (`bridge.js:readOpenTabs`), newest first, with host, space, age and a "resting" flag. Keys 1 to 5 jump to the tab.
  - Spaces: `bridge.spaces` (names, tab counts, active). Click switches.
  - "Rested" fact: `AkiStats` saved label, shown as "about" because it is an estimate (CLAUDE.md §4: about 100 MB per tab).
  - Often: Places top sites (`bridge.tiles`), favicons via `page-icon:`.
- **Type:** 14px UI, 13px meta, 16px search, 500 weight for the title and active space. Tabular numerals for ages and counts. No uppercase mono micro-labels.
- **Motion:** none except a 140ms hover background and a 220ms focus ring. Opacity only.
- **Empty state** ([shot](shots/concepts/ledger-empty.png)): "Nothing to pick up yet. Tabs you open will show here, newest first." Spaces shows only the real current space. The facts block and the Often row hide. Open item for design: also hide the "Often" heading when its row is empty.
- **Mobile:** single column, key hints hidden, 48px rows.
- **Replaces:** future-spatial, spatial-sheets, shard, cards.

### 5.2 Harbour (space-first) · [light](shots/concepts/harbour-light.png) · [dark](shots/concepts/harbour-dark.png) · [empty](shots/concepts/harbour-empty.png) · [mobile](shots/concepts/harbour-mobile.png)
- **Grid:** 1040px column. A hero with the space name at 56px (weight 400) left and one primary "Continue" button right. Then search, a quick-tab grid (`auto-fill, minmax(112px, 1fr)`), then space pills.
- **Modules and sources:**
  - Space name, tab count and "last on …": the active `bridge.spaces` entry. The page wash is a flat mix of that space's own colour (`space.c`, from the workspace theme) at 5% in light and 10% in dark.
  - "Continue": `bridge.reading` (the most recent other real tab). Hidden when none.
  - Quick tabs: `AkiLive.quick` (user-owned, `localStorage`/pref shim). Unread badge only when a tab title really contains `(3)` (`aki-live.js:countIn`).
  - The 3px top rule is the Dawn gradient and may shift hue with local hour, reusing the shipped dawn-phase logic. Decoration only, and it is not presented as data.
- **Type:** 56px display for the space name, 14px everything else.
- **Motion:** tile hover lifts 2px (transform, 140ms). A 220ms cross-fade of the wash when the space changes.
- **Empty state** ([shot](shots/concepts/harbour-empty.png)): quick tabs say "No quick tabs yet. Add a site, or use one of your most visited once you have some history." Continue hides.
- **Mobile:** 3-column tiles, display type drops to 40px.
- **Replaces:** ice, ring, spatial-carousel, spatial-orb.
- **Risk:** the wash colour comes from user-chosen space themes, so check contrast per space colour (clamp the mix to ≤ 12%).

### 5.3 Workbench (command palette) · [light](shots/concepts/workbench-light.png) · [dark](shots/concepts/workbench-dark.png) · [empty](shots/concepts/workbench-empty.png) · [mobile](shots/concepts/workbench-mobile.png)
- **Grid:** one 680px panel at 14vh, radius 20, `--shadow-2`. An input row, then groups Favorites / Recent tabs / Commands, then a footer of key hints. It is the only theme that looks like a dialog.
- **Modules and sources (Raycast model):**
  - Favorites: `AkiLive.quick` (keys 1 to 9).
  - Recent tabs: `bridge.openTabs`.
  - Commands: `/space` (`switchSpace`), `/rest` (`restOtherSpaces`), `/focus` (`AkiLive.focus`), all in the existing bridge. No match → web search (Raycast "fallback"). Existing `deck` commands port directly.
  - "Open localhost:5173 · detected": only from `bridge.dev.ports` (opt-in, theme-scoped probe; never a hard-coded example).
- **Honesty rule:** a key hint may appear only if a handler exists. The footer says so, and the tests should assert it. This fixes `dev-prompt`'s fake `Ctrl 1/G/J`.
- **Type:** 16px input, 14px rows, mono only for the `/command` tags and `kbd`.
- **Motion:** the selected row background, 80ms. The panel itself does not animate in.
- **Empty state** ([shot](shots/concepts/workbench-empty.png)): Favorites and Commands stay. Recent tabs shows "No other tabs open." The dev row hides when nothing was detected.
- **Mobile:** panel fills the width, key hints hide.
- **Replaces:** deck, dev-prompt, dev-index, future-orb.

## 6. Design system v2 (Aki chrome and start pages)

**Principles.** Premium means quiet. Restrained means one accent per screen and no decoration that carries no information. Adult means plain language, real data, no emoji, no "vibes" copy.

**AI-slop tropes to ban** (with where they live now):
- Gradient orbs and blobs as hero: `future-orb`, `spatial-orb`, `shard` blobs, `ice` fog.
- Glassmorphism everywhere: 8 themes use `backdrop-filter`. Allow it on at most one transient popover per window.
- Glossy faux-3D app tiles with a coloured letter: `launchpad.html:45-50`, `ice`, `ring`.
- Neon glow: the green dot (`launchpad.html:23`), pink focus glows (`launchpad.html:27` `#q:focus`).
- Gradient fills behind text: white on `#ff9e7a/#ff7eb0` is 2.0/2.4:1.
- Tracked, uppercase, 10 to 11px mono micro-labels on everything (all 18 themes). Use sentence-case 12px sans.
- Marketing copy inside the UI ("like glass in space", "The browser, taken apart").
- Fake terminal chrome (`aki ~ main`), "Good evening" as the hero.
- Emoji icons: none found. Only one `▶` glyph in `ring.js`. Keep it that way and use line SVG at 1.5px stroke.

**Fonts.** System stacks only. Do not bundle Geist: `aki-newtab-common.css:9` makes the family conditional, so appearance differs per machine. The `Segoe UI Variable` / `system-ui` stack is consistent per OS, costs 0 bytes, makes no network request, and falls back to the OS's Indic faces (Noto Sans Devanagari, Kannada) which matters for BMSCE users. Weight floor 400. If a brand typeface is wanted later, bundle one variable Latin subset (Geist is licensed OFL per its repo; verify before use) via `chrome://`, and keep the system stack as fallback.

### Tokens (also in [`shots/concepts/tokens.css`](shots/concepts/tokens.css))

```css
:root {
  /* type: 1.2-ish scale, 11px is the floor and only for non-essential meta */
  --font-ui: system-ui, "Segoe UI Variable Text", "Segoe UI", -apple-system, "Noto Sans", "Noto Sans Devanagari", "Noto Sans Kannada", sans-serif;
  --font-mono: ui-monospace, "Cascadia Mono", "SF Mono", Menlo, Consolas, monospace;
  --t-2xs: 11px; --t-xs: 12px; --t-sm: 13px; --t-md: 14px; --t-lg: 16px;
  --t-xl: 20px; --t-2xl: 28px; --t-3xl: 40px; --t-display: 56px;
  --lh-tight: 1.15; --lh-ui: 1.4; --lh-body: 1.55;
  /* space (4pt) */
  --s-1: 2px; --s-2: 4px; --s-3: 8px; --s-4: 12px; --s-5: 16px; --s-6: 24px; --s-7: 32px; --s-8: 48px; --s-9: 64px;
  /* radius: at most two per screen */
  --r-sm: 6px; --r-md: 10px; --r-lg: 14px; --r-xl: 20px; --r-pill: 999px;
  /* motion: transform and opacity only */
  --ease-standard: cubic-bezier(.2, 0, 0, 1); --ease-out: cubic-bezier(.16, 1, .3, 1); --ease-in: cubic-bezier(.4, 0, 1, 1);
  --dur-instant: 80ms; --dur-fast: 140ms; --dur-base: 220ms; --dur-slow: 360ms;
  /* density */
  --row: 40px; --hit: 32px;               /* coarse pointer: 48px / 44px */
  /* brand constants (not roles) */
  --dawn-coral: #ff9e7a; --dawn-pink: #ff7eb0; --dawn-violet: #8d7bff; --dawn-cyan: #59d0ff;
  --dawn-gradient: linear-gradient(135deg, #ff9e7a, #ff7eb0 50%, #8d7bff);
}
/* LIGHT roles */
[data-theme="light"] {
  --bg: #f7f5fa; --surface: #ffffff; --surface-2: #f0edf5; --border: rgba(23,19,31,.10); --border-strong: #8a8499;
  --text: #17131f; --text-muted: #5a5568; --text-faint: #857f94;   /* faint = decorative only */
  --accent-text-violet: #5b46e0; --accent-text-pink: #c2347a; --accent-text-coral: #b4471f; --accent-text-cyan: #0b6fa1;
  --accent-fill: #17131f; --on-accent-fill: #ffffff;               /* primary button */
  --focus: #5b46e0; --ok: #1f7a4d; --warn: #9a5b00; --danger: #b3261e;
  --shadow-1: 0 1px 2px rgba(23,19,31,.06), 0 4px 12px rgba(23,19,31,.05);
  --shadow-2: 0 2px 6px rgba(23,19,31,.08), 0 16px 40px rgba(23,19,31,.12);
}
/* DARK roles */
[data-theme="dark"] {
  --bg: #0e0c14; --surface: #16131e; --surface-2: #1d1a27; --border: rgba(255,255,255,.09); --border-strong: #6b6580;
  --text: #f4f1fa; --text-muted: #a9a3b8; --text-faint: #7f7a8f;
  --accent-text-violet: #a99cff; --accent-text-pink: #ff7eb0; --accent-text-coral: #ff9e7a; --accent-text-cyan: #59d0ff;
  --accent-fill: #ff9e7a; --on-accent-fill: #17131f;
  --focus: #a99cff; --ok: #5fd38d; --warn: #ffcf5a; --danger: #ff8a80;
  --shadow-1: 0 0 0 1px rgba(255,255,255,.04), 0 6px 16px rgba(0,0,0,.35);
  --shadow-2: 0 0 0 1px rgba(255,255,255,.06), 0 24px 60px rgba(0,0,0,.55);
}
:focus-visible { outline: 2px solid var(--focus); outline-offset: 2px; }
@media (prefers-reduced-motion: reduce) { *, *::before, *::after { animation-duration: .01ms !important; transition-duration: .01ms !important; } }
@media (forced-colors: active) { :focus-visible { outline-color: Highlight; } }
```

### Rationale
- **Colour roles, not colours.** Text on accent is a role (`--on-accent-fill`). The fix for the failing buttons is a **solid** fill with dark ink in dark mode (coral, 9.1:1) and an ink fill with white text in light mode (18:1). The gradient never sits under text.
- **Accent text is mode-specific** (`--accent-text-*`): the pastel Dawn values are fine on dark (8 to 11:1) but fail on white, so light mode uses deeper variants (5.2 to 6.2:1).
- **Radius.** 10 for controls, 14 for cards, 20 for sheets and palettes, pill only for chips and the search bar when it is the single hero. At most two per screen.
- **Elevation.** Flat first (1px border). `--shadow-1` for resting cards, `--shadow-2` for popovers only. No `backdrop-filter` for elevation.
- **Motion.** Instant 80ms for selection, fast 140ms for hover, base 220ms for state change, slow 360ms for page transitions. Stagger ≤ 40ms and ≤ 6 items. No infinite animation except a running focus-timer ring or a real loading indicator. Reduced motion collapses all durations (opacity-only cross-fade at most).
- **Focus.** 2px ring, 2px offset, one colour per mode (≥ 5.7:1 on both backgrounds), never removed (`input:focus-visible{outline:none}` at `aki-newtab-common.css:47` is acceptable only where the container shows its own ring, as `Ledger` does).
- **Density.** Three row heights: compact 32, default 40, comfortable 48. Touch (coarse pointer) forces 44/48. Min hit target 32px on desktop.
- **Chrome (toolbar/sidebar).** Same tokens. Sidebar rows 32px, icons 16px at 1.5px stroke, radius 8, one selected-state colour. Icon detail belongs to slice A.

### Computed WCAG 2.x contrast (script: [`shots/harness/contrast.mjs`](shots/harness/contrast.mjs), output: [`contrast-output.md`](shots/harness/contrast-output.md))
Alpha colours are composited on the stated background. Large-text threshold 3:1, normal 4.5:1.

**Existing code, failing or marginal:**

| Pair | Ratio | Result |
|---|---|---|
| White on `#ff9e7a` (gradient start, button label, `aki-live-widgets.css:12-13`) | 2.01 | FAIL |
| White on `#ff7eb0` (gradient mid) | 2.37 | FAIL |
| White on `#8d7bff` (gradient end) | 3.28 | large only |
| Focus ring `#8d7bff` on white (`common.css:49`) | 3.28 | UI-only pass (≥ 3:1), weak |
| `quiet` hint `rgba(30,45,65,.45)` on white | 2.61 | FAIL |
| `quiet` name label `.6` on white | 3.94 | fails for 11px |
| `dev-prompt` placeholder `.35` on `#1a0f1f` | 3.04 | large only |
| `spatial-night` 9px note `.4` on `#07060c` | 3.33 | FAIL for 9px |
| `launchpad` muted `#a59fb2` on `#0d0b12` | 7.64 | AAA |
| `dev-index` ink on salmon | 9.21 | AAA |

**Proposed tokens:**

| Role | Dark | Light |
|---|---|---|
| text on bg | 17.39 AAA | 16.88 AAA |
| text on surface | 15.30 (surface-2) | 18.27 |
| text-muted | 7.97 / 7.01 AAA | 6.61 AA / 7.16 AAA |
| text-faint (meta, decorative) | 4.70 AA | 3.55 large/UI only |
| accent text: violet / pink / coral / cyan | 8.22 / 8.20 / 9.64 / 11.00 | 6.18 / 5.16 / 5.44 / 5.52 (all AA) |
| primary button (ink on coral, dark) | 9.07 AAA | n/a |
| primary button (white on `#17131f`, light) | n/a | 18.3 AAA |
| ink `#17131f` on pink / violet fill | 7.71 / 5.58 | same |
| focus ring | 8.22 on bg, 7.23 on surface-2 | 5.71 on bg |
| border-strong for form controls | n/a | 3.60 (meets 3:1 UI) |

Rule: `--text-faint` is never used for text a user must read; it is for timestamps and key hints only.

## 7. Unverified

- **Nothing was run in Gecko or an Aki build.** Chromium's layout, blur cost, `color-mix`, fonts and `page-icon:` favicons may differ in Gecko. Performance grades are from static counts (backdrop filters, filters, infinite animations, DOM nodes in `metrics.json`), not profiles.
- Real-data behaviour was inferred from reading `aki-newtab-bridge.js` and a **stub bridge I invented**. The `-stubdata` shots show layouts, not true output.
- With no bridge, fonts fall back to Segoe UI here (Windows). macOS and Linux renders will differ.
- Contrast ratios treat alpha text as composited on one flat background. Text over gradients, images or blurred areas varies by position. The tokens are a proposal and have not been run through an assistive-tech or forced-colors pass.
- Competitor facts come from web search result summaries and vendor pages as cited, not from using the products. I did not confirm Arc's "Today" tab or Library, nor current Arc development status. Opera GX performance is a user forum quote, not a measurement.
- The Geist licence and the claim that bundling is optional were not checked against the font repo.
- Concept mocks use invented sample content, labelled as such. They are static HTML and have no JS behaviour beyond the theme/empty query switch. Keyboard hints in Workbench describe behaviour that **must be implemented and tested** (the honesty rule).
- `Harbour` wash colour per space and the dawn-hour hue shift were not tested against real workspace colours.
- Whether the 18 existing thumbnails (`src/aki/newtab/thumbs`) and the Settings picker should shrink to the final 5 or 6 themes depends on the manager's plan.
- Two files in `shots/` that I did not create exist: the folder `shots/icons/` (probably slice A). I left them untouched. I deleted 13 earlier partial captures named `*-1440.png` / `*-390.png` (an earlier partial run; superseded by the `-desktop`/`-mobile` set).

Harness files (all under `docs/upgrade/research/shots/harness/`): `shoot-themes.mjs`, `contact-sheet.mjs`, `shoot-concepts.mjs`, `contrast.mjs`, `contrast-output.md`, `metrics.json`. They need `playwright@1.58` (the version whose Chromium build was already cached here) and Node 22.
