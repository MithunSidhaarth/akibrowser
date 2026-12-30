# Tara: release plan (first public release)

Written for: the CEO and Dev 3 (build/release). Date: 2026-12-31. Research only, no code. Branch `research/tara-release`.
Facts about Tara come from the repo at `f608c11` (cloned read-only; I have **not** built or run Tara).

Tags: **[V]** = read/verified today (source given). **[D]** = from my memory, not re-checked. **[I]** = my proposal.

---

## 0. Answer first

1. **Licence conflict to settle before anything ships.** `Cargo.toml` says MIT and there is **no LICENSE file** [V]. Tara links **Slint 1.19.1** [V Cargo.lock]. Slint is offered as Royalty-free, GPLv3 or Commercial [V]. If Tara uses Slint's **Royalty-free** option it must show an **AboutSlint widget** (About screen/splash) or a **Slint badge on the download page** [V]; Tara has no About screen today [V grep]. If it uses **GPLv3**, the whole shipped program must be GPLv3 [V FAQ]. Pick one, deliberately.
2. **That choice also decides code signing.** SignPath Foundation needs an OSI licence and no proprietary components (my read of their terms earlier, in `signpath-application.md` on branch `docs/signpath-and-ubo-count`). Slint's Royalty-free licence is a proprietary licence, so it may block SignPath; GPLv3 would fit. **Unverified** until SignPath answers; ask them with the form text.
3. **Ship first release as unsigned portable zip + per-user Inno Setup installer, marked pre-release,** with SHA-256 and the SmartScreen note (same as Cue). Sign later.
4. **Updates: none automatic.** Releases page + winget/Scoop later. No update check in the app by default: any check is a network call and breaks "no network".
5. **Crash policy: local log file only, user attaches it by hand.** No telemetry.
6. **Windows 10 ended support on 14 Oct 2025** [V]; claim "Windows 10 and 11" only after a test on each.

---

## 1. Where Tara is today [V]

| Item | State | Evidence |
|---|---|---|
| Releases | **None** | `gh release list -R MithunSidhaarth/tara` empty |
| Build | CI on every push; `cargo test` + `cargo build --release`; uploads `tara.exe` as a workflow artifact | `.github/workflows/build.yml` |
| Version | 0.1.0 | Cargo.toml |
| Licence | Cargo.toml `license = "MIT"`; **no LICENSE file** | repo root |
| Crates | **564 packages** in Cargo.lock (incl. transitive) | `grep -c '^name = ' Cargo.lock` |
| Release profile | `opt-level 3`, thin LTO, `strip`, **`panic = "abort"`** | Cargo.toml |
| Installer, uninstaller, signing, auto-update | none | repo |
| About screen / third-party notices | none | `grep` of `ui/app.slint` |
| Autostart | manual shortcut in `shell:startup` | README L65-66 |
| Settings | `%APPDATA%\Tara\config.json` | README L80 |
| Binary size | **unmeasured** (never built by me) | n/a |

---

## 2. Installer options

All **[D]** unless noted; verify with a test install on a clean VM.

| Option | Size overhead | Per-user, no admin | Clean uninstall | Autostart opt-in | Needs signing to work? | Verdict |
|---|---|---|---|---|---|---|
| **Portable zip** (`tara.exe` + `THIRD-PARTY-NOTICES` + LICENSE) | none | Yes | Delete the folder (and `%APPDATA%\Tara`) | Manual shortcut, as README says | No | **Ship first.** Simplest; fits "one small native program". |
| **Inno Setup** (free, script-based) | about 1-2 MB | Yes (`PrivilegesRequired=lowest`) | Built-in uninstaller; can ask about deleting settings | A task checkbox, **default off** | No | **Ship second.** Same pattern used for Cue's installer idea; easy for a student team to maintain. |
| **NSIS** | about 1 MB | Yes | Yes | Yes | No | Equivalent to Inno; scripting is harsher. Skip. |
| **MSI (WiX)** | larger tooling | Per-user possible, harder | Yes | Possible | No, but enterprise-oriented | Overkill now. |
| **MSIX** | n/a | Yes | Clean | Via manifest | **Yes**: package must be signed by a trusted cert, so unsigned/self-signed won't install without developer mode | Only via the Microsoft Store (Store signs it). Store account for individuals has a one-time fee and **India availability is unverified** **[D]**. Later option. |
| **winget manifest** | n/a | follows installer | follows installer | n/a | No | Add after a signed or at least hashed release; a pull request to `microsoft/winget-pkgs` **[D]**. |

