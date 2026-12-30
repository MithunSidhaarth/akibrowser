# Silent background updates for Aki 2.0.2 (real Gecko MAR updater): plan

Researcher, **docs only, no code written**. Follows `docs/research/auto-updates.md` (Phase 3). Tags: **[V]** read in this repo (branch `research/mar-updates`, off `origin/release/v2.0.1-rc` at 151403a) or in the real 2.0.0 Windows build at `/tmp/aki-build37/extracted/core` (BuildID 20261225145921, Gecko 161.0.1); **[D]** Mozilla/Gecko behaviour from memory, re-check before relying on it; **[I]** my inference; **[?]** unverified, needs a build or a test. **Nothing here has run.** CLAUDE.md rule 4 (dead update URL) must be changed by the owner before any of this ships.

## 0. Summary and the surprises
1. **The Gecko updater is already in the build** [V]: `updater.exe`, `maintenanceservice.exe`, `update-settings.ini` (`ACCEPTED_MAR_CHANNEL_IDS=release`), `app.update.channel=release`. `app.update.auto` defaults to **true** and is stored per installation in `update-config.json`, not in prefs (`UpdateUtils.sys.mjs` ~572-577, `defaultValue: true`) [V]. So "enable silent updates" is mostly **give it a live, signed, trusted source**, not turn on a flag.
2. **Today's builds cannot trust any MAR we sign [?, likely].** `windows-installer.yml` never runs `scripts/mar_sign.sh -i` (the step that copies our cert over the updater's built-in certs); only Zen's Linux/mac pipeline does (`.github/workflows/src/release-build.sh:36`) [V]. I also searched the shipped `updater.exe` for the committed cert (`build/signing/public_key.der`) and found **no copy**, and found no Mozilla cert text either [V for the search, ? for the meaning]. Either the stock certs are stored in a form I did not match, or this build does not verify MAR signatures. **First task: find out which**, with the test in section 8.
3. **`build/signing/public_key.der` is a certificate nobody on this team is known to hold the key for** (CN=MAR Signing, from the initial import) [V]. Replace it with a key the CEO generates offline.
4. **The update URL can be set without a rebuild.** `UpdateService.sys.mjs` ~5501-5524 takes `Services.appinfo.updateURL` (the compiled `application.ini` value) but a policy `AppUpdateURL` **overrides** it, and the result goes through `formatUpdateURL`, so `%VERSION%`, `%BUILD_ID%`, `%BUILD_TARGET%`, `%CHANNEL%` work [V]. That also means a static host can serve **per-version manifests** (needed for partial MARs).
5. **Unsigned installer, signed MAR are separate trust paths.** SignPath (`docs/research/signpath-application.md`) signs the installer only; files that the updater drops into `Program Files\AkiBrowser` come from the MAR and are **not** Authenticode-signed unless the build signs `aki.exe`, `updater.exe` and DLLs before packaging [I]. Defender/SmartScreen may react. Decide scope with SignPath.

## 1. Gecko pieces to enable (exact)

