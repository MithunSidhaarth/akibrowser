# Build, installer size & CI audit (Aki)

Prepared from a read-only audit of `.github/workflows/` and the latest
successful Windows build (CI run `47339049412`, built from `main` on
2026-12-04). Nothing here changes code; it is a findings + fix list. Items that
can only be confirmed by a real build are marked **[build]**.

---

## 1. Installer size — verified

**Current Windows installer: ~108 MB** (`108,271,321` bytes ≈ 103 MiB), artifact
`aki-1.0.en-US.win64.installer.exe` from run `47339049412`. This is the only
uploaded file (the ~250 MB portable zip is excluded, `if: ${{ false }}`).

The build is already optimised about as far as it goes:
- **Release**, no PGO: `ZEN_RELEASE=1`, `ZEN_GA_DISABLE_PGO=1`.
- **Debug symbols off**: `configs/common/mozconfig` `--disable-debug-symbols`;
  the Package step also hard-fails if any `.pdb` is found in the payload.
- **en-US only**: `scripts/copy_language_pack.py en-US` (no multi-locale clone).
- **Max compression**: 7-Zip LZMA with a 128 MB dictionary via
  `src/python/mozbuild/mozbuild/action/exe_7z_archive-py.patch`.
- No crash reporter / no signing / no MAR update files.

### Realistic floor — set expectations here
**~100–110 MB is the practical floor for this fork.** A full Gecko browser is a
complete rendering engine + JS engine + media stack; Chromium- and Gecko-based
browsers all land in roughly this range. "Tens of MB" is **not achievable** for
any full browser — only thin wrappers around the OS webview can be that small,
and that would mean giving up Gecko.

What could shave a little more, with trade-offs (all **[build]** to measure):
- Dropping bundled components Aki doesn't need (crash reporter is already out;
  the maintenance service, default-browser agent, notification helper, and
  `pingsender` are small `.exe`s — removing them saves a few MB but affects
  update/telemetry/default-browser UX).
- Disabling WebRTC or other large subsystems — **not recommended**, breaks calls.
- Verdict: we are within ~15–20 MB of the floor. Further trimming is
  diminishing returns against feature loss. Recommend stopping here and calling
  ~108 MB the shipping size.

---

## 2. CI still pointing at Zen — audit + fixes

### 2a. Safe: Zen-publish jobs are repo-gated (won't run on Aki)
`build.yml` guards its release-publishing, flatpak, and release-creation jobs
with `if: ${{ github.repository == 'zen-browser/desktop' && … }}` (lines ~829,
~890). On `MithunSidhaarth/akibrowser` these **silently skip** — they can't push
to Zen infra. Good safety net, but it also means **Aki currently has no release
pipeline of its own** (see §2e).

### 2b. Already disabled (good)
Scheduled, Zen-targeting workflows are commented out with a note:
`check-candidate-release.yml`, `issue-metrics.yml`,
`twilight-release-schedule.yml`. Leave disabled until Aki has its own infra.

### 2c. Cosmetic branding mismatch — builds Aki, labels Zen → **fix**
- `linux-release-build.yml`: `mv dist/aki-*.tar.xz "zen.linux-….tar.xz"` and
  artifact name `zen.linux-…`. **Fix:** rename output + artifact to `aki.linux-…`.
- `build.yml`: source tarball `zen.source.tar.zst` / artifact `zen.source.tar.zst`.
  **Fix:** rename to `aki.source.tar.zst`.
