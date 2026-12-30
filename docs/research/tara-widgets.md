# Tara widgets: research

Written for: the CEO and the Designer (mockups come from the Designer), then whoever builds it in Rust + Slint.
Date: 2026-12-30. Research only, no code. Branch `research/tara`.

> **CORRECTION (2026-12-30, see `tara-awwards.md` §4.1):** this doc says Slint has no blur-behind. That is wrong: Slint has `backdrop-blur` on `Rectangle` (Skia renderer only, which Tara uses on Windows). Whether it is in the pinned 1.19.x release is unverified. Read "no blur" below as "unverified, test first".

Tags: **[V]** = read in the Tara repo at `f608c11` (cloned read-only; I have **not** built or run Tara).
**[D]** = from my memory of Windows/Slint/Rainmeter/etc., not re-checked today. Treat as a lead, test before promising.

---

## 0. Answer first

Tara can carry about 10 widgets without breaking its promises, **if** every widget follows two rules:

1. **Event-driven or refresh-on-reveal, never a poll.** Data is read when the OS tells us something changed, or when the drawer is brought forward (Alt+Space), not on a timer.
2. **Offline, no account.** Local clock, local files, local OS state only.

Why: the README promise is "no browser engine, no background polling, no web results" [V README L9-10]. That is the thing that makes Tara different from a Rainmeter/Widgets-board clone.

**Top 5 to mock first:** Now playing, Day arc (sky-synced clock), Focus ring, Month glance, Most-used (already free).

### Promise audit: the README is already slightly ahead of the code

The README says "no background polling" but the code has two repeating timers [V `src/main.rs` L176-199]:
- sky colours every 60 s;
- cloud drift every 100 ms (10 steps/s) whenever the Sky background is on and Motion is not Off.

The README's own "How it stays light" section admits this [V README L96-98]. So the honest wording is **"no network polling, and almost nothing idle"**, not "no polling". Any widget that adds a timer makes that wording worse. Suggest the site and README say "no network, no web results, nothing running while hidden" only once we make the Sky timers pause when the drawer is behind other windows (not checked whether they already do: **unverified**).

---

## 1. Constraints that shape every idea

| Constraint | What it means for widgets | Source |
|---|---|---|
| No blur at run time. Frost = a tiny pre-blurred copy of the wallpaper, each glass pane draws its patch of it | A widget gets frosted glass only if it sits on a **static** backdrop. Sky background already ships `sky-frost` [V `ui/app.slint` L37]. A widget over *moving* content (clouds, live desktop) cannot be truly blurred; it must fake it with a tint. | README L92-95 [V]; Aki v5 rule "baked frost, no backdrop-filter on moving layers" is the same lesson (memory) |
| Slint has no backdrop-blur element **[D]** | Same as above. Don't mock a live blur-behind. Ask the Designer for tint + baked frost + hairline border. | Slint docs, from memory |
| Slint animation is cheap for opacity/position, costly for large animated images/paths | Animate `opacity`, `x/y`, `rotation`; avoid animating big `Path` or full-size `Image` per frame. Arc/ring drawn with `Path` and updated **once a second at most**. | Tara already animates `opacity`, `x`, `y`, `width`, `height` [V app.slint L140-143, L690]; `Path` is used for stars [V L128] **[D: cost claim]** |
| Skia renderer on Windows | Rounded rects, gradients, drop shadows are fine; shadows with big blur are the expensive bit (`drop-shadow-blur` 30px is used on lifted tiles) [V L79] | Cargo.toml [V] |
| Fonts | Geist/Outfit/Inter bundled [V `ui/fonts`], so no font fetch | repo [V] |
| Window is a desktop-layer window pinned under others | Widgets are **not** separate windows; they are panes inside Tara's one window. Good: no extra processes. Limit: they only exist where Tara draws. | `platform::configure_window` [V] |
| Only `chrono` with `clock` feature, no network crate in Cargo.toml | Today the binary **cannot** do HTTP. Anything needing network = a new dependency, which would be visible and would break the promise. | Cargo.toml [V] |
| `windows` crate 0.58 with a fixed feature list | New OS APIs need new feature flags (e.g. `Media_Control`, `Win32_System_Power`). Small, but each adds binary size. | Cargo.toml [V] |

