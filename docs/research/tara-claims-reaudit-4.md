# README on `dev2/tara-features` @ 5289aca vs the claims ledger (re-audit 4)

Read-only; `git show 5289aca:README.md`. Good: #7 fixed (UserAssist under HKCU named, `config.json` counts, DuckDuckGo and the browser hand-off disclosed), unsigned + SHA-256 + Alt+Space disclosures present, no "free"/"safe", Windows 10 only "intended, not verified".

| # | Finding | Severity | Fix |
|---|---|---|---|
| 1 | Privacy says "sends nothing anywhere" / "opens no connections", then describes handing your typed text to a browser/DuckDuckGo. Both can be true (Tara does not connect; the browser does), but the first sentence reads as absolute. | Medium | "Tara itself opens no connections" in the first sentence, as the last paragraph already says. |
| 2 | "A few hundred apps take a few MB" is a memory figure nobody measured. | Medium | Delete, or measure. |
| 3 | Groups listed as "Study … Office & Media"; the RC1 build shows Development, Creative, Social, Games, Web & Files, Utilities, More, Everything else. | Low (branch drift) | Match the group names to the build being released. |
| 4 | No Licence section and no Slint credit; option B needs the About screen or a visible credit. | Medium | Add the licence lines from `tara-text-for-dev2.md`. |
| 5 | Pressing Enter on no match "opens a browser": this is on `dev2/tara-features`, not in RC1. | Info | Fine on that branch; keep it out of RC1 text (done). |
| 6 | "Nothing animates while hidden" next to "clouds move 10 times a second, pause when not front window": consistent, but only code-read. | Low | Keep; verify with the QA pass. |
| 7 | "Sky/Live desktop restarts Tara", "Settings → When Tara opens": UI paths, not checked on screen. | Low | QA pass. |

Note: I ran `git fetch` in `work\\tara-dev1` to see 5289aca (refs only; no checkout, no working-tree change).

> **Correction (2026-12-31):** the "Study" group-name finding in this file is WITHDRAWN. `Study` is a real category in `src/categorize.rs:22` of the build (Manager check). No README change needed for it.
