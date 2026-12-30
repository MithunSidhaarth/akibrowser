# Tara — code / security / UX review

Reviewer pass over Tara at `main @ f608c11` (frosted-glass Windows app drawer,
Rust + Slint), plus a critique of the Researcher's widget ideas
(`research/tara @ 8507a51` on the **akibrowser** repo). Read-only review in a
separate clone; nothing pushed to the Tara repo.

**Scope reviewed:** `src/**`, `ui/app.slint`, `build.rs`, `Cargo.toml`,
`.github/workflows/build.yml`, `README.md`; and `docs/research/tara-widgets.md`.

---

## Verdict

Solid, honest, small (~2.2k Rust + 1.1k Slint). **No secrets, no network code,
no telemetry, no injection surface** — the security posture is genuinely good.
The real issues are **data integrity, accessibility, and idle cost**, not
vulnerabilities.

- **Blocker:** 0
- **High:** 2 (config write can silently wipe all user data; app is keyboard /
  screen-reader inaccessible beyond "type + Enter")
- **Medium:** 4
- **Low / nit:** 9

Ship-blocking before a public release: the two High items. The rest can land as
"known limits" if time-boxed, but the LICENSE gap (M3) is a 2-minute fix and
should go in now.

Build check: `cargo test` on real Windows (full `windows` + Skia stack) —
**builds clean (exit 0, 2 warnings), 2/2 unit tests pass** (see §4).

---

## 1. Findings

### HIGH

**H1 — Config save is not atomic; a kill mid-write silently resets every setting.**
`src/config.rs:81-89`. `save()` does `fs::write(path, json)` directly. `fs::write`
truncates then writes — if Tara is killed, loses power, or the disk hiccups
mid-write, `config.json` is left truncated. On next start `load()`
(`src/config.rs:74-79`) does `serde_json::from_str(&s).ok()` → `.unwrap_or_default()`,
so a corrupt file is **silently replaced by defaults**: favorites, hidden apps,
custom groups, group order *and* the whole usage history are gone with no warning.
`save()` is called on **every launch** (`record_launch` → `save`, `main.rs:637-641`)
and every toggle, so the corruption window is hit often.
*Why:* this is the data-loss corner CLAUDE.md says never to cut.
*Fix (lazy, ~6 lines):* write to `config.json.tmp` then `fs::rename` over the real
file — rename is atomic on the same volume, so a reader always sees a whole file.
Optionally, on a parse failure, rename the bad file to `config.bad.json` instead of
discarding it, so a user can recover.
*Lands before widgets:* the widget host (research §6) adds the widget list to
`config.json`, widening this blast radius — fix H1 first.

**H2 — Nothing but search is reachable by keyboard or a screen reader.**
`ui/app.slint`. The only `FocusScope`/`TextInput` is the search bar; every tile,
folder, group, the Look panel, Customize, Favorites and the right-click menu are
bare `TouchArea`s with no `accessible-role` / `accessible-label` and no key
handling. So: Tab/arrows don't move between apps, you can't open a group, reach
Look, or customize without a mouse; and a screen reader sees an opaque canvas.
The *primary* flow (focus search → type → Enter launches first result,
`app.slint:698-707`) **is** keyboard-usable, which covers "launch an app" — but
browsing and customizing are mouse-only.
*Why:* a launcher is exactly the kind of tool keyboard power-users and AT users
reach for; a11y basics are on CLAUDE.md's "never simplify away" list.
*Fix:* at minimum add `accessible-role: button` + `accessible-label: app.name` to
`AppIcon` and the menu rows, and arrow-key navigation of the visible grid with
Enter to launch / Menu key for the context menu. Full parity can be staged, but
roles + labels + grid arrows is the floor.

### MEDIUM

**M1 — The Alt+Space hotkey shadows the Windows window system-menu globally.**
`src/platform/windows.rs:313-326`, `MOD_ALT | VK_SPACE`. Alt+Space is the standard
OS shortcut to open the focused window's system menu (Move/Size/Maximize/Close).
`RegisterHotKey` takes it **system-wide** while Tara runs, so that shortcut stops
working in every other app. The README's "known limits" mentions *other apps*
taking Alt+Space, but not that Tara itself overrides a built-in Windows shortcut.
*Why:* silently breaking a standard OS key is worse than a feature conflict.
*Fix:* make the hotkey configurable (even just a `config.json` key), or default to
something that doesn't collide (e.g. Win+`` ` `` / Ctrl+Alt+Space), and say so in
the README.