---

## 2. Ranked ideas

Effort: S = about a day, M = 2-4 days, L = a week or more. "Slint" column = what the Designer can rely on.

| # | Widget | What it shows | Data source (offline, no account) | Polling? | Slint feasibility | Effort | Privacy |
|---|---|---|---|---|---|---|---|
| 1 | **Now playing** | Album art tile (colour-washed glass), title, artist, play/pause/next. Art colour tints the card, same trick Tara already uses for icon colours [V `backdrop.rs` "icon colours"] | Windows media session API (`GlobalSystemMediaTransportControlsSessionManager`) **[D]**. Works with Spotify, browsers, VLC. Local, no account. | **Event-driven** (`MediaPropertiesChanged`, `PlaybackInfoChanged`) **[D]** | Easy: image + 2 texts + 3 `TouchArea`s. Art arrives as bytes, convert to `slint::Image` like icons. Needs `Media_Control` + `Foundation` feature flags. | M | Reads the title of what you are playing, in memory only. Never stored or sent. Say so. |
| 2 | **Day arc** (sky-synced) | A thin arc with the sun/moon dot, sunrise/sunset-style gradient, "2h 10m of light left" | `sky.rs` already knows the keyframes and sun/moon position from the clock [V sky.rs L1-40]; no location, no web | None extra (reuses the 60 s sky tick) | Easy: reuse the existing sun/moon maths; one `Path` + one dot. Frost works because it sits on the Sky background. Hidden when background is not Sky. | S | None. Note it is a *clock-based* sky, not real sunrise for the user's city: label it "Tara sky", don't claim real sunset times. |
| 3 | **Focus ring** | Pomodoro ring, 25/5, start/pause, a soft completion chime or just a glow | Local timer only | A 1 s timer **only while a session runs**; zero when idle | Easy: `Path` arc updated per second; glass card. Completion = opacity pulse. | S | None. Don't log sessions to disk unless the user asks. |
| 4 | **Month glance** | Month grid, today dotted, optional week numbers, semester week ("Sem 5, week 9") | System clock via `chrono` [V in Cargo.toml]; optional local `.ics` file the user points at | None (redraw at midnight or on reveal) | Easy: grid of `Rectangle`s + `Text`. Zero dependencies. | S (grid) / M (.ics parse) | None for the grid. `.ics` is a local file the user picks; no calendar-account login. |
| 5 | **Most used** | Your top 5 apps this week as a glass row, with real icons and a tiny bar | Already read from Windows UserAssist registry + Tara launches [V `windows.rs` L79-83, README L30-32] | None | Trivial: data and icons already exist. | S | Already on the machine. Make sure the widget doesn't expose it in screenshots by default (Look toggle). |
| 6 | **Quick notes** | One sticky note, or three; plain text; fades like paper | Local file, e.g. `%APPDATA%\Tara\notes.txt`, next to `config.json` [V config path README L80] | None | **Risk:** text *input* in Slint (`TextInput`) is OK but IME, spell check and copy/paste polish are thinner than a browser. Fine for short notes. | M | Plain-text file on disk, readable by any program. Say "not encrypted". |
| 7 | **Battery + power** | Ring with %, charging bolt, "about 2h 40m" | `GetSystemPowerStatus` **[D]** | Read on reveal; optional event via `WM_POWERBROADCAST` **[D]** | Easy: ring `Path` + text. Hide on desktops without a battery. | S | None. |
| 8 | **System glance** (calm) | Three thin rings: CPU, RAM, disk. Not live graphs. Updates when the drawer is revealed, then once per second **only while the drawer is in front** | `GetSystemTimes`, `GlobalMemoryStatusEx` **[D]** | **Refresh-on-reveal + only-while-visible timer.** A *permanently* live CPU graph (the Rainmeter way) would break "nothing running while hidden". | Easy to draw; the cost is policy, not Slint. | M | None. Local counters. |
| 9 | **Countdown** | "Exam in 12 days", "SIH in 41 days", "Fest in 6 days", big number + thin bar | User-typed title + date saved in `config.json` | None (recompute on reveal) | Easy. Pick up to 3. Fits the Indian college use case (semester end, SIH, fest). | S | None. |
| 10 | **Volume / mute strip** | Master volume slider, mute, output device name | Core Audio `IAudioEndpointVolume` **[D]** | Event-driven (`OnNotify`) **[D]** | Slider = `Slider` or custom drag; needs `Win32_Media_Audio` features. | M | None. |
| 11 | **Recent files shelf** | Last 6 documents as glass cards with file-type colour | `%APPDATA%\Microsoft\Windows\Recent` shortcuts **[D]** | Read on reveal | Icons via the shell item path Tara already uses for apps [V `icon_of`]; file thumbnails are extra work. | M | **Sensitive:** file names are private. Off by default, hide in screenshots, say so on the site. |
| 12 | **Time, large, no weather** | Big thin clock + date, optional second timezone ("Bengaluru / Boston") | `chrono` local time; second zone needs a zone database (a new dependency, `chrono-tz`) **[D]** | Redraw once a minute | Trivial. The "no weather" clock *is* the Nothing OS dot-matrix idea done with Tara's font. | S | None. |
| 13 | **Today strip (dot-matrix)** | Nothing-OS-style dot grid showing day progress or month progress | Clock only | None extra | Easy: a grid of small circles, `opacity` set from a model. 300+ elements per widget is OK, animate none. | S | None. |
| 14 | **Clipboard shelf** | Last 5 copied snippets | `AddClipboardFormatListener` **[D]** | Event-driven | Works technically. **Not recommended**: clipboard holds passwords. Needs a clear "off by default, never saved to disk" policy. | M | **High.** See flags. |
| 15 | **Wallpaper-aware accent** | Not a widget: all widgets take their accent from the wallpaper's dominant colour | Tara already computes icon colours and a wallpaper copy [V `backdrop.rs`] | None | Easy; makes everything look designed, not themed. | S | None. |