| Piece | Today | Change for 2.0.2 | Where |
|---|---|---|---|
| Updater compiled in | `MOZ_UPDATER` on [V] | none | build |
| Update URL (compiled) | `https://updates.akibrowser.invalid/updates/browser/%BUILD_TARGET%/%CHANNEL%/update.xml` [V `application.ini`] | host = our live host. Change `surfer.json` `updateHostname` and `src/build/moz-build.patch` (`MOZ_APPUPDATE_HOST`) together. **Only ever replace `.invalid` with a host we control over HTTPS** | `surfer.json:56`, `src/build/moz-build.patch` |
| Update URL (override, no rebuild) | none | Optional policy `AppUpdateURL` in `src/zen/distribution/policies.json`, e.g. `https://updates.akibrowser.tech/browser/%BUILD_TARGET%/%CHANNEL%/%VERSION%/update.xml` (path template is ours to choose) [V mechanism]. **[?]** An extra active policy may bring back the "managed by your organization" banner; the earlier ETP fix had to allow-list engine SitePolicies (`b0ffdc1`), so the allow-list needs `AppUpdateURL` too | `policies.json`, the allow-list from `b0ffdc1` |
| Auto update | `app.update.auto` = true, per-install file [V] | leave default true. Do **not** lock it (the About/Settings update chooser stays) unless the CEO wants it forced: policies `AppAutoUpdate` / `DisableAppUpdate` exist [D] | none |
| Staging | `app.update.staging.enabled` true [V] | keep: the update is prepared in the background and applied at next start | none |
| Background update when closed | `app.update.background.enabled` default true [V `UpdateUtils`] | **[?]** needs the background-update scheduled task and `MOZ_BACKGROUNDTASKS`; confirm it is built, else updates happen only while Aki runs (still fine) | build |
| Maintenance service | `maintenanceservice.exe` ships [V]; `updater.ini` still has the Mozilla description text [V] | rebrand the text; ensure the installer registers the service, otherwise every update raises a UAC prompt under `Program Files` [D]. **[?]** read `tools/aki-setup` for what it registers | installer, `updater.ini` |
| Channel IDs | `ACCEPTED_MAR_CHANNEL_IDS=release` [V] | MARs must be built with `MAR_CHANNEL_ID=release` (`scripts/mar_verify.sh` already checks) [V] | CI |
| Cert baked into updater | unknown (section 0.2) | run `mar_sign.sh -i` with **our** public cert before the build, and make the Windows workflow do it | `.github/workflows/windows-installer.yml` |
| UI | Gecko updater UI hidden by `aki.update.gecko-updater.enabled=false` [V `prefs/zen/aki-update.yaml`] | set it **true** so About shows the Gecko states (`zen-about-update-*` strings exist [V]) | `prefs/zen/aki-update.yaml` |
| Notify-only check | `aki.update.check.enabled=true` [V] | **turn it off whenever the Gecko updater is on**, so users never get both: default `aki.update.check.enabled=false` and make `AkiUpdateCheck.mjs` return early when `aki.update.gecko-updater.enabled` is true. Keep the module as the fallback if we ever ship a build with the Gecko updater off | `prefs/zen/aki-update.yaml`, `src/aki/updates/AkiUpdateCheck.mjs`, Settings row in `general.inc.xhtml` |

## 2. Key plan: a CEO-held offline MAR signing key

Why: whoever holds this key can run code on every Aki install. It must be harder to steal than a GitHub secret.

1. **Generate on the CEO's own machine, offline.** Use `scripts/mar_sign.sh -g` (it writes `build/signing/{private_key.pem,cert.pem,public_key.der}`, cert valid to 9999) [V], but on a clean machine, not in CI. `.gitignore` already blocks `private_key.pem`, `cert.pem`, `env/` [V]. Only `public_key.der` is committed.
2. **Two keys, not one.** Generate a second, separate key and keep it in a different offline place (printed or on another encrypted drive). Embed both certs (`release_primary.der`, `release_secondary.der`) [V file names in `mar_sign.sh`]; today the script copies the **same** cert into all slots (`primary`, `secondary`, `dep1`, `dep2`), which defeats the point and should be changed. **[?] Whether the updater accepts a MAR signed by either one cert or requires every embedded cert to have signed** (Mozilla dual-signs MARs during rotation [D]). Test with section 8 before counting on the secondary as a backup.
3. **How CI gets MARs signed without the key in the repo or logs.** Recommended: **offline signing**.
   - CI builds the installer, the unsigned complete MAR (and partial MARs), computes SHA-512 and uploads them as a workflow artifact plus a short "release manifest" (tag, commit, file hashes).
   - The CEO downloads them, checks the commit and run URL, signs locally with `signmar -d <nss dir> -n mar_sig -s in.mar out.mar` and verifies with `-v` [V command shape from `mar_sign.sh`], recomputes SHA-512, then uploads the signed MARs and `update.xml` to the release. About 10 minutes per release at our volume.
   - Fallback only with the CEO's **explicit consent**: the Zen-style encrypted secrets (`ZEN_MAR_SIGNING_PASSWORD`, base64 key/cert in secrets, used by `build.yml` "Sign MAR files") [V]. If used: a protected GitHub **environment** with a required reviewer, restricted to release tags, secrets not available to PRs from forks, no `set -x`, and rotate on any leak. This puts the key on GitHub's infrastructure, so it is a weaker option.