**M2 — In Sky + desktop mode, Tara repaints ~10×/s forever, even fully covered.**
`src/main.rs:184-196`. The 100 ms timer bumps `Theme.tick` whenever
`bg == Sky && motion != Off`. It does **not** check whether the drawer is in front,
behind, or occluded (the `IN_FRONT` atomic at `main.rs:43` is never consulted here).
In desktop mode the window is only lowered (`HWND_BOTTOM`), never hidden, so a
property change every 100 ms drives a full-screen redraw 10×/s whether or not any
pixel is visible. This is the "CPU/GPU while sitting behind windows" cost. (The 60 s
sky-colour timer at `main.rs:173-183` is cheap but is likewise never gated.)
README discloses the 10 fps clouds under "How it stays light" and offers Motion Off
/ Wallpaper as escapes, so it's honest — but the default (Sky + desktop) is the
costly one. **This is a hard prerequisite for the widget host** — see research
critique.
*Fix:* pause the tick when `!IN_FRONT` in desktop mode / when hidden in overlay
mode; resume on bring-front.

**M3 — `Cargo.toml` declares `license = "MIT"` but there is no LICENSE file.**
Confirmed: `git ls-files` shows no `LICENSE`/`LICENSE.md`, and `.gitignore` only
ignores `/target`. Distributing an MIT crate with no license text is a licensing
gap (and inconsistent with how the Aki side treats license hygiene).
*Fix:* add a top-level `LICENSE` with the MIT text and the copyright line.

**M4 — Text contrast is background-dependent and unverified.**
`ui/app.slint`: body text is `#ffffff`, muted text `#ffffffbf` (75%), placeholders
`#ffffff8a`–`#ffffff9e`, over frosted glass that sits on Sky / Wallpaper / Live
backgrounds the user controls. Over a bright sky or a light wallpaper, white —
especially the muted greys — can drop below WCAG AA. Mitigations exist (the
`Caption` 4-way dark shadow at `app.slint:161-167`, the cool tint + dark scrim in
`Frost` at `app.slint:93-102`), so it may be fine, but it can't be confirmed
without a build over a light wallpaper.
*Fix:* verify in a build with a bright wallpaper; if muted text fails, darken the
scrim behind text or raise muted alpha.

### LOW / NIT

- **L1 — `restart()` can lose the hotkey.** `main.rs:605-610` + `on_set_background`
  (`main.rs:666-678`): switching to/from Live spawns a new process then quits. The
  new instance may call `RegisterHotKey` before the old one releases Alt+Space, so
  the new instance silently starts with no hotkey. Add a brief retry, or have the
  old instance unregister before spawning.
- **L2 — No single-instance guard.** Two Tara processes (e.g. startup-folder copy +
  a manual launch) both parent a full-screen window to Progman → visual mess; the
  second hotkey registration fails. A named mutex (`CreateMutexW`) would reject the
  second instance.
- **L3 — Motion ignores the OS "show animations" setting.** Motion defaults to Fluid
  and doesn't read `SPI_GETCLIENTAREAANIMATION`. Users with reduced-motion set system
  wide still get the full opening sequence and parallax. Default Motion from that
  flag. (Vestibular-accessibility nicety.)
- **L4 — Silent crashes.** `panic = "abort"` (`Cargo.toml:42`) + `windows_subsystem
  = "windows"` (`main.rs:2`) means a panic aborts with no console and no log. Add a
  `std::panic::set_hook` that appends to `%APPDATA%\Tara\crash.log` for field
  debugging.
- **L5 — `CoInitializeEx` without `CoUninitialize`** on the scan thread
  (`windows.rs:145`). Benign (thread ends, process-scoped), but tidy up.
- **L6 — CI has no `cargo clippy` / `fmt --check` / `cargo audit`.**
  `build.yml` runs test + build only. `cargo audit` (or `cargo-deny`) would flag a
  vulnerable transitive dep — cheap insurance for a Rust app with a big `windows`/
  `skia` tree. (The build emits 2 warnings today; `clippy` would surface them in CI.)
