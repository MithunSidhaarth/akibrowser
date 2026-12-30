# README section draft: Privacy and licence

Uses only claims from `tara-site-claims-ledger.md` marked V, plus what the licence docs support. Unproven lines are marked.

## Privacy

- Tara has no networking code. It has no browser engine, no web results and no account.
- When you type a web address, your browser does the connecting, not Tara.
- Matching runs on your PC. Tara reads your Start-menu shortcuts and your wallpaper (once, at start-up).
- Settings live in `%APPDATA%\Tara\config.json`.
- Tara does not log what you type. [CONFIRM with Dev 1/Reviewer before publishing: team brief rule; verify in code.]
- [HOLD until `tara-network-test.ps1` passes on a real exe: "Tara makes no network calls." Do not publish before then.]

## Licence

- Tara's own code is MIT. See `LICENSE`.
- Tara is built with Slint, used under its Royalty-free licence. [CONFIRM: CEO choice of option B. If the choice is A (GPL-3.0-only), this paragraph and the badge change.]
  - The About screen shows the Slint badge, as the licence requires. [CONFIRM: Dev 1 adds it.]
- Other libraries and fonts keep their own licences, listed in `THIRD-PARTY-NOTICES.txt` (Skia: BSD-3; Geist, Anton: SIL OFL). [CONFIRM: the final font set, and the 17 crates with no licence text still need upstream text.]
- Windows is a trademark of Microsoft. Tara is not affiliated with Microsoft.