Order logic: top = high wow, low cost, no promise risk. 14 is listed only so the CEO sees why it is last.

---

## 3. What the best-in-class do, and what Tara should borrow or skip

All of this is **[D]** (my memory of the products). The Designer should re-look at current screenshots.

| Source | What works | Borrow for Tara | Skip |
|---|---|---|---|
| **Rainmeter skins** (Mond, Enigma, Gnometer) | Thin typography, huge negative space, one accent colour, data as hairline arcs and not filled bars | Hairline rings (ideas 2, 3, 7, 8), restraint | Always-on live graphs polling every second; user-edited `.ini` as the config UX |
| **Windows 11 widgets board** | Consistent card sizes (small/medium/large), one grid | A fixed 3-size system (1x1, 2x1, 2x2) so layouts stay tidy in all four layouts | News/Ads feed, Microsoft account sign-in: the exact opposite of Tara |
| **macOS widgets / Stage-style** | Soft cards, big numerals, widgets that *shrink to a glance and expand on tap* | Tap-to-expand cards (reuses Tara's folder zoom-out animation [V README L45-46]) | Desktop-wide widget bleed that fights the icon grid |
| **Nothing OS** | Dot-matrix numerals, monochrome + one red accent, very sparse | Idea 13, idea 12's dot clock; a "Mono" widget style that matches the existing Mono icon style [V README L24-27] | Exact Nothing trademarks and the Ndot font (licence) |
| **Dawn-like glass UIs** (Aki's own dawn palette, Arc) | Gradient light that changes with time of day | Day arc (2), widgets tinted by the Sky phase | none |
| **Wallpaper Engine** | Live wallpapers with audio-reactive visualizers | Nothing to copy; Tara's "Live desktop" mode already lets those show behind the glass [V README L41-42] | Audio-reactive visualizers: they need continuous audio sampling and GPU. Out of scope. |

---

## 4. Slint notes for the Designer (so mockups are buildable)

- **Glass recipe that works here:** baked-frost image patch + 1px lighter border + a 4-10% white tint + soft shadow only on lifted state. This is what `GlassPane` does [V app.slint L69-110]. Mock widgets with the same recipe.
- **Over Sky (animated clouds):** the frost behind a pane is the *static* `sky-frost` image, so clouds drifting behind a widget will not show through blurred. Mock it as clean frost; don't draw clouds through the glass.
- **Over Live desktop:** the window is see-through; the frost is whatever the OS composes. Widget glass = plain translucent tint. Mock a separate "Live" variant.
- **Animation budget:** keep widget animation to opacity and slide on reveal; no looping animation inside widgets. A continuous animation keeps the GPU awake and makes the README's idle claim false.
- **Text input** (Notes) and **drag** (volume) exist in Slint but are less polished than web inputs **[D]**: keep them simple.
- **Layouts:** Library, Shelves, Monolith, Ribbon [V README L19-23]. Shelves (free middle) and Library (free area under groups) are the natural widget homes. Monolith and Ribbon have no space; widgets there should collapse to a one-line "pill" or hide. **Unverified:** whether the current layout code has a reserved widget area; it does not (no widget concept in `app.slint`, I searched for it).

---

## 5. Things that would break Tara's promises (flags)

| Idea | Promise broken | Verdict |
|---|---|---|
| Weather, news, stocks, "Today in history" | No web results, no network crate | **Out.** Not even "just weather": a network call is the line. |
| Real sunrise/sunset for the user's city | Needs a location (IP lookup or a geo API) | **Out.** Keep "Tara sky" clock-based, label honestly. |
| Always-live CPU/GPU/network graphs | "Nothing running while hidden" | **Only with refresh-on-reveal** (idea 8). |
| Calendar sync (Google/Outlook) | Accounts + network | **Out.** Local `.ics` only (idea 4). |
| Clipboard history | Privacy; secrets in clipboard | **Not recommended.** |
| Recent files | Reveals file names on screen | **Opt-in only.** |
| Now playing | Reads titles of what you play | **OK** if it never leaves memory; say so. |
| Audio visualizer | Continuous sampling + GPU | **Out.** |
| Telemetry "which widgets are used" | Trust | **Out.** Tara has none today [V no network crates]; keep it so. |
| Third-party widget plugins | Code execution, supply chain | **Out for v1.** A plugin system needs a security model first. |

**Efficiency trap:** every widget that has a timer should stop it when the drawer is not in front. Today the Sky timers do not check that (**unverified**, I read the timer code but not whether `IN_FRONT` pauses it). Fix before adding widgets, or the idle claim gets weaker with each one.

---

## 6. Suggested build order

1. **Widget host (M):** a 3-size grid (1x1, 2x1, 2x2), a `Widgets` area in Library and Shelves, a Look → Widgets switch (default **off**), widget list saved to `config.json`. No widgets without this.
2. **Day arc, Month glance, Countdown, Most used** (all S, zero new OS APIs). Ship these first: they prove the host.
3. **Focus ring** (S).
4. **Now playing** (M, first new OS API; the one people will screenshot).
5. **Battery, then System glance** (S, M).
6. Notes, Volume, Recent files last.

## 7. What I did not check

- I have not built or run Tara; every "easy" is from reading `ui/app.slint` and `src/`, not from running it.
- Windows API names marked [D] were not re-verified against Microsoft docs today.
- Slint's current feature set (v1.19 in Cargo.toml [V]) for blur, `Canvas`, shaders: **verify at slint.dev** before the Designer commits to anything that looks like blur-behind.
- No frame-time or memory measurements exist for any widget.
