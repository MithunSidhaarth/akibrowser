# Aki 2.0.1 UI batch — spec

Mock: `features/v201-ui.html` (shot `features/shots/v201-ui.png`). Sample data. Everything below needs a build to verify.
Rules: baked colours (no backdrop-filter or blur), motion is transform and opacity only, reduced motion collapses durations, every string must already exist in the product. Tokens are the `--aki-` names in `tokens-chrome.css`.

## 1. Dawn dots, top-left
- Three dots in the first row of the sidebar, left aligned. Three 32 px cells, 12 px dots, row height 32 px.
- Order and colours: pink, coral, violet. These are the Dawn dots from `handoff-window-controls.md`. Do not change that spec; this only fixes the position.
- Files: `src/aki/window-controls/aki-window-controls.css`.

## 2. Space switcher with names
- Replaces the icon-only row at the foot of the sidebar. Three equal columns. Each: 6 px colour dot + space name, 12 px, ellipsis, `min-width:0`.
- Selected: name in `--aki-text`, weight 500, with a `--aki-surface` highlight, radius `--aki-r-md`, 36 px tall. The highlight moves with `translateX`, 360 ms, `--aki-ease-out`.
- Space light: mix the space colour into `--aki-bg` at 7% (light) / 6% (dark). Fall back to 3%, then 0%, if `--aki-text-faint` drops below 4.5:1 on the result.
- Files: `src/aki/sidebar/aki-sidebar.css`.

## 3. Quiet start page, empty state
- Remove the coral "Add quick tab" button.
- Show the search field and one line under it: "Ad blocking is on".
- Add " · {n} trackers stopped in the last 7 days" only when a real number is readable. Hide it if not; never estimate. (strings-rc1: "Trackers stopped, last 7 days: {n}" is the product wording, use that exact phrase.)
- **Amendment (empty profile):** not intended to leave no way to add one. Show the existing "+ Add" tile (the same one used when tabs exist: glyph "+", label "Add", `aria-label` "Add quick tab") as the only item in the quick-tab row, quiet style: `--aki-surface`, no coral, no fill. In `quiet.js` the condition `list.length && addable` becomes `addable`. Clicking it opens the existing "New quick tab address" field. No new strings.
- Keep the 2 px Dawn line. Files: `src/aki/newtab/themes/quiet.html`, `quiet.js`.

## 4. Private window
- Pill, top right of the toolbar: text `--aki-accent-text-violet`, background `--aki-surface`, 24 px tall, padding `0 12px 0 8px` (`--aki-s-4` right, `--aki-s-3` left; this replaces the values in my earlier message, which used the wrong token steps), `margin-left:auto`, `flex:none`, `white-space:nowrap`, 12 px medium, gap 8 px. The host name inside gets `min-width:0` and an ellipsis. The label "Private" is never cut; the host goes first.
- Banner: under the tab list, 8 px gap. Background `--aki-surface`, padding 12 px (32 px right for the close button), radius `--aki-r-md`. Shown once per profile. Close button inset 12 px.
- Copy: title "Private window". Body: "Aki does not save history, cookies or form entries from private windows. Downloads and bookmarks you make are kept. Your network and the sites you visit can still see what you do." This is the Android private-tab text from `strings-rc1.md` §7 with "tabs" changed to "windows". **Needs a Manager check that the desktop string exists or is added.**
- Night line: 2 px, `linear-gradient(90deg, --aki-dawn-violet, --aki-dawn-cyan)`, 8 px above the address field.
- Files: `src/aki/private/aki-private.css`, `AkiPrivate.mjs`.

## Not in this batch
The Ctrl+K style palette seen in the private window is unapproved; Manager is checking whether it is Zen's.