- **L7 — `is_junk` substring filter is greedy.** `platform/mod.rs:34-43` drops any
  app whose name contains `help`, `support`, `manual`, etc. A real app like
  "HelpDesk" could be filtered out. Prefer whole-word matching as `categorize.rs`
  already does.
- **L8 — Dedup by display name drops distinct same-named apps.** `main.rs:395` keys
  the seen-set on `name.to_lowercase()`, so two different entries both called e.g.
  "Settings" collapse to one.
- **L9 — Wallpaper decoded with no size cap.** `backdrop.rs:25` `image::open(path)`
  decodes the user's wallpaper fully before scaling. It's the user's own file
  (trusted), so low risk, but a pathological image = a big transient allocation.

---

## 2. Verifications the Manager asked for

**(a) Do the two Sky timers stop when the drawer is hidden / behind windows? — NO.**
- 60 s timer (`main.rs:173-183`): runs unconditionally for the app's lifetime; no
  visibility check. (Cheap — one colour recompute per minute.)
- 100 ms timer (`main.rs:184-196`): gated on `bg == Sky && motion != Off` only — it
  does **not** check front/back or occlusion. In desktop mode the window is lowered,
  not hidden, so it keeps repainting 10×/s while fully covered. In overlay mode the
  window is hidden on close, so the property still ticks but Slint won't paint while
  hidden. Neither timer is paused by the `IN_FRONT` flag. (See M2.)
  → This **confirms** the Researcher's "unverified" efficiency-trap note (widgets
  doc §0, §5): the Sky timers do not pause behind windows. It is now verified, not a
  guess.

**(b) Is the README's "no background polling" true? — true for the network, not
literally for idle work.**
- Network: **no polling of any kind** — there is zero network code in the tree
  (no `reqwest`/`ureq`/socket/HTTP, no URL fetch). The claim holds in the sense the
  sentence intends ("no browser engine, no background polling, no web results").
- Idle work: there *is* continuous timer-driven activity in Sky mode (the 10 fps
  tick above). It's disclosed under "How it stays light," but anyone reading "no
  background polling" as "zero idle CPU" would be surprised in the default Sky +
  desktop configuration. The Researcher's suggested wording ("no network polling,
  and almost nothing idle") is more accurate; I'd go further and gate the tick (M2).

**(c) LICENSE vs Cargo.toml — confirmed mismatch.** No LICENSE file in the repo;
`Cargo.toml:6` says `license = "MIT"`. (See M3.)

---

## 3. Widget-idea critique (`docs/research/tara-widgets.md @ 8507a51`)

**Overall: strong, honest, buildable — approve with minor scope corrections.** The
doc gets the two governing rules right (event-driven/refresh-on-reveal, never a
poll; offline/no-account), tags every claim V (read in repo) vs D (from memory),
lists what it did not check, and its feasibility reasoning against `app.slint` is
accurate. Nothing in it breaks a Tara promise; the "flags" table (§5) correctly
rules out the network/account ideas. Three corrections and a few notes below.

### Corrections / cautions

- **C1 — The `.ics` parse (idea 4) is under-scoped at "M".** A correct RFC-5545
  parser is hard: `RRULE` recurrence, `VTIMEZONE`, folding, exceptions. Scope v1 to
  *simple* `VEVENT` `DTSTART`/`SUMMARY`, ignore recurrence, show "next N single
  events," and say so — or it balloons past a week. Everything else about idea 4 is
  fine (grid is trivial, no deps).
- **C2 — Second timezone (idea 12) pulls in `chrono-tz`,** which bundles the IANA tz
  database and adds real binary size — against the "very light" goal Aki/Tara share.
  Lazy alternative: let the user enter a fixed label + UTC offset (no DST); good
  enough for "Bengaluru / Boston" and zero new deps.
- **C3 — The efficiency trap (§5) is now VERIFIED, not unverified.** My M2 confirms
  the Sky timers don't pause behind windows. So the doc's "fix before adding widgets"
  is a **hard gate**, not a nice-to-have: any widget timer (System glance, Day arc,
  Focus ring while running) must pause with `IN_FRONT`, and M2 must land first. Pair
  it with H1 (atomic write) before the widget host grows `config.json`.

