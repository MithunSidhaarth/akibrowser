# Tara v0.1.1 / v0.2 release notes: skeleton from `v0.2-backlog.md` (no dates, no claims)

Written for: the person writing the next Releases page. Source: `docs/upgrade/design/tara/release/v0.2-backlog.md` (Designer's list, sizes are guesses, nothing built). Extends `tara-v0.2-release-notes-skeleton.md`. **Rule: an item goes in the notes only if it is in the tagged build, the Reviewer passed it, and someone saw it on screen.** Delete every item that does not ship; do not write "coming soon".

## Page template (fill only what shipped)
```
Tara {VERSION}: {one plain sentence naming the main change}

Still an early version for Windows. {keep/drop "pre-release" per the Releases flag}

What's new
{only the items below that shipped, in these plain words}

What's fixed
- {bug as "X used to happen; now Y"}

Good to know (carry over unless changed; re-verify each)
- Windows only; built and run on {Windows versions actually tested}.
- {Not code-signed: SmartScreen may warn; check the SHA-256 in SHA256SUMS.txt.} / {signed by <who>, only if true}
- Tara has no networking code. If you press Enter on text that matches no app, it hands the text to your browser (a DuckDuckGo search, or your browser's own search if it is Firefox-based).
- What it reads: {list, including anything added below}
- Settings live in %APPDATA%\Tara\config.json.

Upgrading: {install over the old version? settings kept? Start with Windows kept? verify first}

Files: TaraSetup.exe, tara.exe, SHA256SUMS.txt. Check: Get-FileHash .\TaraSetup.exe -Algorithm SHA256 and compare with SHA256SUMS.txt on this page.
Licence: MIT; Slint Royalty-free; THIRD-PARTY-LICENSES.txt. Source: https://github.com/MithunSidhaarth/tara
```

## Per-item slots (backlog numbers)
| # | Item | Plain "What's new" wording (only if it shipped) | Must verify first | New disclosure / claim risk |
|---|---|---|---|---|
| 1 | Hotkey setting | "You can change the shortcut that opens Tara (it was fixed to Alt + Space)." | On screen: the keys screen; a bare key and a Windows-reserved key (Win + L, Ctrl + Alt + Del) are refused; "another app has these keys" message is shown; the choice is saved only after it registers; a failure at start is handled | Writes the chosen keys to `config.json`: add to "what it saves". Update the FAQ and support reply 4 (today: no message is shown) and the README Keys table. Do not say "any key works" |
| 2 | Look picker (10 looks) | "Choose from 10 looks in Settings; it applies at once." (Names only as built: Dawn, Ember, Terminal, Midnight, Paper, Forest, Harbor, Sunset, Graphite, High contrast.) | Each look rendered and read on screen; text contrast per look (the Designer's contrast checks are not the build); the picker saves the choice | Saves the look name in `config.json`. High contrast: say "a high-contrast look", not "accessible" until checked. Claim risk: "10 looks" if fewer ship |
| 3a | Claude usage widget | "A card that shows your Claude usage." | The Reviewer's no-credentials grep; it reads only the local usage cache; no email or account name shown ("Account N") | **New read:** a local file outside Tara's folder. Must be disclosed in About, README, release notes and FAQ (what file, shown on screen, not sent, not saved). Off by default. Naming it is a trademark-ish mention: keep the wording factual ("Claude usage") |
| 3b | Screen time widget | "A card that shows how long you have used the computer." (exact meaning as built) | What data source it uses (not found in current code); no process-list or window-title reads | **New read, likely sensitive.** Needs a full disclosure and an opt-in; if it enumerates windows or processes, the "no process list" statement in my reads audit changes |
| 3c | Favourites widget | "A card for your favourite apps." | Uses the existing favourites list only | Low: no new read |
| 4 | Light mode (Paper) | "A light look." | Dark text on light panes on screen, no glow, contrast on a light and a dark wallpaper | Part of item 2: do not announce separately unless it ships alone |
| 5 | About and Licences pass | "The About screen now has a scrollable Licences page and a link to the source code." | Licence text is generated from the real files and matches `THIRD-PARTY-LICENSES.txt`; the Slint credit is still present | Lowest risk. Good first item for 0.1.1 |
| 6 | First-run card | "The first time you open Tara, a card shows how to open apps with the keyboard." | Shown once only, "Got it" dismisses and is remembered; states 2-4 only after item 1 | Stores a "seen" flag in `config.json` |

Suggested order from the Designer: 5, 6, 1, 3 (one card at a time), 2, 4. A sensible **0.1.1** is items 5 and 6 plus bug fixes (small, low risk); **0.2** carries 1, 3 and 2.

## Checks for every release (don't skip)
- Re-run the reads/writes audit (`tara-reads-writes-audit.md`) on the tag: any new read or write must be in About, README, release notes and FAQ before the tag.
- Network runs again on the new exe (used run and firewall-blocked run); say "no networking code" until they pass, never "no network calls".
- Banned words in the text: never, free, safe, light, small, fast, tiny, zero (see `tara-privacy-wording-diff.md`); no speed, memory or size figures; no Windows 10 claim unless tested.
- Hashes come from the published `SHA256SUMS.txt`, never from a dry run.
- Update CHANGELOG.md with the same plain words, and add the new questions to the FAQ and support replies.
