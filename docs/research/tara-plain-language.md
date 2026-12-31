# Tara for everyone: plain-language copy, jargon list, personas

Written for: the Designer and Dev 3 (site), Dev 1 (app strings), and the CEO. CEO order: "make it look like it could be used by general people too."
Rules: reading level about Class 8; every claim is ledger-backed or marked **[HOLD]** (do not publish until proven) or **[CONFIRM]** (a fact someone must check). The honesty rules still apply: no download button yet, no speed numbers, no Windows 10, widgets are sample data on the site, no "safe" or "private" as bare words.
Everything below is draft copy. Nothing has been run on a release build.

## 1. Copy options

### Hero line (pick one; each is short and says what it is)
| # | Headline | Subline | Evidence |
|---|---|---|---|
| H1 | **Your apps, right on your desktop.** | Tara puts your apps on your wallpaper, behind your windows. Press Alt + Space, type a few letters, press Enter. | Ledger #1-3 (written, not run) |
| H2 | **Find any app in a second.** | Press Alt + Space, type a few letters of its name, press Enter. | **[HOLD]** "in a second" is a speed claim; use H1 |
| H3 | **A start menu that lives on your desktop.** | Tara shows your apps behind your open windows. One key brings it forward. | Analogy only; OK |
| H4 | **Your desktop, with your apps on it.** | Tara keeps your apps under your windows. Press Alt + Space and start typing. | Ledger #1-3 |
Recommendation: **H1** (or H4). H3 helps people who have never heard of an "app drawer" but may raise "is it a Start menu replacement?". Tara doesn't replace anything [CONFIRM: it reads the Start menu list and leaves it in place].

### Three-sentence explainer
> Tara shows the apps on your PC as a tidy board on your desktop, behind whatever you have open. Press **Alt + Space**, type a few letters of an app's name, and press Enter to open it. It runs on your own computer and doesn't use the internet.

Evidence: sentence 1 and 2: README, `windows.rs`, ledger #1-3 (written, not run). Sentence 3: "runs on your own computer" V (static); **"doesn't use the internet" is [HOLD]** until the used and blocked network run passes. Safe wording today: "It has no web results and no account."

### Feature names (plain)
| Today | Plain name | Plain one-liner |
|---|---|---|
| Search by name / initials / letters in order / intent | **Quick find** | Type a few letters of the name, or what you want to do (like "draw"). Apps you open often come first. |
| Four layouts (Library, Shelves, Monolith, Ribbon) | **Four ways to arrange your apps** | Pick the look that suits you: grouped tiles, shelves, one big wall, or a single row. |
| Three icon styles | **Three icon looks** | Glossy, clear glass, or plain white. |
| Looks: Dawn, Ember, Terminal | **Colour themes**: Light dawn, Red, Green-on-black | [CONFIRM built] |
| Sky | **A wallpaper that follows the time** | It changes from morning to night with your PC's clock. |
| Widgets | **Little cards next to your apps** | A clock, a calendar, what's playing, and more. [HOLD: list only those that run] |
| Customize | **Make it yours** | Rename groups, move apps around. |

