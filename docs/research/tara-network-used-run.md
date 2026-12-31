# Tara network test: used run + firewall block (15 minutes)

Goal: turn the weak idle PASS (`tara-network-test-result-1.md`) into evidence for "Tara makes no network calls". Two runs: **A** used by hand (10 min), **B** the same with all outbound traffic blocked (5 min). For the Reviewer or the CEO. Not run yet.

## Before you start
- Use a Windows 11 PC, a **release** exe if one exists (else debug; say which). Copy it to a scratch folder, e.g. `C:\TaraTest\tara.exe`. Do not test the installed Tara.
- If Tara is already running (your own installed copy), close it from its menu first, or accept that Alt + Space may not register in the test copy.
- Throwaway settings, so your real config is untouched. In every PowerShell window you use:
  ```powershell
  $env:TARA_CONFIG_DIR = "C:\TaraTest\cfg"
  New-Item -ItemType Directory -Force $env:TARA_CONFIG_DIR | Out-Null
  ```
- Copy `tara-network-test.ps1` to `C:\TaraTest\run.ps1`. Windows PowerShell 5.1 or 7 both work.
- Optional extra evidence: open TCPView (Sysinternals), filter `tara`, leave it visible.
- Write down: `winver` build, exe path, size and `Get-FileHash` SHA-256, exe type (release/debug).

## Run A: used (10 minutes, normal PowerShell)
```powershell
cd C:\TaraTest
powershell -NoProfile -ExecutionPolicy Bypass -File .\run.ps1 -ExePath C:\TaraTest\tara.exe -Minutes 10
```
When it prints "Watching PID(s)...", use Tara **by hand**, in this order (about 1 minute each; the clock keeps running):
1. **Alt + Space.** Tara comes forward. Press it again (or Esc) to hide.
2. **Search:** type 3 letters of an app; then initials; then letters in order; then "draw" (an intent search). Press Enter on an app to launch it, and close that app.
3. **Layouts:** switch Library, Shelves, Monolith, Ribbon.
4. **Icon styles:** switch all three.
5. **Looks:** open the TARA menu, hover and select Dawn, Ember, Terminal (if built).
6. **Widgets:** open each widget that is built; click, drag, scrub. **Play music** in any player so Now Playing is active; pause and skip.
7. **Sky:** leave the app visible for a minute (the clock tick runs).
8. **Customize:** rename a group (try `ಕನ್ನಡ`), move an app, reset.
9. **Search a web-looking string** (e.g. `example.com`) and press Enter **only if** the browser hand-off exists. Expect your browser to open (a separate process; that connection is the browser's, not Tara's).
10. Leave it idle for the last 2 minutes.

**Expected:** `PASS: no TCP connection or UDP endpoint was owned by tara.exe`. Any line starting `TCP` or `UDP` is a finding: copy it. A `127.0.0.1` UDP endpoint may be a framework detail; any remote address needs an explanation.

## Run B: blocked (5 minutes, **elevated** PowerShell)
Open PowerShell as administrator (Start → type PowerShell → right-click → Run as administrator), then:
```powershell
$env:TARA_CONFIG_DIR = "C:\TaraTest\cfg-block"
New-Item -ItemType Directory -Force $env:TARA_CONFIG_DIR | Out-Null
cd C:\TaraTest
powershell -NoProfile -ExecutionPolicy Bypass -File .\run.ps1 -ExePath C:\TaraTest\tara.exe -Minutes 5 -Block
```
The script adds the rule `TARA-NETWORK-TEST (temporary)` (outbound block for that exe) and removes it when done. Repeat steps 1 to 8 above by hand.
**Expected:** Tara works exactly as in run A (search, layouts, looks, widgets, launching apps). Nothing breaks or hangs. Same PASS line.
**Clean-up check (always):**
```powershell
Get-NetFirewallRule -DisplayName "TARA-NETWORK-TEST*" -ErrorAction SilentlyContinue
```
Expected: no output. If a rule is still there (the window was closed in the middle), remove it:
```powershell
Get-NetFirewallRule -DisplayName "TARA-NETWORK-TEST*" | Remove-NetFirewallRule
```

## Optional: catch very short attempts (admin)
The 2-second sampling can miss a connection that opens and closes quickly. With the block rule in place, Windows logs each blocked attempt:
```powershell
auditpol /set /subcategory:"Filtering Platform Connection" /failure:enable
# ...run B...
Get-WinEvent -FilterHashtable @{LogName='Security'; Id=5157} -MaxEvents 200 | Where-Object { $_.Message -match 'tara\.exe' } | Select TimeCreated, Message
auditpol /set /subcategory:"Filtering Platform Connection" /failure:disable
```
Expected: **no** events mentioning `tara.exe`. Any event is an attempted connection: report the destination.

## Report (paste into `tara-network-test-result-2.md`)
Build and Windows build; exe type and SHA-256; run A and B output; the checklist of steps done; TCPView screenshot (optional); event 5157 result (optional); PASS/FAIL. 
**What PASS lets us say:** "In a 10-minute hand-used run and a 5-minute run with outbound traffic blocked, Tara opened no sockets and worked normally", plus the static fact that no networking crate is in the Windows build. Say it that way; do not say "never".
**What it still does not cover:** other builds, other features added later, and traffic from other processes (the browser, Windows itself). Re-run for each release candidate.
