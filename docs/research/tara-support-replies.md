# Tara: 10 likely first-week questions with 2-line replies (DRAFT)

Written for: whoever answers GitHub issues (owner or Manager). Plain, honest about limits, no "free/safe/never", no promises of fixes or dates. Replies marked [CONFIRM] need checking on the release exe before use; if it turns out untrue, change the reply, not the facts.

**1. "Windows says 'Windows protected your PC' / SmartScreen blocks it."**
Tara is unsigned, so Windows doesn't recognise it yet. Check the SHA-256 on the release page; if it matches, choose "More info", then "Run anyway".

**2. "Smart App Control won't let me run it at all."**
Smart App Control blocks unsigned programs with no "Run anyway" button, and we can't change that for now. Please wait for a signed version, or turn the feature off only if you are comfortable doing so (it cannot be turned back on without resetting Windows).

**3. "My antivirus flagged it as a virus."**
Unsigned, brand-new programs are often flagged by reputation checks. Don't run it if you are unsure; check the SHA-256 first, and if it matches, the source is public to read. If you'd like, send us the scanner's name and the message so we can report a false positive.

**4. "Alt + Space does nothing / another app uses it."**
Only one program can hold a shortcut, and another app (PowerToys Run, for example) may already have it, so Tara can't take it. Quit that app or change its shortcut, then restart Tara; there is no hotkey setting in this version, and you can still click Tara on the desktop. In this version (0.1.0) Tara shows no message when the key is taken, so it may just look like nothing happens.
[Version 0.1.1 and later, only once the card ships and is checked on screen: "Tara tells you each time it starts and can't use the keys: a card says 'Alt + Space is already in use', and Got it closes it. It appears on every launch while the key is taken."]

**5. "Alt + Space no longer opens the window menu."**
Right: while Tara runs it uses that shortcut. Quit Tara to get the window menu back.

**6. "Some of my apps have no icon / are missing."**
Tara reads the Start-menu list, so an app with no Start-menu entry won't appear, and some apps give Tara no usable icon. Tell us the app name and how you installed it (Store, installer, portable) and we'll look; no promise yet. [CONFIRM what a missing icon looks like]

**7. "Does it work on Windows 10?"**
We built and ran it on Windows 11 only, so we can't say. If you try it, tell us your Windows version and what happened.

**8. "Start with Windows doesn't work."**
It is a setting (the TARA button at the top right, "Start with Windows", Off / On) and is off until you turn it on. If it is on and Tara doesn't start at sign-in, tell us your Windows version and whether you moved `tara.exe` after switching it on (the start-up entry points to where the program was then; switch it off and on again to refresh it).
To check: `Get-ItemProperty HKCU:\Software\Microsoft\Windows\CurrentVersion\Run -Name Tara` shows the path if it is on.

**9. "It only shows on my main monitor / didn't update after I changed my wallpaper."**
Yes, in this version Tara uses the main screen only and reads the wallpaper once at start-up. Quit and start Tara again after changing the wallpaper.

**10. "Is it sending my data? Why did it open my browser?"**
Tara has no networking code. If you press Enter on text that matches no app, it hands that text to your browser (as an address, or as a DuckDuckGo search), and the browser does the networking, so don't type anything private there. The README's Privacy section lists everything Tara reads.

## Also keep ready (shorter)
- "Where are my settings?" -> `%APPDATA%\Tara\config.json`; delete the file to reset.
- "How do I uninstall?" -> Settings, Apps, Tara. Your settings folder stays until you delete it.
- "Can I get a Mac/Linux version?" -> Not in this version; Windows only.

## How to reply
Ask for: Windows version, how Tara was installed, what they clicked, and a screenshot **without** personal data. Never ask for passwords, tokens or the contents of `config.json` beyond the lines in question. Don't promise dates or fixes. Thank them and link the FAQ. For anything that sounds like a security hole (e.g. a way to run a program through the search box), ask them to report privately to the owner, not in a public issue.
