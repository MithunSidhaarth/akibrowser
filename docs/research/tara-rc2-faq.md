# Tara RC2: 8 plain FAQ entries (Releases page and site) (DRAFT)

Written for: a non-technical visitor. No "never", "free", "safe" claims, no speed/memory figures, Windows 10 not claimed.
Based on `dev2/tara-features` @ `8d16117`. **[CONFIRM]** = verify on the RC2 exe before publishing.

**1. Is it safe?**
We can't promise that, so here is what we can show. Tara is an early version, it is unsigned, and the source code is public so anyone can read it. It has no networking code, and the Releases page lists a SHA-256 so you can check your download is the file we built. Run it if you're comfortable with that; if not, wait for a later version.

**2. Why is it unsigned, and why does Windows warn me?**
Signing a program costs money and paperwork that this early version doesn't have yet, so Windows doesn't know who made it and may show "Windows protected your PC". Check the SHA-256 first. If it matches, choose "More info", then "Run anyway". If Smart App Control blocks it completely, please wait for a signed version.

**3. Does it send my data anywhere?**
Tara has no networking code, so it doesn't send anything itself. One thing to know: if you press Enter on text that isn't an app, Tara hands that text to your browser (as a web address, or a search: on DuckDuckGo, or on your browser's own search if it is Firefox-based), and the browser does the networking. What you type in that case goes to the browser, so don't type anything private into the search box.

**4. How do I uninstall it?**
If you used the installer: Settings, Apps, Installed apps, Tara, Uninstall. It installs for your user only, no admin needed. If you used `tara.exe` on its own: quit Tara and delete the file. Your settings stay in `%APPDATA%\Tara` until you delete that folder. The uninstaller also removes Tara's start-up entry if Start with Windows was on.

**5. How do I turn off Start with Windows?**
It is off until you turn it on. To turn it off: click the TARA button at the top right, find "Start with Windows" and choose Off. Tara removes its start-up entry when you do.

**6. What does it read from Windows?**
Your Start-menu list of apps, your wallpaper (once, when Tara starts), and how often you open each app (from Windows' own records, the UserAssist keys under your user registry, plus the launches you make from Tara). If the Now playing widget is shown, Tara also reads the title and artist of what is playing from Windows' media controls and shows them on screen; this is kept in memory only, not saved, and there is an option to hide the titles. If you add the System widget, Tara reads the battery, drive letters, drive names and available space when it opens; this is kept in memory only, not saved or sent. Your settings and those counts are saved in `%APPDATA%\Tara\config.json` on your PC.

**7. Which Windows versions work?**
Built and run on Windows 11. Windows 10 hasn't been tested, so we can't say. Windows only; no Mac or Linux version.

**8. Where is the source?**
https://github.com/MithunSidhaarth/tara. Tara's own code is MIT. It is built with Slint, used under the Slint Royalty-free licence, and the fonts are under the SIL Open Font License. Full list: `THIRD-PARTY-LICENSES.txt`.

## Notes for the Manager
- **RC2 branch has no installer:** `installer/tara.iss` exists on `dev2/tara-rc1` and the spike branch, not on `dev2/tara-features`. The RC2 tag needs it merged, or the release will have `tara.exe` only (and FAQ 4 should then drop the installer line).
- The installer script says `MinVersion=10.0`, so it will install on Windows 10. FAQ 7 still says "untested", which is true.
- Entry 1 deliberately avoids the word "safe" as a promise; it says what is and isn't shown.
