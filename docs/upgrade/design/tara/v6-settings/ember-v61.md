# Ember as the lead and default look (v6.1, piece 2)

For Dev 1 (`Look`, config default) and Dev 2 (`app.slint`). Token values are in `../v3/looks-data.js` (changed, see section 1). **Not run in Slint.** I have not seen the 17 December capture itself; I used the values the Manager passed on (accent #ff3524, mono labels, `tara@os ~ %` prompt). If Dev 3's capture differs, its pixels win and I will adjust.

## 1. Token changes (Ember only)

| Token | Was | **Now** | Why / check |
|---|---|---|---|
| `acc` (accent fill, switch track, bars) | `#ff4a2e` | **`#ff3524`** | 17 December accent. vs glass (worst of g1..g3): **4.16:1** (needs 3). `on` `#1a0706` on it: **5.37:1** (needs 4.5) |
| `acct` (accent-small: rings, text, bars) | `#ff6a4d` | **unchanged** | text on glass 5.34, ring vs selected well 5.93 |
| `rim` | `rgba(255,74,46,.55)` | **`rgba(255,53,36,.55)`** | follows `acc` |
| `bloom` | `rgba(255,61,18,.10)` | **`rgba(255,53,36,.12)`** | follows `acc`, a touch stronger |
| `ar` | `255,61,18` | **`255,53,36`** | RGB triple of `acc` |
| new field `lab` | none | **`'GM'`** | label font is Geist Mono. Other looks: no `lab` (Geist). Terminal already has `lf:'GM'` (all text mono) |
| new field `prompt` | none | **`'tara@os ~ %'`** | panel header, section 3 |

`g`, `t`, `t2`, `dim`, `off`, `chip`, `track`, radius (26 / 12) are unchanged. `looks-data.js` also: Ember is now **first** in the list; `later:1` removed (Paper is selectable); Paper and High contrast blurbs changed (wording list). Full recompute for all ten looks: `contrast.md`, **no failures**.

## 2. Lead and default

- Picker order: **Ember, Dawn, Terminal, Midnight, Paper / Forest, Harbor, Sunset, Graphite, High contrast** (Ember top-left).
- Default `look` for a **new** install (no saved `look` key) = `"ember"`. Anyone who already saved a look keeps it. Dev 1/Dev 2: the saved value wins; only the missing-key fallback changes.

## 3. Mono labels, with the weights that exist

Geist Mono statics bundled: **400, 600, 700** (no 500). So in mono text:

| Role | Weight |
|---|---|
| Tab, segment label, row label, switch word | **400** (unselected), **600** (selected) |
| Group heading, footer buttons, disclosure | **600** |
| Title / prompt | **600** |
| Helper text, "Now using", privacy line | **Geist 400** (sentences stay proportional: easier to read and it keeps the terminal feel to headings and controls) |

Why 400, not 600, for every label: six rows of 600 mono reads as a shout and loses the selected state. Selected is the only 600 in a row, so it stands out. If the real build looks too thin at 1x, raise unselected to 600 only in **tabs and segments** (Dev 2's call).

**Tile names stay Geist 12/500 in every look, including Terminal and Ember.** This keeps the 12 px floor: "Terminal" in Geist 12 is about 46 px, which fits a 57.6 px tile. (Mono would need 11 px.) Mono is for headings, labels, the prompt and buttons only; tile captions are the exception.

Tabs in mono: 13 / 400 (selected 600), not 14: 31 characters x 7.8 = 242 px, plus padding, fits the 312 px inner width. Geist looks keep 14.

## 4. The prompt header (Ember; Terminal may reuse it)

Replaces the "Settings" title when `look.prompt` is set:

`tara@os ~ % settings▌`

- `tara@os` in `acct`, 600; `~ %` in text-2, 400; `settings` in text, 600; then a block caret `acc`, 9 x 18.
- Geist Mono 15 / 600 (title size 20 is for the Geist title; the prompt is a line, not a headline).
- Caret blinks with steps (1.06 s, 50%) when Motion is Fluid or Calm; **static** when Motion is Off or Windows reduced animation is on.
- Accessibility: the header's accessible label is "Settings", not the prompt text. The caret and prompt are decorative.
- Contrast: `acct` on glass 5.34, text-2 and text are high. All pass (`contrast.md`).

## 5. Finish notes for Ember

Rim and bloom use the new red. The selected look-cell "well" (black 22%) and the 2 px `acct` ring apply as in v6.1 piece 4. Primary button (Back to desktop) = `acc` fill with `on` label (5.37). Scanlines stay Terminal-only (Ember has none).
