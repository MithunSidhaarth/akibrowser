# Tara site: what to do differently from the Cue site

Written for: the CEO and the Designer, then whoever builds the site.
Date: 2026-12-30. Research only, no code. Branch `research/tara`.

Tags: **[V]** = read in a repo (Tara `f608c11`; cue-site `ad58543`, local clone). **[D]** = from memory, unchecked.
I have **not** built or run Tara, and I have not opened the live Cue site in a browser; the Cue notes come from its source.

---

## 0. Answer first

Build the Tara site **smaller and quieter than Cue's**, and make the hero **a desktop with the drawer living on it**, not a 3D mascot. Do not launch the site before a download exists: **Tara has no release today**, only a CI build artifact. That is the real blocker, not design.

Why: Cue's site sells a personality (a 3D mascot, camera mode, scroll-driven scenes). Tara's product is calm, light and always there. The site should prove "light" by being light.

---

## 1. What the Cue site does (so we know what to keep and drop)

| Item | Finding | Source |
|---|---|---|
| Stack | Vite + React 19 + TypeScript, `three` + `@react-three/fiber/drei/postprocessing`, `motion`, `lenis` smooth scroll, `animejs`, `@mediapipe/tasks-vision` | cue-site `package.json` [V] |
| Hosting | Vercel, `cleanUrls` | `vercel.json` [V] |
| Pages | `index` (9 numbered sections: Top, Notch, Anatomy, Agents, Voice, Lyrics, More, Night, Get it), `download`, `lyricglow` | `src/sections.tsx`, `App.tsx` NAV [V] |
| Hero | Pinned headline "Your screen just grew a notch", a 3D mascot ("Tock") in a WebGL scene, optional camera mode (head tracking) | `sections.tsx` L60-90, `tracking.ts` [V] |
| Weight | `public/mediapipe` is 38 MB; whole `dist` is 40 MB; a 3D scene lazy-loaded | `du` [V] |
| Download page | Version, size, **SHA-256 shown**, SmartScreen warning explained ("Cue isn't code-signed yet… More info → Run anyway"), QR code to send the link to a PC, FAQ ("Does anything leave my PC?") | `download.tsx` L21-25, L95-102 [V] |
| Release data | Hard-coded `INSTALLER` constants (url, file, version, size, sha256), bumped by hand; the download page also `fetch`es `api.github.com/.../releases` from the visitor's browser | `installer.ts`, `download.tsx` L12 [V] |
| Tracking | No analytics library found; camera mode runs on-device, frames stay in the browser. Model files load from `storage.googleapis.com` **[V tracking.ts L5]**, a third-party request the page makes when the camera is turned on | `tracking.ts` [V] |

**Keep from Cue:** the download page pattern (SHA-256, SmartScreen note, "does anything leave my PC", QR/send-link), numbered section rhythm, honest "isn't signed yet".
**Drop:** WebGL mascot, camera/MediaPipe (38 MB for a page about a *light* app), Lenis hijacked scroll (accessibility and reduced-motion cost), pinned scroll-jacked sections.
**Why drop:** Tara's whole claim is "one small native program, no browser engine" [V README L9-10]. A site that ships a 40 MB WebGL stack contradicts it. Target: **under 1 MB of JS, no WebGL, no external requests.**

---

## 2. What is real in Tara (claims we may make)

From the README and source, at `f608c11` (single day of commits, 2026-12-15; version 0.1.0 [V Cargo.toml]; README itself says "first version").

| Claim | Status | Evidence |
|---|---|---|
| Frosted-glass app drawer, lives on the desktop under windows | Written; **not run by me** | README L5-7, `configure_window` [V] |
| Alt+Space brings it forward | Written. Falls back with a printed note if another app owns the key (e.g. PowerToys Run) | README L118-119, `RegisterHotKey(MOD_ALT, VK_SPACE)` [V windows.rs L315] |
| Finds Start-menu apps incl. Store apps with real icons | Written | README L14-16, `scan_apps` [V] |
| Auto groups (8 named) + move/hide, remembered | Written, has unit tests for categorize/search | `categorize.rs` tests [V]; CI runs `cargo test` [V workflow] |
| 4 layouts: Library, Shelves, Monolith, Ribbon | Written | README L19-23 [V] |
| 3 icon styles: Glass, Frost tint, Mono | Written | README L24-27 [V] |
| Favorites, "only apps you use" mode, Customize groups | Written. Usage read from Windows UserAssist registry | `windows.rs` L83 [V] |
| 3 backgrounds: Sky, Wallpaper, Live desktop | Written. Live desktop needs a restart | README L37-42, L121-122 [V] |
| Search by name, initials, letters in order, intent ("edit a photo") | Written. "Intent" is a local rules table, not AI | `search.rs` [V]; **check wording**: don't say "smart" or "AI" |
| Motion: opening sequence, folder zoom, bloom on launch; Calm/Off | Written | README L45-47 [V] |
| "No browser engine, no background polling, no web results" | **Partly true.** No browser, no web (no network crate in Cargo.toml [V]). But two timers run while the Sky background is on: 60 s and 100 ms [V main.rs L176-199] | See widgets doc §0 |
| "Little runs while idle", "zero idle work with Wallpaper background" | README's own wording, plausible, **no measurement exists** | README L96-98 |
| "A few hundred apps take a few MB" of icons | README claim, **unmeasured** | README L101 |
| Windows 10 and 11 | Declared. **Never verified on Windows 10** by me; CI is `windows-latest` only | workflow [V] |
| Second monitor | **Not supported** (main screen only) | README L120 [V] |
| Settings in `%APPDATA%\Tara\config.json`, nothing sent anywhere | No network crate found, so plausible; state as "we found no networking code" until audited | Cargo.toml [V] |
| Licence | Cargo.toml says MIT, but **there is no LICENSE file** in the repo root | `ls` [V] |
| Signed / installer / auto-update | **None.** | see §4 |