### FAQ (obvious questions, honest answers)
| Question | Answer (copy) | Evidence / status |
|---|---|---|
| **Is it free?** | "Tara's source code is open on GitHub, and there is no account or sign-in." | V (no account code). **[HOLD]** "free of charge" until the CEO confirms the price and licence (A or B). |
| **Is it safe?** | "Here is what we can say: the code is public, Tara has no networking code, and the installer needs no admin rights. Tara is a first version and not yet code-signed, so Windows may warn you before it runs. You can check the file's fingerprint (SHA-256) on this page." Never "safe" or "virus-free". | V (static) + installer verified on a stub exe, **[CONFIRM]** on the release exe. Signing **[HOLD]** (CEO decision). |
| **Will it slow down my PC?** | "We haven't measured this yet, so we won't promise numbers. When we have, they will be here, with how we measured." | Honest: no CPU/RAM figures exist. Don't say "lightweight". |
| **Does it send my data anywhere?** | "Tara has no networking code, so it has no way to send anything. It reads your Start-menu list and your wallpaper on your own computer." Add "We tested this on a real build" only after the used and blocked run passes. | V static; runtime **[HOLD]** (idle debug run only). |
| **How do I uninstall it?** | "Settings → Apps → Installed apps → Tara → Uninstall. Your settings file stays in `%APPDATA%\Tara`; delete that folder if you want it gone too." | Installer verified on a stub: removes files, shortcuts, uninstall key; leaves settings (Dev 2's README). **[CONFIRM]** on the release. |
| **Which Windows does it need?** | "Windows 11." Add "Windows 10 hasn't been tested" if asked. | **[HOLD]**: say "Windows 11" only after the Windows 11 QA pass; Windows 10 is not claimed. |
| **Will it change my Start menu or my files?** | "No. Tara reads your Start-menu list. It doesn't move or delete your apps." | **[CONFIRM]** against `scan_apps`; the installer touches only its own folder. |
| **What if I don't like it?** | "Quit it from its menu, then uninstall as above. Alt + Space goes back to normal." | **[CONFIRM]** (QA §9: hotkey released on exit) |
| **Why a warning when I install?** | "Windows warns about apps it doesn't know yet. Tara isn't signed yet. Compare the SHA-256 on this page with your download; if they match, you have the file we made." See the SmartScreen wording in `tara-release-day-runbook.md` §9. | V (hedged) |
| **Does it work in my language?** | "Names in Kannada showed correctly in our test. We are still testing Hindi, Tamil and Telugu." | V (Kannada one test); rest **[HOLD]** |

## 2. Jargon on the site and in the app, with plain replacements

### Site
| Now | Plain replacement |
|---|---|
| "Almanac № 0.1", "Plate I", "p. 1", "Admit one № 0001", "Specimen" | Cut or move to a tiny footer detail. A first-time visitor should not need to decode a magazine. "Version 0.1 (first version)" |
| "Illustration, not a capture of the app" | "A drawing of how Tara looks. Not a screenshot." (until real screenshots exist) |
| "Light on purpose · what Tara leaves out" | "What Tara doesn't have" |
| "Browser engine / Web results / An account" | "No web browser inside it. No web search. No account." |
| "The glass is made once, at start-up: your wallpaper is read, a tiny blurred copy is kept, and each pane draws its patch of it." | "The frosted-glass look is made once when Tara starts, from your wallpaper." |
| "baked glass panes" | "frosted-glass panels" |
| "desktop layer", "under your windows" | "on your desktop, behind your open windows" (keep; "layer" goes) |
| Layout names "Library / Shelves / Monolith / Ribbon" | Keep as names, but add what they are: "Library (grouped tiles)", "Shelves (rows)", "Monolith (one big wall)", "Ribbon (a single row)" [CONFIRM what each is in the app] |
| "SHA-256", "cargo run --release", "checksum" | "File fingerprint (SHA-256)" with one line: "Compare this with your download to be sure it's the file we made." Move the build-it-yourself command into a "For developers" line. |
| "Windows SmartScreen will probably warn about an unsigned app" | "Windows may show a warning because Tara is new and not signed yet. Here's what to do." |
| "Pre-release" | "Early version (pre-release)" |
| "Sample data" | "Example information, not your real data" |
| "Time of day · dawn", "drag the dial" | "Try the time of day" |
| "Matching runs on your PC, with no web results" | "Search happens on your PC. Nothing goes to the web." (after the runtime test: until then "no web results") |
| Loader "Reading the sky", "Click to skip" | "Starting up" or remove |

### App strings (from `ui/*.slint`)
| Now | Plain replacement |
|---|---|
| "UTC offset, e.g. +5:30" | "Time difference from your time, e.g. +5:30" (or a city picker) |
| "YYYY-MM-DD" | "Date" with a date picker, or "e.g. 2027-03-15" |
| "Second zone", "Add a name and offset" | "Another time zone", "Add a city or person and their time" |
| "Motion" | "Animations" |
| "Sky background is off. This wakes when it is on." | "The moving sky is off. Turn it on in Customize." |
| "Replay welcome" | "Show the welcome again" |
| "Hide titles / Show titles" | "Hide app names / Show app names" |
| "Focus", "Focus minutes" | "Timer", "Minutes" |
| "Drives" | "Storage" |
| "For you", "Apps I use", "Most used" | "Suggested", "My apps", "Most used" (keep) |
| "Couldn't read" | "Couldn't read this. Try again." |
| "TARA menu, choose a look" | "Tara menu: change the look" |
| Look names: Dawn / Ember / Terminal | "Light", "Red", "Green on black" (keep the current names too, in smaller text) |
| "EVERY APP, ALWAYS ON DISPLAY" (welcome) | "Your apps, on your desktop" ("every app" and "always" are unverified) |

### Mock-only terms (the Ember and Terminal drops; do not reach users as written)
| Now | Plain replacement |
|---|---|
| "csage", "Claude usage tracker", "5h and weekly bars", "reset countdown", "plan tag" | If kept: "AI usage" with the name of the product, "this 5-hour window / this week", "resets in 2h". Only for people who use that tool. Hide the widget unless it's found. |
| "account 1…", "hide account names" | "Account 1", "Hide email addresses" (see P-1: never the raw email) |
| "~/…", prompt lines, "[ ... ]" bracket headers, "$", LED digits, ghost digits, "tokens" | These belong to the Terminal look only. Keep them out of the default look and out of all marketing copy |
| "Frost material", "baked", "edge light", "grain", "corner-tab" | Design-doc words; never on the site or in the app |
| "tabular", "conjuncts", "tofu", "Reserved Font Name", "OFL", "Skia" | Docs and notices only |

## 3. Three ordinary users, what each must see in 5 seconds

| | **Ananya, 19, engineering student** | **Rakesh, 38, office worker (bank back-office)** | **Meena, 42, parent at home** |
|---|---|---|---|
| Day | Many apps, notes, lab software; often 15 windows open; shared hostel laptop | A few work apps; locked-down laptop; Excel and a browser; little time | One family PC; kids' apps, WhatsApp web, school sites; not technical |
| Wants | Open things fast; a good look; to show friends | To stop hunting for apps; no risk to the work laptop | An easy start screen; kids can't break it; trust |
| Fear | Slow laptop; weird installs | IT will complain; sending company data out | Viruses; things she can't undo |
| **Must see in 5 seconds** | The headline, **a picture of the real look**, and "press Alt + Space, type, Enter". A visible "Windows 11" | "It stays on my PC, no account, no web", and "needs no admin rights" (likely **[CONFIRM]** with the release exe). A clear "how to remove" | A plain sentence of what it is, "no account, nothing sent", the warning explained, and the uninstall steps. Big text, no jargon |
| Trust cue that helps | Open source on GitHub; a short demo | The installer needs no admin; the file fingerprint | A friendly warning explanation; "you can uninstall in two clicks" |
| What would make them leave | A page that looks like a magazine and doesn't say what the app does; an unexplained warning | Any hint of cloud or an account; admin prompts | Words like SHA-256, cargo, "plate", an unexplained Windows warning |
| First action we want | Read the first section, then watch the demo | Read the FAQ's "data" and "uninstall" answers | Read the FAQ |

Design notes for the Designer: put a real-looking **screenshot or short video of the product** above the fold (labelled as an illustration until a real capture exists); put **one sentence of plain meaning** under the hero; move the "build it yourself" command and "SHA-256" into a "For developers / verify your download" block; keep the almanac style as decoration, not as the way to read the page.

## Open
- The price and licence wording **[HOLD]** (CEO: A or B).
- Whether "Windows 11" can be stated (QA pass).
- Which widgets and looks are built.
- The FAQ's "uninstall leaves settings" must match the final installer.