4. **Never** write the key password or base64 key into a workflow log. Note `mar_sign.sh` echoes decoding steps only, not values, but it writes `password.txt` into `build/signing/nss_config` (removed by `cleanup_certs`) [V]; keep it off shared runners.
5. **Backups:** the private key lives in two places the CEO controls (encrypted), never emailed, never in chat. Recovery drill once a year.
6. **Hardware token [?]:** `signmar` uses an NSS database; whether a PKCS#11 token (YubiKey) works with it was not checked.

## 3. Hosting

- **`update.xml` on a stable HTTPS URL we control** (recommended: `updates.akibrowser.tech`, a static site on the same host as the website; the domain exists [V `docs/upgrade/research/E-strategy-adblock.md`], DNS and who controls it were not checked). Static files only.
- **MAR files on GitHub Releases** as release assets (immutable per-tag URLs, no extra hosting). The XML points at them.
- **Manifest content [D shape, `mar_verify.sh` already checks hash and size [V]]:**
  ```xml
  <?xml version="1.0"?>
  <updates>
    <update type="minor" displayVersion="2.0.2" appVersion="2.0.2" platformVersion="161.0.1" buildID="…" detailsURL="https://github.com/MithunSidhaarth/akibrowser/releases/tag/v2.0.2">
      <patch type="complete" URL="https://github.com/MithunSidhaarth/akibrowser/releases/download/v2.0.2/Aki-2.0.2-win64.complete.mar" hashFunction="sha512" hashValue="…" size="…"/>
      <patch type="partial"  URL="…/Aki-2.0.1-to-2.0.2.partial.mar" hashFunction="sha512" hashValue="…" size="…"/>
    </update>
  </updates>
  ```
- **Layout:** `updates/browser/WINNT_x86_64-msvc-x64/release/update.xml` for the compiled URL. **[?] confirm `%BUILD_TARGET%` for our build** (print it from a build). A single static file can offer only one partial, from one old version. For more, use the policy `AppUpdateURL` with `%VERSION%` in the path and one manifest per shipped version (generated by CI); start with **complete MARs only** (about the size of the installer, roughly 90-100 MB per update [V installer ~100 MB]) and add partials in 2.0.3.
- **Redirects:** release asset URLs on GitHub answer with a redirect to another host [D]. Gecko follows it; the MAR signature and SHA-512 are the real protection, not the host. **[?]** confirm the updater download works across that redirect in a test.
- **Kill switch:** replace `update.xml` with `<updates/>` and nobody is offered anything.

## 4. CI steps: complete and partial MARs from the Windows build

