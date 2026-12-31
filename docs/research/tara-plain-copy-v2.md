# Tara copy v2: "not too techy" (replaces the copy sections of `tara-plain-language.md`)

CEO order: aim at someone who has never heard of a hotkey, Rust or a widget toolkit. Short sentences, no jargon, benefits first. Anything technical goes into an optional **How it works** block for the curious.
Words to avoid in the main copy: hotkey, shortcut key, widget, app drawer, Start menu, desktop layer, Rust, Slint, SHA-256, installer, admin, SmartScreen (explain it instead), checksum, pre-release (say "early version"), sample data (say "example information"), launcher, UI.
Tags: **[HOLD]** do not publish yet; **[CONFIRM]** a fact someone must check; evidence in brackets is from the claims ledger (`tara-site-claims-ledger.md`). Nothing here has been run on a release build.

## Headline and first line
**Your apps, right on your desktop.**
Tara shows your apps on your wallpaper, behind your windows. To open one, press the **Alt** key and the **Space bar** together, type a few letters, and press **Enter**.
[Ledger #1-3: written in code, not yet run. "Alt + Space" is the starting setting.]

## What it does for you (benefits first, four blocks, one line each)
1. **Find an app without hunting.** Type a few letters of its name, or what you want to do, like "draw". The apps you use most come first. [#6-8]
2. **Everything in one tidy place.** Your apps sit on your desktop, behind your open windows, so they are never in your way. [#1]
3. **Make it look the way you like.** Four ways to arrange your apps, three icon looks, and colour themes. [#10-11; themes **[CONFIRM built]**]
4. **A wallpaper that follows the time.** The background goes from morning to night with your computer's clock. [#15]
Optional fifth, **[HOLD: list only the little cards that work in the app]**: little cards beside your apps, like a clock, a calendar, and what music is playing.

## Three sentences (for the top of the page or the store listing)
> Tara puts your apps on your desktop, behind your windows. Press the Alt key and the Space bar together, type a few letters, and press Enter to open one. It has no account and no web search.

[#1-3, #9, #16] Not said, on purpose: "doesn't use the internet" **[HOLD until the used and blocked-network run passes]**.

## Questions people ask (short answers)
**Is it free?**
You can see all of Tara's code on GitHub, and you don't need an account. **[HOLD]** "Free": the price and licence aren't final.

**Is it safe?**
Here is what we can say honestly. Anyone can read the code. Tara has no way to go online. It doesn't need special permission to install. It is a new app, and it isn't signed yet, so Windows may warn you first. [static evidence; unsigned **[HOLD: CEO]**; "no special permission" **[CONFIRM on the release file]**]

**Will it make my computer slow?**
We haven't measured yet, so we won't promise anything. When we have numbers, we'll show them here. [no measurements exist]

**Does it send my information anywhere?**
No part of Tara can go online, so it can't send anything. It only looks at your list of apps and your wallpaper, on your own computer. [static: no networking code. **[HOLD]** "We tested this on a real computer" until the runtime run passes.]

**How do I remove it?**
Open **Settings → Apps → Installed apps**, find **Tara**, and choose **Uninstall**. Your settings stay in a small folder called `Tara` (inside `%APPDATA%`); delete it if you want it gone too. [installer verified on a stub **[CONFIRM on the release]**]

**Which Windows do I need?**
Windows 11. [**HOLD** until the Windows 11 test pass is done. Windows 10 hasn't been tested; do not mention it unless asked.]

**Will it change my files or my apps?**
No. Tara only reads your list of apps. It doesn't move or delete anything. [**CONFIRM** against the code]

**What if I don't like it?**
Close it from its menu, then remove it as above. Alt + Space goes back to normal. [**CONFIRM**, QA §9]

**Why did Windows warn me?**
Windows warns about new apps it doesn't know yet. Tara is new and isn't signed yet. If you downloaded it from this page, you can check it's the right file: see "Check your download" below. [warning hedged; signing **[HOLD]**]

**Does it work with Indian languages?**
Kannada names showed correctly in our test. We are still testing Hindi, Tamil and Telugu. [Kannada: one test at 100%; rest **[HOLD]**]

## Download area (no download yet)
> **Early version for Windows 11. Not ready to download yet.**
> When it is, you'll find it here. Until then, you can read how it works below.
[Only until a release exists; no Download button.]

When a release exists, add: "Windows may show a warning because Tara is new. This is normal for new apps. Check your download first (below), then choose **More info → Run anyway**." And: "If your computer blocks it completely, please wait for a signed version." [**HOLD**: SmartScreen and Smart App Control behaviour for the real file is unrecorded.]

## Optional: "How it works" (a closed section for the curious)
- Tara reads the list of apps in your Start menu and draws them on your desktop, behind your windows.
- The frosted-glass look is made once, when Tara starts, from your wallpaper. [#18]
- The moving sky is drawn from your computer's clock, not from the weather or your city. [#15]
- Tara is written in the Rust language and uses the Slint toolkit. [#17; Slint credit **[HOLD: CEO choice A or B]**]
- Tara has no web browser inside it and no code for connecting to the internet. [#16; static]
- Its settings are stored in a small file in `%APPDATA%\Tara`. [config.rs]

## Optional: "Check your download" (for people who want to be sure)
- Each download has a **fingerprint** (SHA-256). Compare it with the one on this page; if they match, you have exactly the file we made.
- To check on Windows: open PowerShell and type `Get-FileHash` followed by a space and the file's path. [When a release exists.]
- Developers can build Tara themselves with `cargo run --release`. [#19]

## Tone checks
- Sentences are under about 18 words. One idea each. Benefits before how.
- "Early version", not "pre-release". "Example information", not "sample data". "Little cards", not "widgets". "Tara menu", not "TARA menu, choose a look".
- Don't explain Alt + Space as a "hotkey". Say "press the Alt key and the Space bar together". (Show it as keycaps on the site.)
- Don't use "safe", "secure", "private", "fast", "light", or "free of charge" as bare words.

## For the Designer
Keep the almanac look as decoration. First screen: the headline, one plain sentence, and a picture of the product (labelled "A drawing of how Tara looks" until a real screenshot exists). Move the jargon list from `tara-plain-language.md` §2 into practice. Put "How it works" and "Check your download" behind a simple "Show more" so the page reads in 30 seconds.