- `macos-universal-release-build.yml:148`:
  `APP_NAME=${{ … 'twilight' && 'Twilight' || 'Zen' }}`. **Fix:** `'Aki'` for the
  non-twilight branch (and decide Aki's twilight/nightly name).
- (`windows-installer.yml` already names everything `aki-*` correctly.)

### 2d. Zen content sources baked in → **fix before any release**
- `.github/workflows/src/generate_release_notes.sh`:
  - `RELEASE_NOTES_URL=…/zen-browser/www/…/release-notes/stable.json` — pulls
    **Zen's** release notes. **Fix:** point to Aki's own release-notes JSON (or
    stub the file) before `create_release` is ever used.
  - "report them on the [issues page](https://github.com/zen-browser/desktop/issues)"
    and the per-fix `zen-browser/desktop/issues/<n>` links. **Fix:** point to
    `MithunSidhaarth/akibrowser/issues`.
- `build.yml` flatpak job: `repository: zen-browser/flatpak` and
  `wget …/zen-browser/flatpak/releases/latest/download/archive.tar`. **Fix:**
  Aki's own flatpak repo/base when/if shipping Flatpak (repo-gated off for now).

### 2e. Secrets — all are Zen's; absent on this repo
These exist in Zen's org, not here. Impact by category:
| Secret(s) | Used by | Impact if absent | Fix |
|---|---|---|---|
| `ZEN_SAFEBROWSING_API_KEY`, `ZEN_MOZILLA_API_KEY`, `ZEN_GOOGLE_LOCATION_SERVICE_API_KEY` | release builds | SafeBrowsing / Mozilla / geolocation services use empty keys — **build still succeeds**, those features degrade | Obtain Aki's own keys for production; empty is fine for test installers (windows-installer.yml sets none) |
| `ZEN_SIGNING_CERT_PEM_BASE64`, `ZEN_SIGNING_PRIVATE_KEY_PEM_BASE64`, `ZEN_MAR_SIGNING_PASSWORD`, `SURFER_CERT_PATCH_*` | signed release + MAR | signed-release jobs **fail at signing** if invoked; unsigned installer (windows-installer.yml) is unaffected | Aki's own code-signing cert + MAR key when real release/update infra exists |
| `DEPLOY_KEY` | checkout of private deps in release builds | private-clone step fails if that path is hit | Aki deploy key, or drop if everything is public |
| `DISCORD_WEBHOOK_URL`, `DISCORD_PING_IDS` | `issue-labeler.yml` (on issue open) | posts to **Zen's** Discord; with secrets absent the ping no-ops/errors | Set Aki's own webhook or remove the Discord step |
| `STUDIO_SERVICE_TOKEN` | `design-tokens.yml` | token-sync step fails/no-ops | Remove or repoint to Aki's design-token source |

### 2f. Update server — intentionally dead (keep)
`updates.akibrowser.invalid` is deliberately a dead `.invalid` host so builds
never auto-update from Zen. Keep until Aki has a real update server (then also
wire MAR signing, §2e).

**Priority order to make a clean Aki release pipeline later:** 2c (names) →
2d (release-notes/issues URLs) → 2e signing/keys → 2e Discord/deploy → build
Aki's own release+update infra (2a/2f).

---

## 3. Build-verification checklist (confirm once a real build exists)

Everything below is written and committed but **cannot be verified in the cloud
dev env** — the Firefox source isn't present, so `src/**` overlays, prefs and
chrome CSS/JS only take effect in a build. Check each in a running build:

**Branding / identity**
- [ ] App runs as **Aki** (binary `aki.exe` — confirmed present in the build log).
- [ ] Aki "a" mark icon shows on the app, taskbar, and **the installer.exe wrapper**
      (the SFX stub icon is swapped via rcedit in `windows-installer.yml`; the
      earlier "installer icon wrong" report should now be fixed — verify).
- [ ] No "Zen"/Firefox trademark names surface in UI; "Based on Zen Browser"
      credit still visible.

**Prefs actually applied** (`prefs/zen/*.yaml`)
- [ ] ETP strict + Total Cookie Protection on; tab auto-unload active.
- [ ] `aki.window-controls.mac=true` → Mac traffic-light controls render per spec
      (12px dots, colours, hover glyphs, unfocused grey, RTL mirror, glyph weight).
- [ ] `aki.newtab.theme` default `launchpad`; the other 3 themes (quiet, columns, board) load (RC1 cut the rest).
- [ ] `xpinstall.signatures.required` is true (RC1 removed the Web Store pref that turned it off).

**Start page**
- [ ] New-tab/home shows the chosen theme; Settings → Appearance → Start page
      picker switches it (thumbnail + live preview).
- [ ] Live data populates (spaces, clock, trackers blocked, MB rested); sample
      data is labelled where live data is absent; motion off under
      `prefers-reduced-motion`.

**Chrome Web Store install — REMOVED in RC1 (2026-12-20); skip this block**
- [ ] On `chromewebstore.google.com` the Chrome UA drops the "Switch to Chrome"
      banner; "Add to Aki" button appears.
- [ ] Click → CRX download → convert → repack (`nsIZipReader`/`nsIZipWriter`) →
      AddonManager install prompt → extension in `about:addons`.
- [ ] `check-manifest` blockers (Chrome-only APIs) still fail at runtime as
      documented.

**Design-distinction features 1–5 & engine scaffolds**
- [ ] Dawn time-of-day accent, floating canvas, tinted pills, spring motion,
      tab-unload "X MB freed" micro-interaction all render; motion respects
      reduced-motion.
- [ ] `AkiSleepSaver` is registered (`AkiChromeUA` and `AkiWebStoreInstall` were removed in RC1)
      and run (confirm wire-up in `ZenPreloadedScripts.js` / actor manifests).

**Packaging**
- [ ] Installer ~108 MB, en-US only, no `.pdb` in payload (Package-step guard).
- [ ] Portable zip not in the default artifact.