**Needed in whichever installer:**
- Per-user install to `%LOCALAPPDATA%\Programs\Tara` (no UAC).
- "Start Tara when I sign in" **unchecked by default**, using a Startup-folder shortcut or `HKCU\...\Run`. An in-app toggle should be added so users aren't forced into the installer for it (README currently says do it by hand).
- Uninstall removes the exe, the shortcut and the Run entry; asks before deleting `%APPDATA%\Tara\config.json`.
- Test: install, run, uninstall, check no leftovers; install over a running Tara; what happens to the pinned-to-desktop window on a crash (**unverified**: `configure_window` in `windows.rs` changes window styles; check the OS restores normal behaviour when the process dies).

---

## 3. Code signing for an individual/student

| Option | Eligibility/cost | Fit for Tara | Status |
|---|---|---|---|
| **SignPath Foundation (free OSS)** | From their terms (read at signpath.org/terms, marked Draft, earlier sprint): OSI-licensed project with no proprietary components, already released, functionality described on a download page, **own binaries only**, MFA for all team members, manual approval per release, a published "Code signing policy" page with the attribution line "Free code signing provided by SignPath.io, certificate by SignPath Foundation". Application form fields were not readable; approval time not stated. | Tara's own code qualifies; the **Slint licence choice may not** (see §0). Needs a real release and download page first. | Reusable text: `signpath-form-text.md`. **Unverified:** current terms; whether a Slint-GPL build qualifies. |
| **Azure Artifact Signing (formerly Trusted Signing)** | From my earlier sprint: **not available to individuals from India** (`auto-updates.md`/`signpath-application.md`). **Re-check**, availability has changed before. | Cheap if available | **Unverified** today |
| **Buy an OV/EV certificate** | Typically a few hundred USD per year; identity validation; EV usually requires a registered organisation **[D]** | Too costly for a student project right now | **[D]** |
| **Unsigned** | Free | Works; users see SmartScreen warnings | Current state |

**SmartScreen reality [D]:**
- Unsigned exe: "Windows protected your PC" with **More info → Run anyway**. Reputation accrues per file hash/publisher over downloads; every new build restarts it for unsigned files.
- Signed with OV: warnings reduce but don't vanish at first; EV no longer gives instant reputation on current Windows **[D: verify]**.
- **Smart App Control** (Windows 11, if switched on) can block unsigned apps outright, with no "Run anyway" **[D, important: verify on a Windows 11 test machine]**. Document it on the download page.
- Antivirus false positives are common for new unsigned Rust binaries **[D]**; submit each release to Microsoft Defender's false-positive form and mention it.

Cue already has wording for the SmartScreen note (`cue-site/src/download.tsx` L95 [V]): reuse it.

---

## 4. Updates without a server

| Option | Network call? | Effort | Verdict |
|---|---|---|---|
| **None; user downloads from Releases** | No | 0 | **Default for 0.1.** Honest and matches the promise. |
| **winget / Scoop** | By the package manager, not Tara | S (manifest PR) | **Add** after first release; users run `winget upgrade` **[D]**. |
| **"Check for updates" button, off by default** (one GET to the GitHub releases API when clicked) | Yes, user-initiated | S | Acceptable, disclosed on the site. Aki's once-a-day check is the pattern, but for Tara I'd keep it click-only. |
| **Background daily check** | Yes | S | **Don't** for Tara: it breaks "no web results, no background polling" optics. |
| **Self-replacing updater** | Yes + file replace + trust | L | Not before signing; an unsigned self-updater is a supply-chain risk. |

---

## 5. Crash and log policy (zero telemetry)

- **Today:** `panic = "abort"` [V] means a panic kills the process silently; no message reaches the user. A panic *hook* still runs before abort **[D]**: install one that writes the panic message and a backtrace to the log file.
- **Policy [I]:**
  - Log file `%APPDATA%\Tara\tara.log`, rotated at about 1 MB, keep 1 old copy.
  - Log **events and errors only**: version, Windows build, renderer, panic message. **No app names, no paths beyond the Tara folder, no window titles, no usage counts.**
  - Nothing is sent anywhere. A **"Copy diagnostic info"** button puts a short text block (version, Windows version, last 50 log lines) on the clipboard; the user pastes it into a GitHub issue.
  - Windows Error Reporting may still offer to send crash data to Microsoft depending on the user's OS settings **[D]**; say so in the README privacy section.
  - Document what the log contains in the README.