**Rules for the site copy:**
- Say "Tara 0.1, a first version". No "blazing", no "zero CPU", no "uses X MB" until someone measures with Task Manager on a real PC and we publish the method.
- Say what it is not: not an app launcher replacement for Start (it does not replace it), Windows-only, one monitor.
- Screenshots must come from the real build. If the Designer's mockups are used, label them "Illustration".

---

## 3. Proposed site

### 3.1 Concept

**"Every app, always on display."** (Tara's own tagline [V README L3].) The hero is a **desktop**: a believable Windows wallpaper, a taskbar, a window or two, and Tara's glass drawer *underneath* the window, visible around it. Move the window away and the drawer is there. That single interaction explains the product better than any paragraph, because Tara is the *wallpaper layer*, not a pop-up.

### 3.2 Sections

| # | Section | What it does | Interaction | Honesty note |
|---|---|---|---|---|
| 1 | **Hero: the drawer lives on your desktop** | A faux desktop with the drawer behind a draggable window. Dragging or closing the window reveals the drawer. Headline = tagline. Button: Download (or "Coming soon" until a release exists). | Drag a window; tap Alt+Space hint to bring Tara forward | Mark "Interactive illustration, not the app". |
| 2 | **Alt + Space** | Press the real key combo on the page (or a button) and the drawer comes forward over the windows; type and search, Enter shows "Opens VS Code" | Real keyboard handler, 3 canned searches (e.g. `vsc`, `phshp`, `edit a photo`) taken from the README examples [V README L43-44] | Canned data. Say "Try the search styles". |
| 3 | **Four layouts** | Layout switcher: Library / Shelves / Monolith / Ribbon, animated as the real app does | 4-way segmented control; the same 12 icons rearrange | **Best section to use real screenshots/recordings** from the build rather than an HTML imitation. |
| 4 | **Icon styles** | Toggle Glass / Frost tint / Mono on the same grid | 3-way toggle | Same as above. |
| 5 | **Sky** | A slider scrubbing 24 h through dawn, day, sunset, night; sun/moon/stars/clouds | Scrub a time slider (also auto-plays once) | The sky is clock-based (`sky.rs` [V]); do not claim it matches the user's real sunset. |
| 6 | **Find anything** | Search examples: name, initials, letters in order, intent | Pick a chip, see ranking | Intent = local rules. No AI claim. |
| 7 | **Light on purpose** | "No browser engine. No web results. No account." plus how frost is made (a tiny pre-blurred copy of your wallpaper, read once) | A small diagram; no numbers until measured | Only claims in the §2 table marked Written. Add MB/CPU numbers **only** after measuring. |
| 8 | **Your data** | What it reads (Start-menu apps, Windows launch counts, wallpaper) and what it writes (`%APPDATA%\Tara\config.json`) | Static | "We found no networking code" until audited. |
| 9 | **Get it** | Download, SHA-256, SmartScreen note, build-from-source steps, requirements, known limits (one monitor, restart for Live desktop, Alt+Space may collide) | Copy hash button | See §4. |

Optional later: **Widgets** section, only after the widget host ships (see `tara-widgets.md`). Do not show widgets on the site before they exist; that would be selling an unbuilt feature.

### 3.3 Design and build

| Decision | Recommendation | Why |
|---|---|---|
| Framework | Plain HTML/CSS + a little JS (or Astro) | Tara's claim is *small*. Cue's React+three is the wrong signal. |
| Motion | CSS transitions + `prefers-reduced-motion` honoured; no scroll hijack | Accessibility, battery, honest feel. |
| Imagery | Real screenshots/recordings from a build, 2-3 short silent MP4/WebM clips, lazy loaded, poster images | The product is visual; real footage beats code mockups. |
| Fonts | Geist (the app's own, bundled in repo [V `ui/fonts`]) | The site then matches the app. Check each font's licence before self-hosting **[D]**. |
| Third-party requests | None. Do not copy Cue's `api.github.com` client-side fetch; bake the release data at build time | A site that says "nothing leaves your PC" should not phone anyone on load. |
| Hosting | Vercel like Cue (`cue.mithunsidhaarth.in` pattern) or GitHub Pages; subdomain e.g. `tara.mithunsidhaarth.in` | Domain **not registered by me; unverified who controls DNS**. |
| Analytics | None, or a cookieless counter disclosed on the page | Matches the promise. |
| Dark/light | Follow system; the hero uses a dark night-sky desktop and a day one | Shows the Sky feature without a second section. |

---

## 4. Download story (the blocker)

**State today [V]:**
- `gh release list -R MithunSidhaarth/tara` returned **no releases**.
- The only build path is `.github/workflows/build.yml`: runs on **every push**, `cargo test` + `cargo build --release`, uploads `target/release/tara.exe` as a **workflow artifact** named `tara-windows` [V].
- Workflow artifacts need a GitHub login to download and expire (90 days is the default **[D]**). They are not a download link for the public.
- No installer, no SHA-256 file, no tag, no version tag matching `0.1.0`, no LICENSE file, no signing. The exe is not code-signed, so Windows SmartScreen will warn **[D, same as Cue]**. The Cue download page already has wording we can reuse: "isn't code-signed yet… More info → Run anyway" [V].
- No self-update. Start-with-Windows is manual (`shell:startup` shortcut, README L65-66 [V]).

**Minimum to launch the site honestly:**
1. Add a `LICENSE` file (Cargo.toml says MIT).
2. A tag-triggered release workflow: build `tara.exe`, create the GitHub Release **marked pre-release**, attach `tara.exe` and `SHA256SUMS`. (Aki and Cue already do this pattern.)
3. A single portable `tara.exe` download is fine for 0.1. An installer is a later nice-to-have (Start-with-Windows toggle in-app is the better first step).
4. Site shows version, size and SHA-256 **baked in at build time** from the release (not fetched live from the visitor's browser).
5. SmartScreen note, using Cue's wording.
6. Requirements + limits from the README (§2 table).

**Signing:** see `docs/research/signpath-application.md` on `docs/signpath-and-ubo-count`: SignPath Foundation only signs your own binaries and needs a *released* product with a download page, so Tara qualifies *after* step 2, and the site is one of the things they check. Do not put the SignPath attribution line on the site before approval.

**Honest fallback if no release is ready:** the site says "Tara is being prepared for its first public build" with a **"Build it yourself"** section (rustup + `cargo run --release`, README L49-60 [V]) and a "Notify me" link to the GitHub repo's Releases (**not** an email form). No fake Download button.

---

## 5. Differences from Cue, summarised

| | Cue site | Tara site (proposed) |
|---|---|---|
| Subject | A notch you talk to, with a mascot | A drawer that is *the desktop* |
| Hero | Pinned 3D scene | A faux desktop you can drag a window off |
| Tech | React, WebGL, MediaPipe, Lenis (~40 MB dist) | Static HTML/CSS/JS, under about 1 MB (target, unmeasured) |
| Motion | Scroll-driven, scene-based | Short CSS transitions, reduced-motion safe |
| Third-party requests | GitHub API (live), Google storage for models | None |
| Demos | Camera mode, voice, lyrics | Layout switcher, icon toggle, Alt+Space, sky scrubber |
| Download | Real installer (3.0 MB) with SHA and SmartScreen note | **None yet.** Needs a release first |
| Claims risk | AI, voice, agents (many features) | "No polling", "zero idle", Windows 10 support: all need qualifying |

## 6. Open questions for the CEO

1. Is the target a real release (tag + `tara.exe`) before the site goes live, or a "build it yourself" teaser first?
2. Domain: `tara.mithunsidhaarth.in`? (I cannot see who controls DNS.)
3. Should the README wording "no background polling" change to match the code (two Sky timers)? I recommend yes before the site quotes it.
4. Do we measure idle CPU/RAM on a real PC (Task Manager, 10 minutes, Sky on vs Wallpaper) so the site can publish a number? Until then we publish none.
5. Windows 10 support: has anyone run it there? Until then the site says "Windows 10 and 11 (declared, not yet verified)".

## 7. What I did not check

- Tara was not built or run; the live Cue site was not opened (source only).
- Windows 10 behaviour, SmartScreen behaviour for Tara's exe, artifact expiry, and font licences are **[D]**.
- Who owns the domain and DNS.
