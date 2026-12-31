# How to verify Tara yourself (one page; for the Releases page and README) (DRAFT)

Written for: anyone who downloaded Tara. Copy-paste only. Open PowerShell: press the Windows key, type PowerShell, press Enter. [CONFIRM the Start-with-Windows entry location on the release exe]

## 1. Check your download is the file we built
Go to the folder where you saved the files, then:
```
Get-FileHash .\TaraSetup.exe -Algorithm SHA256
Get-Content .\SHA256SUMS.txt
```
The long hash from the first command must match the `TaraSetup.exe` line in the second, letter for letter. (Do the same for `tara.exe` if you use it on its own.) If it does not match, do not run it, and tell us.

## 2. See that Tara has no network connections
Start Tara and use it for a minute, then run:
```
$p = (Get-Process tara).Id
Get-NetTCPConnection -OwningProcess $p -ErrorAction SilentlyContinue
Get-NetUDPEndpoint   -OwningProcess $p -ErrorAction SilentlyContinue
```
Nothing printed means Tara has no open connections or listening ports at that moment.

Or with Resource Monitor: press the Windows key, type `resmon`, press Enter. Open the **Network** tab, tick `tara.exe` under Processes. Look at **TCP Connections** and **Listening Ports**: there should be no rows for tara.exe.

Limits, honestly: this is a snapshot, not a recording; run it a few times, including while you search. If you press Enter on text that matches no app, Tara opens your browser, and **the browser** (a different program) goes online. That is expected and not Tara's connection. For the strongest check, block Tara in Windows Firewall (as Administrator):
```
New-NetFirewallRule -DisplayName "Tara block test" -Direction Outbound -Program "$env:LOCALAPPDATA\Programs\Tara\tara.exe" -Action Block
```
Use Tara; it should work the same. Then remove the rule:
```
Remove-NetFirewallRule -DisplayName "Tara block test"
```
(If you did not use the installer, change the path to where `tara.exe` is.)

## 3. Check Start with Windows
It is off until you turn it on in Tara's settings. To see if Tara has a start-up entry:
```
Get-ItemProperty HKCU:\Software\Microsoft\Windows\CurrentVersion\Run | Out-String -Stream | Select-String Tara
explorer shell:startup
```
The first line prints a Tara line if the setting is on and nothing if it is off. The second opens your Startup folder; if you used the installer's start-up option there will be a `Tara` shortcut. Both off means Tara will not start by itself. To turn it off, switch it off in Tara's settings (or delete the shortcut).

## 4. See what Tara saved
```
Get-Content "$env:APPDATA\Tara\config.json"
```
That file is all Tara saves: your layout choices, groups, hidden apps and how often you opened each app. Delete the file to reset.

## 5. Uninstall cleanly
Installed with the installer: Settings, Apps, Installed apps, Tara, Uninstall. Or:
```
& "$env:LOCALAPPDATA\Programs\Tara\unins000.exe"
```
Used `tara.exe` alone: quit Tara (its menu, Quit) and delete the file.
Then, to remove your settings too, and check the start-up entries are gone:
```
Remove-Item "$env:APPDATA\Tara" -Recurse
Get-ItemProperty HKCU:\Software\Microsoft\Windows\CurrentVersion\Run | Out-String -Stream | Select-String Tara
```
The last line should print nothing. If it prints a Tara line, switch Start with Windows off in Tara before uninstalling next time, or remove that entry by hand. [CONFIRM whether the uninstaller removes it]
