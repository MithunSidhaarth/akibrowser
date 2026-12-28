# Auto-updates for Aki without popups (design, research only)

Researcher, docs only, no product code touched. Tags: **[V]** read in this repo or in the real build extracted at `/tmp/aki-build37/extracted/core` (Aki 2.0.0, BuildID 20261225145921, Gecko 161.0.1); **[D]** from vendor docs, quoted from memory, re-check; **[I]** inference; **[?]** needs a build or a run. **Nothing below has run in a build.**

## 0. Where we are today [V]
- Build has the Gecko updater: `updater.exe`, `updater.ini`, `maintenanceservice.exe`, `update-settings.ini` (`ACCEPTED_MAR_CHANNEL_IDS=release`), pref `app.update.channel=release`.
- `application.ini` `[AppUpdate] URL=https://updates.akibrowser.invalid/updates/browser/%BUILD_TARGET%/%CHANNEL%/update.xml`. Set by `surfer.json` `updateHostname` and `src/build/moz-build.patch` (`MOZ_APPUPDATE_HOST`). CLAUDE.md rule 4 keeps it dead.
- Branding overrides already point the manual links at GitHub: `app.update.url.manual` = `.../releases/latest`, `app.update.url.details` = `.../releases` (`scripts/aki_branding_overrides.py:29-30`).
- Installed by the Dawn Line setup to `C:\Program Files\AkiBrowser` (`tools/aki-setup/src/logic.rs:430`), so an in-place update needs elevation or the maintenance service.
- **Today's user-visible side effect [I, needs a build to confirm]:** About runs `AppUpdater.check()` against the dead host (`src/zen/about/zen-about.js` `#initUpdater`), so it should show "Could not check for updates" (`zen-about-update-checking-failed`, `locales/en-US/browser/browser/zen-about.ftl:46`). Settings shows an "automatic / manual" update chooser (`src/zen/settings/sections/ZenSettingsGeneral.mjs:354-400`) that does nothing. Fix this first (Phase 0).
- Releases are published by `.github/workflows/publish-preview-release.yml`: asset `Aki-Setup-<version>-win64.exe` plus `SHA256SUMS.txt`, created with `--prerelease`.

**Catch:** GitHub's `releases/latest` endpoint and page skip pre-releases [D]. While every release is a pre-release, `.../releases/latest` has nothing to show and the API `GET /repos/MithunSidhaarth/akibrowser/releases/latest` returns 404. Use `GET /repos/{owner}/{repo}/releases?per_page=10` and pick the newest non-draft entry (pre-releases allowed on an opt-in pref), or stop marking releases as pre-release once 2.0 ships.

## 1. Recommendation in one table

| Phase | What | Needs first | Effort | Risk |
|---|---|---|---|---|
| 0 | Stop showing a broken updater: hide or replace About/Settings update UI while the URL is dead | nothing | S | none |
| 1 | Notify-only quiet check against GitHub Releases, badge, one click opens the release page | nothing | M | low |
| 2 | In-browser download of the installer, SHA-256 verified against `SHA256SUMS.txt`, user clicks Run | Phase 1; **code signing strongly advised** | M | medium |
| 3 | True in-place Gecko updates (MAR + update.xml hosting) | signing, real update host, own MAR key, rebuild | L (weeks) | high |
Never: silent auto-install of an unsigned installer (see section 4).

## 2. (a) Notify-only quiet check (Phases 0-2)

### Phase 0, now (S)
- `src/zen/about/zen-about.js` `#initUpdater` and `ZenSettingsGeneral.mjs` `#initUpdates`: while the update URL host ends in `.invalid`, hide the Gecko updater block and show the existing string `zen-about-update-manual` ("A new version is available on the download page") only when Phase 1 finds one, otherwise a "Check on GitHub" link using `app.update.url.manual`. Pref: add `aki.update.gecko-updater.enabled=false` (default) read by both files. **[?] build to verify** the About dialog and Settings render.
- Why: a visible "Could not check for updates" on every About open reads as a bug.

