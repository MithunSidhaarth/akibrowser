# Aki north star

Designer, 2026-12-20. Values live in [`tokens.css`](tokens.css); contrast is computed in [`contrast.md`](contrast.md). If this page and the CSS disagree, the CSS wins.

## The feeling

Aki should feel like a well-made tool that has already done its work: the ads are gone, the tabs are in order, and nothing on screen is asking for attention. Calm, adult, quick. Closer to a good notebook than to a dashboard.

## Five principles

1. **Quiet by default.** One accent per screen. Neutrals do the work; Dawn appears in the mark, one 2 px rule, and the primary action in dark mode. If removing a thing changes nothing, remove it.
2. **Real or absent.** Every number, name and shortcut on screen is true. No sample data, no invented counts, no key hint without a handler. An empty state says what is missing and how to fill it.
3. **Plain words.** Sentence case, specific verbs, no exclamation marks, no "seamless", "powerful" or "supercharge". A label says what happens when you press it.
4. **One system.** One icon grid, one type scale, four radii, one easing family. A new value needs a reason written down; otherwise use a token.
5. **Motion explains, never decorates.** A transition shows where something came from or went. It is short, interruptible, compositor-only, and absent under reduced motion.

## What we will never do

- Gradient orbs, blobs, aurora or glow behind anything. Glassmorphism for its own sake (at most one transient popover per window may blur).
- Glossy or 3D icons, drop-shadowed marks, faux-depth tiles.
- White text on the Dawn gradient (2.0:1 on coral). Gradients never sit under text.
- Emoji or pictograph characters as icons. Mascots. Sounds.
- Sponsored tiles, affiliate links, promotions or third-party defaults in Aki's own UI.
- Uppercase tracked micro-labels, weight 300, text under 11 px.
- Fake terminal chrome, "Good evening!" heroes, marketing copy inside the product.
- Infinite animation, except a real progress indicator or a running timer.

## References: what we took, and why

| Source | Taken | Why |
|---|---|---|
| **Arc** | The sidebar as the home of tabs and spaces; a command bar that finds an open tab before opening a new one. | Vertical tabs and spaces are Aki's structure; the command bar removes duplicate tabs. Not taken: Arc's gradient-heavy space theming. |
| **Raycast** | The palette model: favourites when empty, recents, commands, web search as the fallback; every shown shortcut is bound. | It is the best working example of "show only what works". |
| **Linear** | Few tokens, calm density, a contrast setting that is part of the system. | A small token set is what lets two developers on two platforms match. |
| **Things 3** | Whitespace, restraint, one type voice, sparing colour. | Shows that "premium" is mostly removal. |
| **Apple Safari** | The start page as optional sections of real data; the Privacy Report as one count, not a dashboard. | Same honesty rule as ours, and the right size for the ad-block status. |
| **Nothing OS** | Monochrome with a single deliberate accent; type and spacing carrying the design; icons drawn to one rule. | Proof that a tight rule set reads as taste, and that it works on a phone. |
| **Windows 11 (Fluent)** | Right-aligned native caption controls, 46 x 32 px; Segoe UI Variable; taskbar and Start icon sizes. | Windows users have muscle memory. We follow the platform where it is right and do not ship traffic-light dots on Windows. |

## One mark

The geometric "a" is the Aki mark everywhere. The old Dawn arc (the open spiral in `branding-src/aki-logo.svg`) is retired as a logo; its only survivor is the 2 px Dawn rule. Masters, frames and `.ico` files come from `_tools/build-icon.mjs`, so nothing is redrawn by hand again. Plates use the icon-only tokens `--plate-a/b/c` and `--plate-small` (`#f2784f`, `#ee5a96`, `#7f6cf0`): one step deeper than the `docs/brand.md` gradient because the pastel coral edge is 1.82:1 on a light taskbar and these reach 2.5:1 (see `icon/index.html`, section 8). They exist for the app icon only; everywhere else `docs/brand.md` is the single source; the brand gradient stays in the mark on dark surfaces, in the rule and in the Start tile.

Places that must change:

| Where | Change |
|---|---|
| `branding-src/` | Replace `aki-logo*.svg`, `aki-wordmark*.svg`, `aki-icon*.svg` with `design/icon/aki-mark*.svg`, `aki-plate*.svg`; delete `aki-icon-3d.*`. |
| `tools/branding/generate-branding-icons.py` | Render per-size frames from the flat masters (small plate at 24 px and below), take the frame list from `icon/index.html` section 7, use the private masters for `pbmode.ico` and `PrivateBrowsing_*`. Delete `render-3d-icon.sh`. |
| `configs/branding/*/` | `firefox.ico`, `firefox64.ico`, `pbmode.ico`, `VisualElements_*`, `PrivateBrowsing_*`, `logo*.png`, `wizWatermark.bmp`, `content/about-logo*.svg`, `about-wordmark.svg`, `firefox-wordmark.svg`, `MacOSInstaller.svg`. `surfer.json` `backgroundColor` becomes `#17131F`. |
| `src/zen/about/` | About logo (`zen-about.css`, `zen-about.inc.xhtml`). Keep the "Based on Zen Browser" credit. |
| `src/aki/launch/` | Launch animation: the mark reveal draws the "a" (ring, then stem), then the 2 px rule sweeps. Cap at 1.2 s, skippable. |
| `src/aki/welcome/` | Welcome splash mark. |
| `src/aki/media/aki-media.css` | Uses the old logo asset; check. |
| `tools/aki-setup/ui/aki-icon.png`, `logic.rs` | Installer window icon and side image from the new frames. |
| Android | `res/drawable/ic_launcher_fg.xml` (the "a" scaled to .70, so its farthest point sits at 33 dp from centre, inside the 66 dp safe circle: 52 dp wide, 48% of the 108 dp canvas), `ic_launcher_bg.xml` (flat `#17131F`), and add a monochrome layer to `mipmap-anydpi-v26/ic_launcher.xml` from `aki-mark-white.svg`. Splash icon the same. |
| Website, README, `docs/assets/akibrowser-*.svg` | Mark, favicon, social image. Deferred with the website. |
| Window tray / jump list | Gecko uses `firefox.ico` and `pbmode.ico` from the exe; nothing separate. Needs a build to verify. |

## Tokens (summary)

Full set, light, dark and private: [`tokens.css`](tokens.css). In browser chrome use `tokens-chrome.css`, the same values with every name prefixed `--aki-`, so nothing collides with Firefox or Zen variables.

| Group | Tokens |
|---|---|
| **Type** | `--font-ui` system stack (Segoe UI Variable on Windows, Roboto/system on Android, Noto Devanagari and Kannada as fallbacks). Sizes `--t-2xs` 11, `xs` 12, `sm` 13, `md` 14, `lg` 16, `xl` 20, `2xl` 28, `3xl` 40, `display` 56. Weights 400, 500, 600 only. Line height 1.15 / 1.4 / 1.55. `--track-display` -0.02em at 28 px and up. Tabular numerals everywhere. |
| **Space** | 4 pt: `--s-1` 2, `s-2` 4, `s-3` 8, `s-4` 12, `s-5` 16, `s-6` 24, `s-7` 32, `s-8` 48, `s-9` 64. |
| **Radius** | `--r-sm` 6 (chips, tab rows), `--r-md` 10 (buttons, fields), `--r-lg` 14 (cards, panels), `--r-xl` 20 (sheets, palettes). At most two per screen. |
| **Elevation** | Flat first: a 1 px `--border`. `--shadow-1` for resting cards, `--shadow-2` for popovers and sheets only. No shadow for hierarchy, no blur for depth. |
| **Icons** | Sizes 12, 14, 16, 20 only. 18 px grid, 1.5 px stroke, round caps and joins, 2 px corner on rectangles, outline by default and filled only for an active state. Resting 70% opacity, hover 100%, disabled 35%. |
| **Density** | Rows 32 / 40 / 48; touch 44 / 48. Minimum target 32 px mouse, 48 dp Android. |
| **Colour** | Roles, not colours: `--bg`, `--surface`, `--surface-2`, `--hover`, `--pressed`, `--border`, `--border-strong`, `--text`, `--text-muted`, `--text-faint`, `--accent-text-*`, `--accent-fill` / `--on-accent-fill`, `--focus`, `--ok`, `--warn`, `--danger`. |

