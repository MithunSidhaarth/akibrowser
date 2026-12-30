# Tara Indic fallback: 10-minute checklist for the Reviewer

Run on the first built `tara.exe`. Background and source analysis: `tara-indic-fallback.md`. Use a throwaway `TARA_CONFIG_DIR`.

## Setup
- [ ] Save the shortcut script from `tara-indic-fallback.md` as UTF-8 **with BOM** (or use PowerShell 7). Run it. Expect 5 `.lnk` files in `Start Menu\Programs\TaraFontTest`.
- [ ] Start Tara. Expect the 5 Notepad entries to appear (rescan if not).
- [ ] Customize → new group named `ಕನ್ನಡ`.
- [ ] Note: Windows build, DPI, which look.

## Checks (repeat at 100% and 150% DPI; one dark and one light look; each of the 4 layouts)
| # | Do | Expected |
|---|---|---|
| 1 | Look at the 4 tile labels (Kannada, Hindi, Tamil, Telugu) | Real letter shapes, conjuncts joined (ಕ್ಯಾ). No boxes, blanks or `?` |
| 2 | Look at `Notes ಕನ್ನಡ mixed` | "Notes" and "mixed" stay in Geist; only the Kannada changes font |
| 3 | Paste `ಕನ್ನಡ` in search | The box shows the letters; the matching app is listed; no crash |
| 4 | Repeat 3 with `हिन्दी`, `தமிழ்`, `తెలుగు` | Same as 3 |
| 5 | Type `Notes` | The mixed entry is found |
| 6 | Open the `ಕನ್ನಡ` group | Folder title readable, not clipped |
| 7 | Look at the tall marks (Kannada, Telugu) in a label and in the search box | Not cut at the top or bottom; they don't touch the next line |
| 8 | Close and reopen Tara | The group name is intact (UTF-8 in `config.json`) |

## Result
- All pass: fallback works; no embedded Indic font needed.
- Any tofu: add a `Nirmala UI` fallback in the Slint text styles, rebuild, retest. Still tofu: embed a Noto Indic face (size not measured; payload cap 1.5 MB).
- A crash or no result in 3 or 4: report to Dev 1 as a search bug (`search.rs` non-ASCII).
- Attach a screenshot of each row. Remove the test shortcuts: `Remove-Item -Recurse "$env:APPDATA\Microsoft\Windows\Start Menu\Programs\TaraFontTest"`.
- One machine is not proof for others. Windows 10 is not claimed.
