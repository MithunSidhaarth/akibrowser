# Aki v2.0: design direction

Shared document: Researcher 1 (market and Gecko feasibility) and the Designer (look, tokens, wireframes). DRAFT. Layout feasibility is by reading the repo; **no Gecko tree is here, everything is UNVERIFIED until a build.**

## 1. Constraints (from the Designer, apply to every concept)

Tokens only (`tokens.css`; chrome copies `--aki-*`), spacing 2/4/8/12/16/24/32/48/64, radii 6/10/14, type 11–28 px. Dawn is an accent, never a fill. Motion: `transform`/`opacity` only, 80/140/220/360 ms, off under reduced motion. Sidebar 220–360 px with no overlap at 100/125/150% text. Keep the real `.titlebar-max` for Snap Layouts. No fake counts, never "ad-free", system fonts only, MPL headers and the "Based on Zen Browser" credit kept.

## 2. Why layout matters for switching (Researcher)

- A familiar layout wins Chrome/Edge switchers; a new one wins enthusiasts. Dia launched without a sidebar on the bet that a person could switch "at 10am on a Tuesday", then started adding Arc features back (Dia design strategy, TechCrunch Nov 2025).
- Removing a density option is punished: Safari macOS 26 dropped the compact tab bar and restored it in 26.4 (MacRumors).
- Chrome 146 added native vertical tabs (snippet only), so the sidebar alone is no longer a differentiator; what is in it is.
- Arc ends 22 Dec 2026 and its users need a home; Edge users are angry about pushed AI and removed features (see `feature-ideas.md`).

## 2b. Competitive bar: Brave, Vivaldi, Opera, Edge (Researcher, 2026-12-21)

**Evidence is thin:** four pages opened (Vivaldi 7.6 press, Windows Latest on Edge, and two with no usable content); the rest is search snippets, marked below. No independent 2026 Vivaldi review was found.

| Browser | Customization | Praised | Disliked | Copy / avoid |
|---|---|---|---|---|
| **Brave** | Fixed Chromium UI; little skinning (background knowledge). | Built-in blocking, lower RAM, clean UI (G2/Capterra, snippet). | Leo AI hard to remove, toggle ignored (Brave forum threads, snippet); Rewards clunky. A reported paid "Origin" bare build is **unconfirmed** (Decrypt, 403). | Copy a one-click bare mode. Avoid AI/crypto surfaces that ignore the off switch. |
| **Vivaldi** | Highest: tab bar movable top/left/right/bottom and tool placement (Vivaldi 7.6 press, opened); start-page widgets and speed dials (snippet). | Promotional only. | Overwhelming settings (background knowledge, unsourced). | Copy "move the bar anywhere" only through Rail/expanded. Avoid hundreds of toggles. |
| **Opera / GX / Neon** | GX themes, sounds, RAM/CPU/network limiters (snippet). Neon is a paid agentic browser (~$19.90/month, snippet). | GX limiters (Laptop Mag, snippet). | Neon: no extensions, crashes (snippet); GX redesign "takes away my customisation" (Opera forum, snippet). | Copy honest resource limits (fits Sleep Saver). Avoid gimmicks, sounds, a paid AI tier. |
| **Edge** | Vertical tabs liked; Sidebar/Collections partly being removed (Windows Latest, opened). | Vertical tabs; Chrome shipped its own in 2026, so no longer unique (snippet). | New tab opens a full Copilot UI by default, duplicated in the sidebar; Copilot cannot be fully removed (Windows Latest, opened). | Copy polished vertical tabs with working keyboard and drag. Avoid AI in the address bar or new tab page. |