**Light** is warm paper (`#f4f2ee`) with white cards and ink text `#17131f`; the primary button is an ink fill with white text. **Dark** is a graphite `#100f14`; the primary button is coral `#ff9e7a` with an ink label. **Private** is dark and deeper (`#0a090e`) with violet (`#b4a9ff`) replacing coral: the same layout, one colour cue. Every text pair is computed AA or better; borders on controls and the focus ring are at least 3:1.

Brand constants (not roles): `#ff9e7a`, `#ff7eb0`, `#8d7bff`, accent `#59d0ff`, ink `#17131f`. The 13 files that use the older "Dawn Line" values (`#ff9688`, `#ee7fc0`, `#aa7de6`) move to these.

## Motion spec

| Token | Value | Use |
|---|---|---|
| `--dur-instant` | 80 ms | press, selection, icon opacity |
| `--dur-fast` | 140 ms | hover, tooltip, pill, tab close |
| `--dur-base` | 220 ms | tab open, panel in, state change |
| `--dur-slow` | 360 ms | space switch, sidebar fold, sheets |
| `--ease-out` | `cubic-bezier(.16, 1, .3, 1)` | everything that enters, moves or settles |
| `--ease-in` | `cubic-bezier(.7, 0, .84, 0)` | everything that exits, at 70% of the enter duration |