---

## 6. Windows 10 vs 11

| Fact | Status | Source |
|---|---|---|
| Windows 10 support ended **14 Oct 2025**; Microsoft says PCs keep working but get no updates | Verified | microsoft.com/windows/end-of-support (search result) |
| Paid ESU length: Microsoft's Canada page says until **12 Oct 2027**; HP says one year (to 14 Oct 2026). **Sources disagree.** | Disputed | Microsoft Canada page vs HP page, via search |
| Windows 11 minimum: 64-bit, 4 GB RAM, 64 GB storage, UEFI Secure Boot, TPM 2.0, DX12 GPU | **From HP, not Microsoft** | HP guide via search; confirm at microsoft.com |
| Tara targets Windows 10 and 11 | **Declared, untested by me.** CI uses `windows-latest` only | README L5, workflow [V] |
| Alt+Space is the OS window menu shortcut; Tara overrides it via `RegisterHotKey` | Written [V windows.rs L315]; behaviour on each OS **unverified** | n/a |
| Rust's default MSVC target needs Windows 10+ | **[D]** (Rust dropped Windows 7/8 support in 1.78) | verify |
| Skia/Direct3D renderer needs a working D3D11 driver; VMs/RDP may fall back or fail | **[D]**; test | n/a |

**Test matrix before claiming support [I]:** Windows 10 22H2 (VM), Windows 11 23H2 and 24H2, each with: Store apps present, multi-monitor (README says main screen only), 125/150/200% DPI, dark and light, a different default wallpaper, and Smart App Control on.

---

## 7. Licence compliance

**What I could and could not do:** `cargo-deny` and `cargo-about` are not installed here, and `cargo metadata --offline --locked` fails because the crate sources aren't cached locally (it tried to download `ab_glyph`). I did **not** pull 564 crates onto a nearly full disk. So the table is by dependency family, **[D]**, and a real scan is a release gate below.

