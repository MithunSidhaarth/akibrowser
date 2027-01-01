# Widgets tab, v6.1 (piece 3)

Mock: `panel.html?tab=widgets` (`&look=ember|dawn|terminal|...`, `&wfull=1` no room, `&opt=clock|np|claude` options open, `&layout=monolith`). Shots: `shots/widgets-*.png` (1x and `@2x`).

## Row anatomy (panel inner width 312, 360 outer)

Two lines per row, so name, size and move controls all fit without truncation.

| Line | Content | Numbers |
|---|---|---|
| 1 | Name (14/500) + options chevron (Clock, Now playing, Claude usage only) on the left; "On"/"Off" word 13/600 + switch 40x24 on the right | row min-height 52 (off) |
| 2 (only when On) | "Size" label 13/400, S/M/L segment, "n of N", Move up, Move down | line height 40; segment 3 x 40 = 120 + 2 padding; move buttons 36x36 with 8 gap |

Row padding 12 x 12, gap between rows 8. Nine widgets, all off = 9 x 52 + 8 x 8 = 532; the body scrolls, header/tabs/footer stay pinned.

Fit check on line 2 (312 - 24 padding = 288): Size 34 + 8 + seg 122 + 8 + "n of N" 44 + 8 + 36 + 8 + 36 = 304. Too wide by 16, so "Size" label is 13px with no gap after it (seg starts at 42) and "n of N" is 13px: measured in the mock at 1x, 2x, and 175% (780x439 viewport), no clipping. Slint build: verify with the real Geist/Mono metrics.

Single-line alternative (if Dev 2 prefers one line per row): switch 40 + name (min 88) + seg 96 (3 x 32) + arrows 64 + gaps = 312. Tighter; names like "Claude usage" need 96+. Not recommended.

## Behaviour

- Master "Widgets" switch at the top. Off: rows stay visible but every control is aria-disabled and dimmed.
- **No room** (`wfull=1`): banner under the master row, text "No room for more widgets. Make one smaller or turn one off." `role="status"`. Off switches get `aria-disabled="true"`, still focusable, `aria-describedby` points at the banner. On switches stay live.
- Move up disabled on first, Move down on last (`aria-disabled`, focus stays put).
- Layouts Monolith, Ribbon, Classic: Widgets tab rows disabled, helper "This layout doesn't show widgets." (same line appears in Appearance under Layout).
- Options (chevron, `aria-expanded`, panel below line 2):
  - Clock: face, segment "Digital | Analog".
  - Now playing: "Hide titles" switch. Only shown when Now playing is On.
  - Claude usage: two text fields, placeholders "Label" and "Second label". Field names to come from Dev 2's exact list.

## Keyboard and screen reader

- Switch: `role="switch"`, name = widget name, Space/Enter toggles, state read as On/Off.
- Size segment: `role="radiogroup"` labelled "Size, <widget>"; options named Small, Medium, Large (visible S/M/L); Left/Right select, Home/End jump.
- Move up / Move down: buttons named "Move <widget> up" / "Move <widget> down". After a move, focus stays on the same button and a polite live region says "<widget> moved to position n of N". If the button becomes disabled at the end, focus moves to the other move button.
- Options disclosure: chevron button, `aria-expanded`, `aria-controls`.

Why: two lines keep every control at 36-40 px touch size inside 312 px without abbreviating names.
Unverified: none of this has run in Slint; pixel numbers are from the HTML mock.