Where it fits: Aki's Windows build is the `windows-installer.yml` workflow (Linux runner, cross-compile, wine for rcedit) [V]; MAR code today exists only in Zen's `windows-release-build.yml` (it renames `./dist/output.mar`, line 318) and `build.yml` (sign/verify) [V]. The installer workflow header says "no update (MAR) files" [V].
1. **Before building:** `bash scripts/mar_sign.sh -i` with the **new** `build/signing/public_key.der` (two certs, see 2.2) so `updater.exe` embeds them. Add to `windows-installer.yml`.
2. **Build the MAR host tools** (`mar`, `signmar`, `mbsdiff`): the macOS workflow already builds them with `--enable-project=tools/update-packaging` [V `macos-universal-release-build.yml:107`]; reuse that recipe on Linux [?].
3. **Complete MAR:** produced by packaging (`npm run package` -> `dist/output.mar` in Zen's flow [V]) or Mozilla's `tools/update-packaging/make_full_update.sh` [D]. Set `MAR_CHANNEL_ID=release`, product version 2.0.2.
4. **Partial MAR (from 2.0.3):** `make_incremental_update.sh` between the **previous release's unpacked build** and the new one [D]; keep the previous release's complete MAR as input.
5. **Hash:** `sha512sum` each MAR, write `update.xml` from a template (generated, never hand-edited).
6. **Upload unsigned MARs and the draft manifest as an artifact**; the CEO signs offline (section 2.3), then publishes.
7. **Verify before publish:** `scripts/mar_verify.sh` (checks signature against `public_key.der`, channel IDs, and sha512 + size in the manifest) [V]. Adapt its hard-coded Zen file names (`linux.mar`, `zen.linux-x86_64.tar.xz`) for Windows.
8. **Smoke:** `tools/aki/qa/smoke.mjs` against the updated build [V exists].

## 5. What happens to 2.0.0 and 2.0.1 installs

- Those builds have the **dead URL compiled in** [V] and an unknown cert set (0.2). They **cannot** auto-update to a MAR. Every existing user needs **one manual install** of the first updater-enabled build (2.0.2) over the top.
- 2.0.1 users will hear about 2.0.2 through the notify-only check shipped in 2.0.1 (badge + About row, once a day) [V `AkiUpdateCheck.mjs`]. 2.0.0 users have no check and will only find out from the website/README.
- Whether the Dawn Line setup upgrades an existing install in place without touching the profile is **[?] unverified**; test before telling people to "install over it".
- The policy `AppUpdateURL` cannot be pushed to old installs (it lives in the install directory), so it does not help them.
- From 2.0.2 on, users stay current with no further manual installs, provided the signing key and host remain usable.

## 6. Failure, rollback and "no popup"

**Behaviour (Gecko, partly read):**
- Update is downloaded in the background, then staged (`app.update.staging.enabled=true` [V]) and applied at the next normal restart. No dialog; Aki's own sidebar "Update Complete" card (`ZenUpdates.mjs`) is the only message [V].
- If a partial MAR fails to apply, Gecko falls back to the complete one (`UpdateService.sys.mjs` ~1842-1853: `getPatchOfType(update, "partial")`, `oldType == "partial" && patchCount == 2`) [V]. Failed apply keeps the old version; retries are capped (`app.update.download.maxAttempts` 2, `app.update.backgroundMaxErrors` 10) [V prefs].
- A MAR with a bad signature or hash is rejected and never applied [D; ties to 0.2: only true once our cert is baked in and verification is on].
- **There is no downgrade.** Rollback means shipping a **newer** fixed version and, if needed, emptying `update.xml` to stop the bad one. Prepare a "bad release" runbook: pull the manifest within minutes, publish 2.0.x+1.
- **Popups still possible:** a UAC prompt if the maintenance service is missing (section 1); an elevation or "restart to update" dialog after `app.update.promptWaitTime` (691200 s = 8 days) [V pref value from branding, behaviour **[?]**]. Test and, if a dialog appears, hide it with CSS/pref rather than disabling the updater.
- **Rule for the CEO's "Opera-style":** apply on next restart, never force-restart a running browser.

## 7. Threat model

| Threat | Impact | Mitigation | Residual / unverified |
|---|---|---|---|
| **Key loss** | cannot sign updates; every install stuck | two keys offline, two locations, yearly drill (2.2, 2.5); documented re-key path = new manual installer with new cert baked in | whether either key alone is accepted **[?]** |
| **Key theft** | attacker pushes malware to all installs | offline key, passphrase, signing only on a dedicated machine, optional hardware token; never in CI secrets unless the CEO consents | worst case; rotate by shipping a manual installer with new certs |
| **Host takeover** (update host or GitHub account) | can serve a manifest, cannot forge a signed MAR; can withhold updates or serve **older signed MARs** | TLS only, 2FA on GitHub/Cloudflare, branch and tag protection, signature + SHA-512 | **downgrade/replay [?]:** the XML version is not signed. Test whether the updater accepts an older signed MAR offered under a newer `appVersion`; if it does, add version binding (see below) |
| **Downgrade / replay** | old vulnerable build reinstalled | Gecko compares `appVersion` in the manifest to the running version [D]; plan to verify the updater also checks the version inside the MAR; if not, keep manifests per `%VERSION%` and pin the exact `buildID` | needs the test in section 8 |
| **Redirect** (to attacker host, or HTTP) | attacker serves a different MAR | MAR must pass signature + SHA-512 whatever host served it; our manifest is HTTPS only; compiled URL cannot be changed by a web page; policy `AppUpdateURL` is admin-only | confirm the updater refuses non-HTTPS URLs **[?]** |
| **Malicious build gets signed** (CI compromised) | signed malware | CEO verifies commit, run URL and tag before signing; SignPath-style manual approval; protect workflow files; no unreviewed PRs run release workflows | the build is not reproducible, so a compromised runner is detectable only by review |
| **Unsigned files in the MAR** | Defender/SmartScreen flags; users cannot tell origin | agree with SignPath whether `aki.exe` and DLLs are signed before packaging (0.5) | unverified |
| **Private-window privacy** | the update ping reveals IP/version to our host | disclose in README and privacy page (already done for the GitHub check in the 2.0.1 docs); no identifiers beyond what the URL variables contain | confirm what `%BUILD_ID%` etc. leak |

## 8. Tests that decide the plan (run on a throwaway VM and throwaway profile)

1. **Does `updater.exe` verify signatures?** Build with a throwaway key, bake its cert in (`mar_sign.sh -i`), serve a MAR signed with a **different** key from a local HTTPS test host (policy `AppUpdateURL` pointing at it). Expect rejection. If it applies, verification is off in our build: fix first.
2. **Accept with the right key; accept/reject with one of two embedded certs.**
3. **Replay:** offer an older signed MAR under a newer `appVersion`. Expect rejection.
4. **Redirect:** serve the MAR via a 302 from another host (like GitHub). Expect download works and hash is checked.
5. **Staging + restart:** after download, no dialog; after restart the About version is the new one; the profile is intact.
6. **Elevation:** with and without the maintenance service, count UAC prompts.
7. **Failure:** truncate a MAR; corrupt the hash; stop the network mid-download; confirm the old version still runs.
8. **`%BUILD_TARGET%` value** printed from a real build; manifest path matches.
9. **Banner:** with `AppUpdateURL` policy active, confirm the "managed by your organization" banner stays hidden.

## 9. Phased plan for 2.0.2 (effort in working days, my estimate)
| Step | Who | Days | Gate |
|---|---|---|---|
| A. CEO decisions: host, key custody, secondary key, change rule 4 | CEO | 0.5 | written yes/no |
| B. Generate keys offline, commit new `public_key.der` | CEO | 0.5 | fingerprint recorded |
| C. Windows workflow: `mar_sign.sh -i`, build `mar` tools, make complete MAR, upload artifact | Dev | 2-3 | unsigned MAR in artifact |
| D. Test harness (section 8) incl. local HTTPS test host | Dev | 2 | tests 1-4 pass |
| E. Manifest generator + `mar_verify.sh` for Windows + release runbook | Dev | 1-2 | verify passes in CI |
| F. Flip prefs (`gecko-updater.enabled=true`, `check.enabled=false`), real host in `surfer.json`/`moz-build.patch`, rebrand maintenance-service text | Dev | 1 | build passes |
| G. Cut 2.0.2, **manual install announced for 2.0.0/2.0.1 users**, then cut 2.0.3 and watch a real update happen | CEO + Dev | 1 | a clean VM updates 2.0.2 -> 2.0.3 silently |
| H. Partial MARs and per-version manifests | Dev | 2 | later (2.0.4) |
Total about 8-11 working days plus build-and-wait time (each build takes hours). **The plan fails closed:** if tests 1 or 3 fail, do not ship the live host.

## 10. Not verified / cannot say
- Whether our `updater.exe` verifies MAR signatures at all, and which certs it holds (0.2).
- Whether one embedded cert suffices (2.2), whether `signmar` accepts a hardware token (2.6).
- `%BUILD_TARGET%` for our build; the redirect, downgrade, `promptWaitTime` and maintenance-service behaviours.
- Whether background update (browser closed) is built and works.
- Authenticode-signing scope inside the MAR.
- All [D] items (Mozilla's script names and XML shape, policy names, UAC behaviour) are from memory; confirm in Mozilla's source docs before implementing.
- Domain `akibrowser.tech`: seen serving the website; DNS control and whether an `updates.` subdomain is available were not checked.

## Sources (in-repo)
`surfer.json`, `src/build/moz-build.patch`, `src/zen/distribution/policies.json`, `prefs/zen/aki-update.yaml`, `scripts/mar_sign.sh`, `scripts/mar_verify.sh`, `.github/workflows/{windows-installer,windows-release-build,build,macos-universal-release-build}.yml`, `.github/workflows/src/release-build.sh`, `src/aki/updates/AkiUpdateCheck.mjs`, `docs/research/auto-updates.md`. Real build `/tmp/aki-build37/extracted/core`: `application.ini`, `update-settings.ini`, `updater.ini`, `updater.exe`, `omni.ja` -> `modules/UpdateService.sys.mjs`, `modules/UpdateUtils.sys.mjs`, `defaults/preferences/firefox.js`.