- **One family.** `--ease-in` is the mirror of `--ease-out`. No third curve. No overshoot: Zen's JS springs already use `bounce: 0`, so the CSS and JS motion match.
- **Compositor only.** `transform`, `opacity`, `translate`, `scale`. Never animate `width`, `height`, `margin`, `box-shadow` or `filter` on anything larger than a control.
- **Stagger** at most 30 ms and six items.
- **Interruptible.** Every transition can be reversed mid-flight from its current value; a second click never leaves a half-state.
- **Reduced motion.** One root `@media (prefers-reduced-motion: reduce)` rule sets durations to about zero and stops looping animation. It does not reach motion driven from JavaScript (the space switch, the wash crossfade, anything run by Zen's Motion library), so all JS motion asks one helper, `AkiMotion.reduced()`, which wraps `matchMedia("(prefers-reduced-motion: reduce)")`, and jumps to the end state when it is true. No JS animation calls `animate()` without it. Android follows the system animator scale. State changes still happen; only the travel is removed.
- **Budget.** The launch mark is capped at 1.2 s and skippable. Nothing animates forever.

## Brand decisions

The remit for these was delegated to the designer. Each is a decision plus the market reason for it. Who we are winning against: users of **Arc** (shutting down 22 Dec 2026, no account, spaces muscle memory), **Zen** (our upstream; vertical tabs and workspaces, no AI, ~500k users), **Brave** (ad-blocking default, but a crypto/ads business model many distrust), **Firefox** (signed, trusted, updated — blocking off by default, no spaces), **Vivaldi** (feature maximalism, heavy UI) and **Dia** (where Arc's team went: AI-first, closed). We ship **Windows and Android first**, are **India-aware** (lakh digit grouping, Devanagari and Kannada fallbacks, low-end phones, data cost), and treat **students and developers as the first audience**. The wedge is **honest and ad-free**: blocking that is built in and shown truthfully, and a UI that never sells the user. Legal rules (MPL headers, the "Based on Zen Browser" credit, no Mozilla/Firefox marks, no confusingly similar names) live in `CLAUDE.md`, not here.

| # | Decision | Market reason |
|---|---|---|
| **Mark** | A geometric, single-storey lowercase **"a"** (a ring plus a stem, redrawn from the old arc; see "One mark" above), on a Dawn plate for the app icon and unplated on dark surfaces. No mascot, no spiral, no 3D. | A single letterform is legible at 16 px on a taskbar and recognisable next to Arc's circle, Zen's zigzag and Brave's lion. A mascot would read as playful; our buyer wants a tool. One mark is also two developers' worth of assets, not twenty. |
| **Palette** | Dawn gradient `#ff9e7a → #ff7eb0 → #8d7bff`, cyan accent `#59d0ff`, ink `#17131f`, warm-paper light and graphite dark. **No yellow or green in the brand.** Status colours (`--ok` green, `--warn` amber, `--danger` red) are semantic, separate from the brand, and appear only in status icons and status text, never as decoration, fills or accents. | Warm coral-to-violet is ours at a glance and avoids Firefox's orange, Brave's orange, Opera's red and the generic SaaS blue/purple. Keeping yellow and green out of the brand means the window-control dots (coral, sun, sky) are the only decorative use of those hues, so the corner reads as a deliberate signature. A status colour never competes with it because it only ever marks a state. |
| **Wordmark** | A **drawn lowercase "aki"** built on the same geometry as the mark (`icon/aki-wordmark.svg`), not a font set in a name. | A browser's name appears in the installer, the About box and the website; a drawn wordmark stays consistent across all three and across platforms where the system font differs. Lowercase is quieter than a shouted logotype, matching the "calm tool" position against Vivaldi's loud branding. |
| **Naming** | **Plain English names** for every feature: "Resting tabs" not "Sleep Saver", "Ad blocking" not "Shield", start pages **Quiet / Launchpad / Columns / Ledger / Workbench** ("Spaces" is the feature name only, so the start page that shows each space as a column is called Columns; its code id is already `columns`), window controls **Dawn dots / Windows**. No invented product nouns, no "AI" on extractive features (per plan decision P). | Our audience includes first- and second-year students and second-language readers; a name that says what it does needs no learning and translates cleanly. Invented nouns ("Boosts", "Glance", "Split") are Arc/Zen's game and raise the switching cost we are trying to lower. Not calling local text features "AI" keeps us honest when Brave and Dia over-claim. |
| **Voice** | **en-GB / Indian spelling**, sentence case, specific verbs, **no exclamation marks**, no "seamless / powerful / supercharge", no marketing copy inside the product. Numbers name their source. | India and most of the Commonwealth write "organise" and "colour"; matching that signals the product was built for them, not localised as an afterthought. Plain, sourced copy is the visible form of the honesty wedge — it is what Firefox's and Brave's marketing do not do in-product. |
| **Type** | The **system UI stack** (Segoe UI Variable, Roboto, San Francisco), with Noto Devanagari and Kannada fallbacks; weights 400/500/600 only; tabular figures everywhere. No bundled display font. | A bundled font is weight in a ~90 MB installer we advertise as light, and a licence to track. The system stack renders instantly, matches each OS, and already carries Indic scripts on the devices we target. Tabular figures stop counts from jittering as they update — the ad-block number is on screen a lot. |
| **Motion** | **Settles, never bounces.** One easing family, compositor-only, under 400 ms, off under reduced motion. The signature details (`signature.html`) are the only flourishes, and each earns its place. | "Calm and adult" is the gap Arc (playful, springy) and Vivaldi (busy) leave open. Restrained motion also runs well on the low-end Android hardware our first users carry — bounce and blur are exactly what drops frames there. |
| **Packaging** | One ink-and-Dawn look that **follows the system theme by default** (light is the fallback when the OS gives no preference; Settings > Appearance offers System, Light and Dark, with System selected), a ~90 MB Windows installer, Android adaptive icon with a monochrome layer, a launch mark capped at 1.2 s and skippable. | "Very light" is a measurable promise against Vivaldi and Chrome bloat and a real benefit on student laptops and phones. A skippable, short launch respects people who open a browser twenty times a day; a monochrome Android layer makes us a first-class citizen of themed Android home screens, where Brave and Firefox look foreign. |

Positioning line (for the team, not for shipping copy): **Aki is the honest, ad-free browser that keeps your tabs in Job, Work and Home — built light, for Windows and Android first.** "Ad-free" here describes **Aki's own interface** only: no ads, no sponsored tiles, no affiliate links. It must never be shipping copy about the web, because plan decision E bans promising zero ads. Shipping copy says **"blocks ads and trackers by default"** (and, when the owner's device test supports it, "including most on YouTube"), never "ad-free browsing". The three pillars behind it (research E §6) are **Clean web**, **Spaces that stay**, and **Light**.

## How to use this

Start from the tokens, not from a screenshot. A mockup in this folder is the intent; the CSS variables are the contract. If you need a value that is not here, ask the designer before adding it.
