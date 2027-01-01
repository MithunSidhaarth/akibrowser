# Tara: 4 requests from hands-on v0.1.0 use, and how comparable apps handle them

Written for: the Manager, then Dev 2 (items 1-3) and Dev 1 (item 4). Research only, no code read beyond what is stated. Evidence is web search, mostly forum posts and changelogs, so treat product details as "reported", not verified. **Not researched** (no usable result in this pass): Start11 and Widget Launcher; do not cite them in public text.

## 1. Tara goes behind the app you open (desktop layer by design)
- **Rainmeter:** three modes per skin: On Desktop (stays visible even on Show Desktop, Win+D), Bottom (behind windows; reported hidden by Win+D), and normal/top. Users pick; the default for skins is behind windows. [Sources: Rainmeter forum threads, HowToGeek "keep a skin from hiding when you show desktop".]
- **Fences:** sits on the desktop layer; double-click the desktop hides/shows fences and "Peek" (Win+Space, Fences 4) brings them up on demand. [Stardock release note, forum.]
- **Windows 11 widgets board / Start menu:** a flyout opened by a key, closes when you launch something. It does not stay behind apps.
- **Pattern:** desktop-layer tools are reached by an explicit "show me" gesture; flyouts close after launch. Nobody returns automatically after an app opens.
- **Recommendation (smallest first):** keep desktop-layer as the default (it is the product). Make the gesture obvious: Alt+Space already brings Tara forward. Dev 2 to confirm what the existing "When Tara opens: Start hidden" (overlay mode) does after launching an app, since that may already be the flyout behaviour. Then consider one opt-in: "Hide after I open an app" for overlay mode. Do not add a timer or window-watcher just to pop Tara back: that is polling other windows.
- **Risk:** any feature that watches which app is in front reads other windows' state; that is a new read and a new About/README line. Avoid "always on top" wording (claims).

## 2. Widgets can't be moved
- **Windows 11 widgets:** drag a widget by its header to a new slot in the pinned section; fixed grid, three sizes (Small/Medium/Large, per widget); the board itself is not freely positionable.
- **Rainmeter:** skins are free-floating; Draggable toggled per skin; a "Keep on screen" option exists. (Snap-to-edge was not confirmed in this pass.)
- **Fences:** drag fences anywhere, resize; "Layout & Snapping" options and layout snapshots (saved arrangements).
- **Recommendation:** reorder on a fixed slot grid first (drag to swap slots, or up/down buttons as the keyboard path), saved in `widgets_list` order. Free-floating drag and resize second. Smallest useful: move up / move down in the TARA panel (no pointer maths, works with the keyboard, testable).
- **Risk:** low. Position is a new saved setting in config.json (list order or x/y): say so in About/README "settings" line. No privacy cost.

## 3. Widgets should auto-fit the screen (size, scale, resolution)
- **Windows 11 widgets:** fixed card sizes; the board adds columns on wider displays (reported, preview builds). No per-widget scaling by the user.
- **Rainmeter:** no automatic fit: authors multiply sizes by a `Scale` variable; users can force 100% by overriding Windows DPI scaling for Rainmeter.exe; skin zoom exists. Per-monitor DPI is a known pain.
- **Fences:** "preserve my desktop layout by scaling fence groups" option; users still report breakage when monitors have different scaling, fixed by restoring a layout snapshot or signing out and in.
- **Lesson:** "auto" layout across mixed-DPI monitors is where comparable tools break. Tara only uses the main screen, which avoids the worst case.
- **Recommendation:** smallest version: compute the widget area from the main screen's work area and scale factor at start-up and on reveal (Tara already checks 1366x768 and smaller), clamp sizes to a minimum, and scroll when it cannot fit. Re-measure after a resolution or scale change on reveal, no polling. Do not promise "fits any screen": say "fits the main screen" and test 1366x768, 1920x1080 at 100/125/150%.
- **Risk:** claims only. No "any resolution" or "perfect" wording; built-and-seen on the sizes actually tried.

## 4. Several selectable themes (Dev 1: Dawn, Ember, Terminal on dev1/tara-foundation)
- **Rainmeter:** themes = whole saved sets of skins/layout; switch from a list. **Fences:** few colour/transparency options plus paid themes. **Windows 11:** light/dark/accent follows the system.
- **Recommendation:** a small picker in the TARA panel with names shown as words plus a colour swatch, applies at once, saved as one string. Ship only looks that pass contrast on a light and a dark wallpaper; follow the system's reduced-motion setting. A light look needs its own contrast check.
- **Risk:** the "Terminal" look and any mock-only text (usage trackers, account names, prompt lines) must not ship as real data; labelled sample where fake. Confirm the font licence for any new font (Geist Mono already covered: `tara-geist-mono-licence.md`). The count "N looks" only if counted on the built exe; overlaps the existing Layout (4) and Icons (3) rows, so name the picker precisely.

## Order I would ship
1. Widget move up/down (item 2, small, safe). 2. Clamp-and-scroll fit plus re-measure on reveal (item 3). 3. Look picker with the looks that pass checks (item 4). 4. Decide item 1 after Dev 2 confirms what Start hidden already does; add only an opt-in "hide after launch".
All four need a README/About update if they add a saved setting or a new read.
