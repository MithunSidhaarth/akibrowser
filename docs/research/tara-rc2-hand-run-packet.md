# RC2 CEO hand-run packet and RC1 to RC2 summary

Written for: the CEO (hand-run) and the Releases page (summary paragraph).

## 1. Cover note (3 lines)
1. **Run:** open `CEO-hand-run-sheet-rc2.html` (in `work\tara-artifacts\tools`; the RC1 sheet is superseded). Runs A, B (as administrator), C (Start with Windows) and D (search-box hand-off) on the RC2 `tara.exe`.
2. **Time:** about 25 minutes (A 10 + D inside it, B 5, C 3, setup and cleanup).
3. **Send back:** PASS/FAIL for A and B, results of C and D (and which browser you used), the exe SHA-256, your `winver`, anything odd.

What the new runs prove, and what they do not: A/B show Tara itself opens no sockets while used, including during hand-off (the browser is a separate process and may go online). C shows the startup entry is added and removed and is off by default. D shows the allow-list (only http/https) and flag-safety on the real exe. The "no browser at all / DuckDuckGo fallback" case is **not** tested by the CEO; the Reviewer does it on a clean Windows. Do not claim it until then.

## 2. Plain summary, RC1 to RC2, for the Releases notes
> **What changed since the first build.** You can now choose to have Tara start with Windows; it is off until you turn it on. If you press Enter on something that is not an app, Tara hands it to your web browser as a web address or a search (a DuckDuckGo search, or your browser's own search if it is Firefox-based), and it only opens normal web addresses. Tara still has no networking code of its own. The TARA panel now has an About page that credits the tools Tara is built with, and the README says plainly what Tara reads on your PC. Known limits stay as before: Windows only, unsigned, early.

[CONFIRM] "About page" and "Settings" wording against the RC2 exe; "Settings screen" if the About lives elsewhere.