### Phase 1: the check (M)
New module `src/aki/updates/AkiUpdateCheck.mjs`, loaded per window like the other `src/aki` modules (served from `chrome://browser/content/aki/`, registered in `src/aki/jar.inc.mn`, started from `ZenPreloadedScripts.js`).
- **Request:** one HTTPS `fetch` of `https://api.github.com/repos/MithunSidhaarth/akibrowser/releases?per_page=10`, pinned in code to the host `api.github.com` (reject any other). Unauthenticated limit is 60 requests/hour per IP [D]; we call once per day.
- **Schedule:** at most once per 24 h, 60 s after startup, using `idleService` or a startup delay so it never competes with first paint; skip if offline, in a private-only session, or on a metered connection if detectable.
- **Compare:** `Services.vc.compare(Services.appinfo.version, latestTag)` (Gecko's version comparator; strip `v`). Ignore drafts. Ignore pre-releases unless `aki.update.check.prereleases` is true.
- **Prefs (new, `prefs/zen/aki-update.yaml`, picked up automatically):** `aki.update.check.enabled` (bool), `aki.update.check.prereleases` (false), `aki.update.check.last` (int, seconds), `aki.update.check.available` (string, the tag found, empty = none), `aki.update.check.dismissed` (string tag the user hid).
- **Privacy:** the call reveals the user's IP and the User-Agent to GitHub. Send no cookies, no identifiers beyond the default UA, `credentials: "omit"`. Default on or off is a CEO decision: recommended **on for release builds with one honest line in Settings** ("Aki checks GitHub once a day for a new version. Turn off"), off in private-only profiles. Put it in the privacy page and the SignPath policy text.
- **No popup:** never a dialog, never a toast that steals focus.
  - Settings → About (`zen-about`): a row using `zen-about-update-available` ("{ $version } is available") and button `zen-about-update-download` or a new string "View on GitHub".
  - Toolbar/menu: the existing app menu update badge pattern (`browser/skin/classic/browser/update-badge.svg` is in the build [V]) shown on the menu button only; clears when dismissed or installed.
- **Click:** opens `html_url` of that release in a tab (`window.openTrustedLinkIn(url,"tab")`, as `zen-about.js:openLink` does). Phase 1 stops here.

### Phase 2: download + verify (M, only after signing)
- Button "Download Aki 2.x" starts a normal browser download of the `Aki-Setup-*-win64.exe` asset **through Gecko's Downloads API**, into the user's Downloads folder, so Windows keeps its Mark-of-the-Web and SmartScreen still checks the file. (Writing the file ourselves with `IOUtils` would drop that mark: do not.) **[?] verify the zone mark is set.**
- Fetch `SHA256SUMS.txt` from the same release (asset URL from the API), parse the line for the installer name, hash the finished file with `nsICryptoHash` (stream, do not read 90 MB into memory) and compare. Show "Verified" or "Does not match: do not run" and delete on mismatch.
- Then a button "Run installer" (`nsIFile.launch()` or `nsIProcess`). The Dawn Line setup upgrading an existing `C:\Program Files\AkiBrowser` while Aki is running is **not verified [?]**; read `tools/aki-setup/src/logic.rs` and test: does it close Aki, keep the profile, handle the maintenance service?
- Pin: asset URL host must be `github.com` or `objects.githubusercontent.com` (GitHub's release CDN [D]); HTTPS only; follow no redirect to another host.
- **Honest limit:** the hash comes from the same release as the file. It catches corruption and a bad CDN copy, **not** a compromised repo or token. The real protection is a signature checked by Windows (section 4).

### Files and prefs touched, (a)
`src/aki/updates/AkiUpdateCheck.mjs` (new), `src/aki/jar.inc.mn`, `src/zen/common/ZenPreloadedScripts.js` (start it), `src/zen/about/zen-about.js` + `zen-about.inc.xhtml` (row), `src/zen/settings/sections/ZenSettingsGeneral.mjs` (toggle + hide dead block), `locales/en-US/browser/browser/zen-about.ftl` (+ one string), `prefs/zen/aki-update.yaml` (new), `scripts/aki_branding_overrides.py` (leave as is). Tests: a Node unit test for tag compare + API parsing + checksum-line parsing in `tools/aki/tests/` (the only part testable without a build).

## 3. (b) True in-place Gecko updates (Phase 3)

What it is: the stock Firefox mechanism. The browser asks `update.xml`; that points at a **MAR** (a signed binary patch or full archive); `updater.exe` verifies the MAR signature and applies it on restart. No popup, small downloads (partial MARs), no SmartScreen, but we own the whole chain.

What CI and ops need [V where noted]:
1. **Our own MAR signing key, embedded in the build.** Repo already has Zen-derived scripts: `scripts/mar_sign.sh` (generates a key, copies the public half over `engine/toolkit/mozapps/update/updater/release_primary.der`, `release_secondary.der`, `dep1.der`, `dep2.der`) and `scripts/mar_verify.sh`; `build.yml` has "Sign MAR files" (secret `ZEN_MAR_SIGNING_PASSWORD`) and "Verify MARs" (line ~690-704) [V]. **But** `build/signing/public_key.der` committed here is the key from the initial import (CN=MAR Signing, SHA-256 `03:6B:2D:0F:...:AA:8B`) [V]. Whose private key matches it is unknown [?]; if it is Zen's, we cannot sign with it, and if it is not rotated anyone holding the private key can push updates to Aki. **Generate a fresh Aki key (`mar_sign.sh -g`), keep the private half only in GitHub secrets / a hardware-backed store, commit only the `.der`.**
2. **The Windows installer workflow does not do any of this [V].** `windows-installer.yml` says in its header "no update (MAR) files" and never calls `mar_sign.sh`. Only the Zen-derived `build.yml` pipeline makes MARs. So a different workflow (or a mode of `windows-installer.yml`) must run `mach package`/`make -C ... update-packaging` (partial and complete MARs), then sign them. **Which cert `updater.exe` in our current build trusts is unknown [?]**; check with a test update before assuming it works.
3. **A real update host.** `update.xml` files are static XML per `%BUILD_TARGET%/%CHANNEL%`. Static files on GitHub Pages or Cloudflare Pages are enough; Mozilla's Balrog server is **not** needed at our scale [I]. Set `surfer.json` `updateHostname` and the `moz-build.patch` default to the real host, rebuild (the URL is compiled into `application.ini`). This also needs CLAUDE.md rule 4 changed by the owner.
4. **MAR hosting + hashes.** `update.xml` carries `hashFunction="sha512"` and size; `mar_verify.sh` already checks these [V].
5. **Maintenance service and elevation.** Installed under `Program Files`, so updates need the Mozilla Maintenance Service (shipped, `maintenanceservice.exe` [V], description text still says Mozilla [V] — rebrand) or a UAC prompt per update; both are a "popup" of a kind. Per-user install under `%LOCALAPPDATA%` avoids this but is an installer change. **[?]**
6. **Channel IDs match:** `ACCEPTED_MAR_CHANNEL_IDS=release` in the build and `MAR_CHANNEL_ID` of the MAR must be equal; `mar_verify.sh` checks this [V].

Real cost [I]: roughly 1-2 weeks of a dev who knows the build, plus a rebuild-and-test cycle for each mistake (each build is hours), plus an ongoing duty to protect the signing key. Gain: seamless updates. Reuse: the Zen-era scripts exist, but they were written for Zen's multi-platform pipeline; expect rewrites for the single-platform Windows workflow.

**Files for Phase 3:** `surfer.json` (`updateHostname`), `src/build/moz-build.patch`, `build/signing/public_key.der` (replace), `scripts/mar_sign.sh`, `scripts/mar_verify.sh`, `.github/workflows/windows-installer.yml` (add MAR packaging, sign, upload MARs + `update.xml` to the update host), `prefs/zen/aki-update.yaml` (`app.update.auto` default), `src/zen/about/zen-about.js` (re-enable by the Phase 0 pref), `docs/code-signing.md` and `CLAUDE.md` rule 4 (owner only).

## 4. (c) Security: what must exist before auto-install

Threat: whoever can alter what the updater fetches gets code execution on every Aki user. Unsigned installer + auto-install means the whole security of the chain is "the GitHub repo and token are not compromised", with no second check.

Must exist before any **automatic** install (Phase 3, or a silent Phase 2):
1. **Signed installer** (SignPath, `docs/research/signpath-application.md`) so Windows and users can see a publisher; and for MARs, **our own MAR key** with protected private half.
2. **TLS only, hosts pinned in code:** `api.github.com`, `github.com`, `objects.githubusercontent.com`, and our update host; refuse `http:`; no user-set URL (lock `app.update.*` and the new prefs against being changed by an extension: set as locked default prefs or via `policies.json` `Preferences` `Status: "locked"` [D]).
3. **Hash check:** `SHA256SUMS.txt` for the installer path (Phase 2); `sha512` + size in `update.xml` for MARs (Phase 3).
4. **Downgrade protection:** only offer a version strictly newer than the running one (`Services.vc.compare`).
5. **Release integrity:** releases created only by CI, tags protected, 2FA, `GITHUB_TOKEN` least privilege, approval on every signing request (already in the SignPath terms).
6. **Kill switch:** a pref `aki.update.check.enabled` the CEO can turn off by shipping a policy, and the update host can stop serving.

Allowed without all of the above: Phase 0 and Phase 1 (notify only, a human clicks, the browser's normal download and Windows checks apply). Phase 2 is acceptable as "download and verify, user runs" once the installer is signed; before signing, the doc and UI must say "unsigned: Windows will warn".

## 5. What needs a build to verify (all of it)
1. About and Settings show no error with Phase 0 on (`mochitest` or `tools/aki/qa/smoke.mjs` screenshot).
2. The API call returns the expected release list, and picks pre-releases only when the pref is set.
3. Badge appears and clears; no window layout shift.
4. Downloaded installer keeps Mark-of-the-Web; the hash comparison works on a real 88 MB file.
5. The Dawn Line setup upgrades an existing install in place without losing the profile.
6. (Phase 3) which certificate `updater.exe` trusts; a test update from build N to N+1 on a clean VM.

## 6. Questions for the CEO
- Default for the daily GitHub check: on (recommended, disclosed) or off?
- Keep releases as pre-releases? If yes, the code must use the list endpoint.
- Per-user install location for Phase 3?
- Who holds the MAR private key?

## Sources
In-repo: `surfer.json`, `src/build/moz-build.patch`, `scripts/aki_branding_overrides.py`, `scripts/mar_sign.sh`, `scripts/mar_verify.sh`, `.github/workflows/{windows-installer,publish-preview-release,build}.yml`, `src/zen/about/zen-about.js`, `src/zen/settings/sections/ZenSettingsGeneral.mjs`, `tools/aki-setup/src/logic.rs`. Build: `application.ini`, `update-settings.ini`, `defaults/preferences/firefox.js` in `/tmp/aki-build37/extracted/core`. External items tagged [D] (GitHub releases API and rate limit, Mozilla MAR/updater, policy `Preferences` lock) are from memory and were not re-fetched this session; confirm on docs.github.com and firefox-source-docs.mozilla.org before relying on them.