**Table stakes (8):** solid vertical tabs (pin, drag, folders, search); built-in blocking on by default; a real AI off switch with full removal; light/dark/accent plus start-page presets; reliable import; tab sleeping with a visible memory view; shortcut editing plus a command bar (check Zen's first); split view and tab groups (Zen ships both).

**Where Aki can clearly win (5):** (1) a real AI-free default with full removal; (2) quiet by default: no ads, rewards, crypto, partner tiles or nags (a policy, not code); (3) Gecko keeps full uBlock Origin where Chromium's MV3 limits it; (4) curated, contrast-safe customization (about 12 dials) between Vivaldi's overload and GX's gimmicks; (5) honest resource reporting with no invented numbers (`ChromeUtils.requestProcInfo` in Gecko 161 is UNVERIFIED).

**For the CEO:** accept losing the Vivaldi power-user crowd for "calm and curated" (recommended yes); no paid or "bare" tier (recommended: everything free).

## 3. Three concepts (Researcher's feasibility; Designer draws the wireframes)

| | A. Rail | B. Two-line header | C. Canvas |
|---|---|---|---|
| Idea | Collapsible 48 px icon rail; Zen's expanded sidebar one key away; title + domain in the URL; one centred bar (open tabs first, scoped to the space). | Chrome-like top tabs, spaces as a segmented control; vertical optional. | Compact mode default; a small title/domain pill; tab list on edge hover. |
| Gain | Spaces stay legible; ~200 px more page than the 248 px sidebar (verify at 1366×768). | Lowest switching cost. | Maximum page area. |
| Risk | Hidden titles hurt 15+ tab users: expand toggle must be obvious and remembered. | Discards what Aki is; `ZenVerticalTabsManager` forces vertical, so a Zen/engine patch is likely. | Low discoverability; a 4 px hover edge fails the 32 px target rule. |
| Gecko | Mostly chrome CSS/JS: `cmd_zenToggleSidebar`, `src/zen/urlbar/*`, `src/aki/design/`. Unverified: Windows drag regions on a 48 px rail. | Needs patching tab strip and drag code. | Exists as prefs (`zen.view.compact.*`); native `ZenMouseTracker` on Windows UNVERIFIED. |

**Recommendation: A.** About 80% already exists as Zen behaviour, it keeps spaces and vertical tabs, and it fits the Designer's "deepen two ideas, not five" (the sidebar as the product, plus the space-scoped bar). B stays a possible later opt-in; C stays reachable through compact mode.

Default rule to test, not assume: rail below 1440 px wide, expanded above. Most student laptops are 1366 px. Both must be one visible toggle away.

## 4. Craft details with measurable values

1. Hit targets ≥ 32 px (`--aki-hit`); rail items 40×40 on a 48 px rail; edge-hover zone ≥ 8 px. Test: automated DOM walk for clickable elements under 32 px.
2. Three row heights only: 32 / 40 / 48. Test: computed `height` of `.tabbrowser-tab`.
3. Focus ring 2 px solid with 2 px offset, ≥ 3:1 against both backgrounds; tab order equals visual order.
4. Do not animate `width`: translate an inner panel. Frame-time capture at 60 fps.
5. Bar opens < 100 ms; results update < 50 ms after a keystroke; every shown shortcut has a handler.
6. Empty states: one sentence plus one action, no sample data.
7. Windows text: Segoe UI Variable, weights 400/500, no transform on text containers (fractional pixels blur ClearType); screenshot at 100/125/150%.
8. Scrollbars thin (`scrollbar-width: thin`), thumb ≥ 3:1; `zen-omnibox.css:689` hides one: list which lists must keep a thumb.

## 5. Not yet checked

Edge, Vivaldi, Linear, Things 3 and Raycast layouts were not researched here (background knowledge only). Zen's backdrop blur in compact mode (`zen-compact-mode.css`, 42 px) exceeds north-star's one-blur rule.

## 6. Designer's section

Written for: the CEO and the devs who would build A. Wireframes (A rail, A expanded, B, C; light and dark): `docs/upgrade/design/features/v2-layouts.html`. Nothing here is verified in a build.

**Recommendation: A, the Rail.** It deepens the two ideas Aki already owns (spaces and the space-scoped bar) instead of adding a third, and nothing in it moves on its own. B is a later opt-in; C is not now.

**Token mapping (no new colours).**

| Part | Tokens |
|---|---|
| Rail | width 56 px; `--aki-surface`; 1 px `--aki-border` right edge; cells 32 px, `--aki-r-md`; icon 18 px |
| Active space | `--aki-surface-2` cell, icon `--aki-text`, edge `inset var(--space-edge) 0 0 var(--space-colour)`; **new token `--space-edge: 3px`** |
| Centred bar | max 420 px, 32 px tall, `--aki-r-pill`, `--aki-surface-2`, text `--aki-text-muted`, Ctrl+L hint `--aki-text-faint` at 11 px (the floor) |
| Window dots | 12 px dots in 32 px cells, vertical stack, same colours and states as the v1.2 hand-off |
| Space light | unchanged: 7% light / 6% dark with the contrast clamp, applied to the rail and canvas surround |
| Motion | fold and unfold 360 ms (`--aki-dur-slow`), `--aki-ease-out`, transform and opacity only; instant under reduced motion |

**Dawn rule.** Dawn stays an accent, never a fill: the Dawn dots, the Dawn line (loading, page edge), the filled shield, and the space dot. The rail itself is paper or graphite. No gradient on the rail, the bar or the cells.

**Layout rules.** Rail 56 px; expanded 220 to 360 px (v1.2 sidebar unchanged). The bar truncates with an ellipsis, never wraps, and shows the title first and the domain second. Cells never overlap at 125% and 150% text; the rail's labels live in tooltips, so text size does not change its width. Must pass `_tools/audit-layout.mjs` extended to the rail before build.

**Fallbacks.** If a vertical dot stack breaks Windows hit-testing, the rail starts below a 28 px drag strip (CSS `-moz-window-dragging: drag`), with the dots in the strip. If the rail hides tab state the CEO wants (resting, playing), add a favicon strip as its own concept; not drawn.

**What this does not do.** It does not show tab titles in the collapsed state, and it adds no new feature, so it should not be sold as one.

## 7. Open decisions

Agreed with the Designer (2026-12-21), wireframes in `docs/upgrade/design/features/v2-layouts.html`:
1. Rail width **56 px** (32 px cell + 12 px inset each side; 48 crowds the 3 px space edge). Replaces the 48 px used above.
2. Rail below 1440 px, expanded at 1440+; the user's choice is remembered; the toggle is always visible.
3. Window dots stack vertically at the top in 32 px cells; the real maximise control stays for Snap Layouts. Drag regions are plain CSS (`-moz-window-dragging`, used throughout `src/zen`), so a no-drag stack plus a 28 px drag strip is buildable. Whether Windows hit-testing behaves on a vertical stack is UNVERIFIED (needs a build).
4. Active-space edge becomes a token: `--space-edge: 3px`.
**Open for the CEO:** the rail shows spaces only. If tabs must be visible in a collapsed state, that is a favicon-strip concept and needs its own wireframe.