| Component | Licence | Obligation | Status |
|---|---|---|---|
| **Slint 1.19.1** (runtime) | GPL-3.0-only **OR** Royalty-free 2.0 **OR** Commercial. Royalty-free: **attribution via AboutSlint widget (About screen/splash) or badge on the download page**; no embedded use; may not expose Slint's APIs; keep licence notices. GPLv3: whole combined work must be GPL (your own files may remain MIT). The FAQ says the Royalty-free licence doesn't restrict how you license your app and that MIT code stays MIT. | **Decision needed.** Tara has no About screen [V]. | [V] LICENSE.md + FAQ.md at slint-ui/slint HEAD; Royalty-free text from the 1.12.0 package; the 1.19.1 text **not re-read** |
| Skia (Slint's `renderer-skia`, bindings and prebuilt binaries) | BSD-3-Clause **[D]** | Include notice in the third-party file | [D]; confirm how binaries are fetched at build time |
| `winit`, `i-slint-*`, `femtovg` and other Slint transitive crates | mostly MIT/Apache-2.0 plus Slint's own licences **[D]** | notices | run `cargo about` |
| `windows` 0.58, `winresource` | MIT or Apache-2.0 **[D]** | notices | [D] |
| `serde`, `serde_json`, `chrono`, `image`, `raw-window-handle` | MIT/Apache-2.0 (raw-window-handle also Zlib) **[D]** | notices | [D] |
| ~550 other transitive crates | unknown mix, typically MIT/Apache/BSD/ISC/Zlib/MPL **[D]** | notices; check for copyleft (GPL/LGPL/MPL file-level) | **unscanned** |
| **Geist** (3 files in `ui/fonts`) | SIL OFL 1.1 **[D]** | ship the OFL text + copyright; don't sell the font alone; keep reserved names | [V files present; licence from memory] |
| **Outfit** (2 files) | SIL OFL 1.1 **[D]** | same | same |
| Inter | README mentions "Outfit/Inter fonts" but **no Inter file in `ui/fonts`** [V ls] | none unless added | clean the README |
| `tara.ico` / `tara-*.png` | Own artwork **[I]**; confirm nothing is traced from elsewhere | licence the art explicitly | confirm |
| Designer mockups and any stock imagery | n/a for the binary | don't ship in the exe | n/a |

**Gate: run both and commit their outputs.**
- `cargo install cargo-deny cargo-about`
- `cargo deny init`, set `allow = [MIT, Apache-2.0, BSD-2-Clause, BSD-3-Clause, ISC, Zlib, Unicode-3.0, OFL-1.1, ...]`, deny `GPL/AGPL` unless we choose the GPL path (**the GPL path changes this list**), then `cargo deny check licenses bans advisories`.
- `cargo about generate about.hbs > THIRD-PARTY-NOTICES.html`, shipped in the zip and the installer, and linked from the future About screen.
- Add both to CI as release gates.

---

## 8. Launch checklist

**Decisions (CEO)**
- [ ] Licence path: Slint Royalty-free + attribution (Tara MIT) **or** GPLv3. Consequences in §0 and §7.
- [ ] Domain/DNS for the Tara site (unverified who controls it).
- [ ] Sign or not for 0.1; SignPath eligibility depends on the licence choice.

**Repo**
- [ ] `LICENSE` file; `Cargo.toml` `license` matches.
- [ ] README rewritten (draft below); remove "no background polling" wording or fix the timers (`tara-widgets.md` §0).
- [ ] About screen with Slint attribution (if Royalty-free), version, licence, third-party link.
- [ ] `THIRD-PARTY-NOTICES.html` from cargo-about; font OFL texts.
- [ ] `cargo deny` clean; both in CI.
- [ ] Log file and "Copy diagnostic info" (§5).
- [ ] Autostart toggle in-app (default off).

**Build and release**
- [ ] Tag-triggered workflow: build, zip, Inno installer, `SHA256SUMS`, GitHub **pre-release** (not on every push).
- [ ] Measure and record exe size, idle CPU (Task Manager, Sky vs Wallpaper, 10 minutes), RAM with 300 apps. Publish the method with any number.
- [ ] Clean VM install/uninstall test; Windows 10 and 11 matrix (§6); Smart App Control on and off.
- [ ] Submit the exe to Microsoft Defender false-positive form.
- [ ] If SignPath approved: publish the Code signing policy page, then sign.

**Site and comms** (`tara-site-angle.md`, `tara-awwards.md`)
- [ ] Download page: version, size, SHA-256 baked in at build time, SmartScreen note, requirements, known limits.
- [ ] Slint badge on the download page if using the Royalty-free attribution route (satisfies §2(b); an About screen is still recommended).
- [ ] No claim without evidence: no "zero CPU", no "AI", no "first".
- [ ] winget manifest (after hash is public).

---

## 9. Not verified

- Anything about Tara running: it was never built by me.
- Current Azure Artifact Signing and SignPath eligibility and terms.
- SmartScreen / Smart App Control behaviour for this exe.
- The licence of every transitive crate and the Skia binary download.
- Whether Slint 1.19.1's Royalty-free text matches the 1.12.0 text I read.
- Microsoft Store individual registration fee and availability from India.
- Windows 11 minimum requirements from a Microsoft page.

---

## 10. Addendum (second pass, 2026-12-31): facts now verified

A second researcher session checked the items §7 and §9 left as [D]. These **override** the [D] rows above.

**Licence scan, done for real [V].** `cargo metadata --locked --filter-platform x86_64-pc-windows-msvc` on the Tara repo (Cargo.lock as of `f608c11`) resolves **330 packages** (not 564: the 564 includes other platforms). Licence field counts, from each crate's own manifest:

| Licence expression (as declared) | Packages |
|---|---|
| MIT OR Apache-2.0 (and spelling variants) | about 205 |
| MIT | 42 |
| Unicode-3.0 | 27 |
| Apache-2.0 | 11 |
| **Slint: GPL-3.0-only OR LicenseRef-Slint-Royalty-free-2.0 OR LicenseRef-Slint-Software-3.0** | **13** (slint, i-slint-core, i-slint-renderer-skia and the other i-slint crates, 1.19.1) |
| Zlib / BSD-2 / BSD-3 / ISC / BSL-1.0 / 0BSD / CC0 variants | about 30 |

- **No GPL, LGPL, AGPL, MPL or unknown licence** appears outside Slint's own triple licence. This is the declared licence field only; a real `cargo deny`/`cargo about` run with licence-file checks is still the release gate in §7.
- **Skia:** `skia-safe` and `skia-bindings` 0.157.0 are declared **MIT** [V]. (My §7 guess of BSD-3 applies to Google's Skia itself **[D]**; the prebuilt Skia binaries are downloaded at build time by default per rust-skia's README, so their notices need confirming.)
- `windows` 0.58.0 and 0.62.2, `winresource` 0.1.34, `image`, `chrono`, `serde`, `serde_json`: MIT or Apache-2.0 (winresource MIT) [V].
- **Fonts:** Geist and Outfit are SIL OFL 1.1 [V repo readmes + OFL.txt]. Outfit's repository is **archived** (read-only, Feb 2025) [V]. The OFL permits bundling and embedding in software; Inter's page quotes that and also reserves the name "Inter" [V]. Whether the OFL text must travel with the binary: the OFL requires its licence and copyright to accompany redistributed font files **[D]**, so ship it.

**Slint licensing, verified [V]** (slint-ui/slint `LICENSE.md`, `FAQ.md`, `LICENSES/LicenseRef-Slint-Royalty-free-2.0.md`, slint.dev/pricing):
- Three choices: **Royalty-free**, **GPLv3**, **Commercial**. Pricing lists GPLv3 and Royalty-free at $0.
- Royalty-free 2.0 requires either the **AboutSlint widget** in an About screen (or splash) **or** the **Slint attribution badge on a public webpage**. It has no embedded-systems use, forbids distributing an app that exposes Slint's APIs, and forbids removing notices. The licence text has no registration step; the pricing page sends you through a sign-up link, so check whether an account is expected.
- FAQ: your own files may stay MIT under any option. But on GPLv3 "the work as a whole must be licensed under the GPL", so the **binary** would be GPLv3.
- **Pick GPLv3 if SignPath is the goal.** Royalty-free is a proprietary licence and SignPath's terms ask for no proprietary components **[V terms read earlier, marked Draft]**. Pick Royalty-free if Tara must ship as MIT: then add the AboutSlint widget or badge.

**`backdrop-blur` is in the Slint version Tara uses [V].** The locked Slint 1.19.1 compiler source (`i-slint-compiler-1.19.1/builtin_elements.rs` L712) documents `backdrop-blur`: "blur what's drawn underneath a rectangle". This closes the question left open in `tara-awwards.md` §4.1. Skia renderer only, which Tara uses on Windows. Running it is still unverified.

**Windows 10/11 [V from Microsoft/Rust docs, fetched 2026-12-31].**
- Microsoft's lifecycle page: Windows 10 Home/Pro "will reach end of support on October 14, 2025" (retirement 10/15/2025 6:59:59 AM PT). The lifecycle FAQ says consumers may enrol in **paid ESU** (critical and important security updates only). No ESU price or end date appeared on those two pages: §6's disputed ESU row stays disputed.
- Rust's `x86_64-pc-windows-msvc` target: "Windows 10 or higher is required for client installs, Windows Server 2016 or higher is required for server installs." (Rust platform-support page; no date shown.) This confirms the §6 [D] row.
- Slint's backends page (labelled as unreleased/next-version docs) gives **no minimum Windows version** for the Skia renderer, says Skia has a "heavy disk-footprint", requires Visual Studio 2022 to build, and suggests the VC++ Redistributable if the exe exits silently. Expect a larger exe than a non-Skia build: **measure it**.

**Azure Artifact Signing:** Microsoft Learn (updated 2026-08-03) calls it "currently in public preview", with Basic and Premium SKUs. Country eligibility, price and individual availability were **not found** on the pages read; keep treating "not available from India" (earlier research) as the working assumption and verify on the identity-validation page.

**SignPath Foundation terms (signpath.org/terms, still marked draft):** OSI licence with no commercial dual-licensing, no proprietary code, maintained and already released, functionality on a download page, own binaries only, MFA for all members, a published code-signing policy, manual approval for every release; discretionary ("no obligation to accept your project").

**Still unverified after this pass:** installer overhead numbers and `PrivilegesRequired=lowest` (Inno), NSIS/WiX/MSIX per-user behaviour, SmartScreen and Smart App Control behaviour, autostart guidance, Defender false-positive handling, and whether Skia's prebuilt binary licences need extra notices.

---

# Appendix A: README.md draft for the public Tara repo

Pre-release text. Edit the bracketed parts after decisions in §0. Do not publish claims beyond what is tested.

````markdown
# Tara

*Every app, always on display.*

Tara is a frosted-glass app drawer for Windows. It sits on your desktop, under
your windows, like a living wallpaper of all your apps. Press **Alt + Space** to
bring it forward, type, press **Enter**.

> **Status: pre-release (0.1).** Tara is new. It was written quickly, has been
> tested by its author on [Windows 11, version ___ — fill in], and has **not** been
> tested on Windows 10, on multiple monitors or on machines without a GPU.
> Expect rough edges. Please open an issue.

Built in Rust with [Slint](https://slint.dev). No browser engine.

## What works

- Finds the apps your Start menu knows (classic and Store apps), with real icons.
- Sorts them into groups; you can move or hide any app. Tara remembers.
- Four layouts: Library, Shelves, Monolith, Ribbon.
- Three icon styles: Glass, Frost tint, Mono.
- Favorites, and an "only the apps I use" mode.
- Three backgrounds: Sky (follows your clock), your Wallpaper (frosted), Live desktop.
- Search by name, initials, letters in order, or what you want to do ("edit a photo").
  This is a built-in rules table, not AI.
- Motion you can set to Calm or Off.

## What is untested or limited

- Windows 10: untested. Windows 11: [tested on ___].
- Only the main monitor is used.
- Alt + Space can clash with another app (for example PowerToys Run); Tara then
  works without the hotkey.
- Switching to or from Live desktop restarts Tara.
- The wallpaper is read at start-up; restart Tara after changing it.
- Idle CPU and memory use have **not** been measured yet. We will publish numbers,
  and how we measured them, when we have them.

## Privacy

- Tara has **no telemetry, no account, no web search, and no network code** that
  we know of. [Confirm with a scan before publishing this line.]
- It reads: the apps in your Start menu, how often you launched apps (from
  Windows' own records), and your wallpaper (once, at start-up).
- It writes: `%APPDATA%\Tara\config.json` (your layout, groups, favorites,
  hidden apps) and `%APPDATA%\Tara\tara.log` [once added].
- Crashes are not reported anywhere. If Tara crashes you can copy the log into a
  GitHub issue yourself.
- Windows itself may offer to send crash data to Microsoft depending on your
  Windows settings; that is Windows, not Tara.

## Download

[No release yet. Build it yourself below.] When a release exists: download
`Tara-0.1.0-setup.exe` (installs for your user only, no admin) or
`Tara-0.1.0.zip` (portable) from the Releases page and check the SHA-256.

**Windows may warn you.** Tara is not code-signed yet, so SmartScreen can show
"Windows protected your PC". Choose **More info → Run anyway**. If Windows 11's
Smart App Control is on, it may block unsigned apps entirely. Check the SHA-256
against the one on the release page.

## Build and run

1. Install Rust from <https://rustup.rs> (MSVC toolchain; accept the Visual
   Studio C++ build tools).
2. `cargo run --release`. The program is at `target\release\tara.exe`.

Start with Windows: press Win + R, type `shell:startup`, put a shortcut to
`tara.exe` in that folder. (An in-app switch is planned.)

## Keys

| Key | Does |
| --- | --- |
| Alt + Space | Bring Tara forward / send it back |
| Type | Search |
| Enter | Open the first result |
| Esc | Close menu, close group, clear search, back to desktop |
| Right-click an app | Open, move to a group, or hide |

## Licence

[Choose one after the decision in the release plan.]

- Option A: Tara's source is MIT (see `LICENSE`). Tara uses the Slint toolkit
  under the Slint Royalty-free licence; Tara shows Slint in its About screen.
- Option B: Tara is licensed under the GNU GPL v3 (see `LICENSE`), because it
  uses Slint under the GPLv3.

Fonts: Geist and Outfit, SIL Open Font Licence 1.1. Third-party licences are in
`THIRD-PARTY-NOTICES.html`.

Not affiliated with Microsoft. "Windows" is a trademark of Microsoft.
````
