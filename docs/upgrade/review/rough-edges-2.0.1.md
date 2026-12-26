# Rough edges — Aki v2.0.1 pass (Dev 2)

**Build under test:** v2.0 installer **build #37** — run `51802416479`, SHA
`7c8c9283af74d607705c65a30e9cec2c36f97f9f`, `AkiBrowser-Setup.exe`
(99,998,596 bytes). Branch of this doc: `dev2/rough-edges` (off `origin/main`
`42ba13a`; the installer's `7c8c928` is `main` at build time).

**Method.** Ran the extracted `aki.exe` headless over Marionette in a
**throwaway** profile (never `%APPDATA%\aki`), seeded a little real history
(archive.org, bbc.com, github.com, en.wikipedia.org), and captured full
browser-window screenshots of every start-page theme, Settings, and a private
window. Screenshots are in [`shots/rough-2.0.1/`](shots/rough-2.0.1/). Each
finding below names a **file:line cause**.

**Honesty caveats (read before acting):**
- **Light/dark scheme in the shots is a test artifact, not a product default.**
  Headless defaults to the OS (dark) scheme, and mid-run I toggled
  `layout.css.prefers-color-scheme.content-override`, so some shots are light and
  some dark. **No finding here is "wrong in light/dark mode"** — scheme was not
  controlled. Layout/content findings stand; scheme claims were dropped.
- **Private-window data guard CONFIRMED holding.** In the private window
  `window.__akiNewtab.tiles` is `undefined` — history does **not** reach the
  tile data bridge (matches the earlier build-#37 check). Finding #5 is a
  *separate* path (launchpad's own `localStorage` cache), not a bridge leak.
- Functional gates already verified on this build (ETP strict locked,
  managed-org banner hidden, uBO bundled, no bridge-level private leak) are
  **not** re-litigated here; this pass is about looks / feel / small breakage.

---

## Top 10 by user impact

| # | Rough edge | Where | Sev |
|---|------------|-------|-----|
| 1 | Start-page tile **favicons render as blank white boxes** for any site without a cached page-icon (GitHub proven; hits every theme, every user with history) | [bridge:140](../../../src/aki/newtab/aki-newtab-bridge.js#L140) | High |
| 2 | **The privacy win is invisible** — tracker stat is ~always `0`; launchpad prints a literal **"0 trackers blocked"** (wrong grammar, never hidden) | [launchpad.js:221](../../../src/aki/newtab/themes/launchpad.js#L221) | High |
| 3 | **Ugly auto tile/favorite labels** — "Bbc", "En", "Github" (host-cased) across every theme | [bridge:140](../../../src/aki/newtab/aki-newtab-bridge.js#L140), [launchpad.js:55](../../../src/aki/newtab/themes/launchpad.js#L55) | High |
| 4 | **Account & Sync still uses Mozilla Firefox Accounts** — no Aki/override endpoints anywhere in `prefs/` — contradicts the de-Mozilla / privacy pitch | `prefs/` (no override) | High |
| 5 | **Launchpad shows your most-visited sites in a private window** via chrome:// `localStorage` cache (bridge data is correctly withheld; this path isn't) | [launchpad.js:28-38](../../../src/aki/newtab/themes/launchpad.js#L28-L38) | Med-High |
| 6 | **Default start page (quiet) feels sparse** — wordmark + search + tiles, then a large empty lower half | [quiet.html](../../../src/aki/newtab/themes/quiet.html) | Med |
| 7 | **Columns: empty spaces are vast empty voids** — "No tabs in Work yet." + a lone bottom button over ~600px of nothing | [columns.html](../../../src/aki/newtab/themes/columns.html) | Med |
| 8 | **Focus-timer ring is inconsistent & loud** — bright magenta ring in launchpad, thin grey ring in columns; magenta clashes with the dawn palette | [launchpad.html](../../../src/aki/newtab/themes/launchpad.html) / [columns.html](../../../src/aki/newtab/themes/columns.html) (Focus widget) | Med |
| 9 | **Search placeholder copy differs per theme** — four different voices ("…jump to a shortcut", "Search or enter address", "Search every space…", "Search, open a tab, or type /") | each theme's html/js | Low-Med |
| 10 | **Sidebar tab titles hard-truncate** with no ellipsis/fade — "BBC News - Breaking r", "Web browser - Wikipe" (inherited Zen chrome) | Zen sidebar CSS | Low-Med |

---

## Detail

### 1. Blank favicon boxes on tiles — High
Tiles set `icon: "page-icon:" + origin + "/"`
([bridge:140](../../../src/aki/newtab/aki-newtab-bridge.js#L140)). The
`page-icon:` protocol only returns something once Places has cached a favicon
for that origin; until then the tile shows an **empty white square**. GitHub's
tile is blank in quiet, columns and workbench
([theme-quiet-light.png](shots/rough-2.0.1/theme-quiet-light.png),
[theme-columns-light.png](shots/rough-2.0.1/theme-columns-light.png)). A new
user's first tiles are the most likely to be un-cached — worst case at the worst
time. **Fix:** fall back to a monogram chip (workbench already draws letter
avatars — reuse that) when the page-icon is missing/empty.

### 2. The privacy win is invisible — High
[launchpad.js:221](../../../src/aki/newtab/themes/launchpad.js#L221):
`$("blocked").textContent = st.trackersBlocked + " trackers blocked" + …` — no
zero-hide, no sample filter, no singular/plural. So launchpad permanently reads
**"0 trackers blocked"** ([theme-launchpad-light.png](shots/rough-2.0.1/theme-launchpad-light.png),
and in the private window [private-start-fixed.png](shots/rough-2.0.1/private-start-fixed.png)).
quiet already does this right ([quiet.js:53-55](../../../src/aki/newtab/themes/quiet.js#L53-L55): hides at 0, "blocked today").
Deeper cause: the count comes from `nsITrackingDBService`, which uBO shadows
(it blocks at the network layer first), so the number is near-always 0 in every
theme — **the browser never shows evidence it's protecting you.**
**Fix now:** merge the existing `fix/launchpad-tracker-stat` (Option A) to stop
the "0" line. **Fix properly:** source the stat from uBO's own blocked count (or
combine both) so the hero privacy number is real and non-zero.

### 3. Ugly auto labels — High
Tile titles are the bare host ([bridge:140](../../../src/aki/newtab/aki-newtab-bridge.js#L140)
`title: host`), run through launchpad's `prettyName`
([launchpad.js:55](../../../src/aki/newtab/themes/launchpad.js#L55)). Result:
"Bbc", "En" (from `en.wikipedia.org`), "Github". Looks unfinished on every
theme. **Fix:** derive the label from the page title (first segment) with a small
host→brand map for the common ones; fall back to host only when there's no title.

### 4. Account & Sync is Mozilla's — High (decision needed)
Settings → **Account and sync** offers "Sign in … everywhere you use Aki" and
Sync ([settings-main.png](shots/rough-2.0.1/settings-main.png)). There are **no**
`fxaccounts` / token-server / sync `serverURL` overrides in `prefs/`, so this is
inherited **Firefox Accounts** — a Mozilla account, data to Mozilla servers,
and a Mozilla-branded sign-in flow. For a browser whose pitch is privacy-first
and de-Mozilla'd, that's a contradiction, and Mozilla may also reject a
non-Firefox client. The visible de-Mozilla work (logos, "More from Mozilla")
didn't reach the account layer. **Fix/decision for the CEO:** (a) stand up Aki
sync infra, (b) hide Account/Sync entirely for 2.0.1, or (c) accept and
document that Sync = Mozilla FxA. *Not verified: whether sign-in actually
completes at runtime — only that no override exists.*

### 5. Launchpad exposes most-visited sites in a private window — Med-High
The bridge correctly withholds tile data in private (`__akiNewtab.tiles` is
`undefined`). But launchpad keeps its Quick tabs in chrome:// `localStorage`
(`aki.launchpad.shortcuts`) and **auto-seeds them from history**
([launchpad.js:28-38](../../../src/aki/newtab/themes/launchpad.js#L28-L38)).
chrome:// `localStorage` is profile-global, so a private window renders those
cached shortcuts — your most-visited sites — anyway
([private-start-fixed.png](shots/rough-2.0.1/private-start-fixed.png)). Only
affects launchpad (default is quiet) and only after it's been used, so not every
user — but it's exactly the surprise a privacy browser must not ship. **Fix:**
skip the localStorage read (or render an empty/incognito dock) when
`PrivateBrowsingUtils.isWindowPrivate(window)`.

### 6–7. Sparse default + empty columns — Med
quiet ([theme-quiet-light.png](shots/rough-2.0.1/theme-quiet-light.png)) puts
everything in the top third and leaves the rest blank; columns
([theme-columns-light.png](shots/rough-2.0.1/theme-columns-light.png)) renders
empty spaces as ~600px voids with a lone "Go to Work" button at the bottom.
First-run impression is "unfinished." **Fix:** vertically center/compact the
content, or add a light empty-state (quick actions, recent, a tip) so the page
doesn't read as broken.

### 8. Focus-timer ring inconsistent & loud — Med
launchpad draws a bright **magenta** ring around 25:00; columns draws a thin
**grey** one. The magenta clashes with the dawn gradient and the two themes
disagree. **Fix:** one shared Focus widget style, ring tint pulled from the dawn
accent token.

### 9. Placeholder copy differs per theme — Low-Med
Four different search placeholders across four themes — inconsistent product
voice. **Fix:** one string (or a shared variable) for the start-page search.

### 10. Sidebar tab-title truncation — Low-Med
Sidebar entries hard-cut mid-word with no ellipsis/fade
([theme-launchpad-light.png](shots/rough-2.0.1/theme-launchpad-light.png)).
Inherited Zen chrome, but visible every session. **Fix:** `text-overflow:
ellipsis` / fade mask on the sidebar tab label.

---

## Doc/code drift (not user-facing, but fix before release notes)
- **Default start theme is `quiet`**, not `launchpad`
  ([aki-newtab.yaml:10](../../../prefs/zen/aki-newtab.yaml#L10),
  [aki-newtab-shell.js:8](../../../src/aki/newtab/aki-newtab-shell.js#L8)).
  CLAUDE.md §3/§4 still say launchpad.
- **There is no `board` theme.** The shipped set is
  `launchpad, quiet, columns, workbench`
  ([aki-newtab-shell.js:6](../../../src/aki/newtab/aki-newtab-shell.js#L6); the
  Settings picker matches). Any unknown id (incl. "board") silently renders
  quiet. CLAUDE.md §4 lists "board" — stale; it's `workbench`.

## Not verified this pass
- True light/dark product defaults (scheme not controlled — see caveats).
- Whether Account/Sync sign-in actually completes (only prefs inspected).
- Real tracker-count dynamics behind uBO.
- Non-start-page chrome polish beyond the sidebar (window controls, menus).