### Per-idea agreement (where it matters)

- **#1 Now playing** — API and event model are right
  (`GlobalSystemMediaTransportControlsSessionManager` + `MediaPropertiesChanged`).
  Caveat the doc soft-pedals: it's WinRT **async** from the `windows` crate (async
  COM + `IRandomAccessStreamReference` for album art) — doable but fiddlier than "M".
  Privacy framing (title in memory only, never stored/sent) is the correct bar.
- **#3 Focus ring / #8 System glance** — the "timer only while running / only while
  in front" policy is exactly right and is the model every timed widget should copy.
- **#6 Quick notes** — agree; store in its own file (not `config.json`), cap size,
  "not encrypted" honesty is good.
- **#11 Recent files / #14 Clipboard** — agree with "opt-in, off by default" and
  "not recommended." If clipboard is ever built it **must** honour clipboard
  exclusion/sensitivity markers (`ExcludeClipboardContentFromMonitorProcessing`,
  password-manager clears), skip non-text formats, never persist, and offer
  Pause/Clear. This is the single biggest privacy risk in the whole set.
- **#2 Day arc** — good; the day window is hardcoded in `sky.rs:70-71` (≈5.8–18.6 h),
  so "light left" is a model, not real daylight — keep the "Tara sky, not your city's
  sunset" label the doc already proposes.
- **#13 Dot-matrix (300+ elements)** — fine if truly static (no per-dot animation);
  keep to one such widget so the render tree doesn't bloat across several panes.

### My 5 independent ideas — and an honesty note

The 5 I drafted before reading the doc (scratchpad, clipboard history, local ICS
agenda, battery+disk tile, Pomodoro) are **all already in the Researcher's list**
(their #6, #14, #4, #7+#8, #3). So they add nothing. Here are 5 the doc genuinely
**misses** — all local, offline, event-driven/on-reveal, glass-friendly:

1. **Audio output switcher** — one tap to swap speakers ↔ headphones ↔ dock. The
   doc's #10 only *shows* the output name; switching is the bigger daily win.
   `IMMDeviceEnumerator` / `IPolicyConfig`, event-driven. No privacy footprint.
2. **Quick action toggles (an *action* tile)** — the doc's 15 are almost all
   read-only *info* widgets (only media controls act). A missing category: toggle
   app light/dark theme (documented registry `AppsUseLightTheme` + broadcast) and
   similar one-tap OS actions. Scope to toggles with clean public APIs; Focus
   Assist / night light have no stable API — leave those out.
3. **Named timers & alarms** — distinct from the Pomodoro ring: one or more
   user-labelled countdowns ("tea 4:00", "laundry 45:00"), timer runs only while
   active, chime on done. Everyday utility the focus ring doesn't cover.
4. **Pinned-folder shelf** — the user explicitly pins **one** folder (e.g.
   Downloads, a project dir); show its newest items, open on click, refresh via
   `ReadDirectoryChangesW` (event, not poll). Cleaner privacy than #11 Recent files
   because the user chooses the folder rather than exposing the shell MRU.
5. **Keep-awake ("caffeine") toggle** — `SetThreadExecutionState` to stop sleep/
   screen-off during a download or a presentation. Tiny, local, no network, and a
   real pain-point. None of the doc's ideas cover "do-not-sleep."

### Site angle doc

`tara-site-angle.md` was on the branch too but is a marketing-positioning doc, not a
widget spec — out of this review's scope. If the Manager wants it checked for claim
honesty against the code (same bar I applied to the aki-website), say so and I'll
run it.

---

## 4. Test status

`cargo test` on real Windows against `main @ f608c11` (debug, full `windows` + Skia
build): **builds clean, exit 0, 2 compiler warnings**; **2/2 unit tests pass** —
`search::tests::initials_and_intent` and `categorize::tests::whole_words_only`.
Build time ~4m41s. This confirms the crate compiles and the search/categorise logic
behaves; it does **not** exercise any of the Win32 / Slint UI paths (no headless
runner here), so the a11y, contrast, hotkey and idle-paint findings remain
code-read, not runtime-verified.
