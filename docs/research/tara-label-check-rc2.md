# RC2 label check (staged build `fc225cf`: tara.exe 6ac08bdb...2413, TaraSetup.exe 261dfb12...d78f)

Method: string search in `tara.exe` (compiled UI text) and the installer script on `dev2/tara-rc2`; the exe was **not run** here, so this proves the text is in the build, not how it looks on screen.

| Label used in my docs | Where | Result |
|---|---|---|
| "Start with Windows" (FAQ 5, guide, replies) | in-app toggle | **Found in tara.exe** (2 hits). Matches. |
| Installer task "Start Tara when I sign in to Windows" | `installer/tara.iss:65` on `dev2/tara-rc2` | **Matches** the Manager's wording. Not checkable inside the compressed setup exe. My FAQ/guide do not name this task; no change needed. |
| About screen / licences / Slint credit | tara.exe | "About", "Slint" (14), "Licences" and "Open Font" present in the exe; the exact Slint Royalty-free credit line was not found as one string (AboutSlint draws its own text). **Still to confirm on screen** (Reviewer). |
| DuckDuckGo fallback | tara.exe | Present (1 hit). |
| "Alt + Space" help text | tara.exe | Not present as a string: the support reply 4 [CONFIRM] (Tara prints a note) is unverified. |
| Start-up entry | tara.iss + guide | HKCU Run value `Tara` only; uninstall deletes it (per Dev 2's [Code] comments). Guide/replies/FAQ already say this. |
