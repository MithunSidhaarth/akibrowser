# Release → site download links: ready-to-paste plan for Dev 3 (HELD)

**Status: PLAN / PATCH. Do not apply yet.** Apply **only after** the Manager
relays an explicit **CEO yes** on publishing **and** the v2 releases are
**published** on GitHub.

**Target branch: `aki-website` `dev3/site-v2`** (the vehicle for the whole v2
site update — Manager, 2026-12-23). **Do NOT apply on bare `aki-website` main**,
or the hero-size gating gets built twice. **Dev 3 applies these field changes on
`dev3/site-v2`**; this doc is the canonical source for exactly what to change.
No push to any `main`.

All links derive from two objects in `dev3/site-v2` `src/content.ts`:
**`RELEASE`** (Windows) and **`ANDROID`**. Swap the fields, the URLs/buttons/
spec rows follow.

---

## 0. What's already done on `dev3/site-v2` (don't rebuild it)

Commit `53a2290` already added the hero-size scaffolding, so the apply step is
**field swaps + one flag flip**, not new component work:

- `INSTALLER_SIZE = '~100 MB'` and `INSTALLER_SIZE_VERIFIED = true` — present.
- `SHOW_HERO_SIZE = false` — present; the 3 hero/band mentions are already
  gated on it. **Apply = flip to `true`** once the installer is published.
- `RELEASE_SIZE = \`~${Math.round(RELEASE.bytes / 1e6)} MB\`` — present; it
  auto-recomputes to `~100 MB` the moment `RELEASE.bytes` is updated.
- A comment records the measured size: **build 31d60fa, `AkiBrowser-Setup.exe`
  = 99,998,547 bytes (~100.0 MB, 95.4 MiB).**

What is **not** done on that branch: `RELEASE`/`ANDROID` still hold the old
`1.0-preview.1` tag/file/version/bytes/sha. That is the swap below.

---

## 1. Units — decimal MB everywhere (Manager's rule, overrides MiB)

Show **decimal MB** across the site: the installer is **"about 100 MB."**
- `RELEASE.sizeMB = 100` (decimal: `round(99998547 / 1e6)`), **not** 95 (MiB).
- `RELEASE.bytes = 99998547` (exact — drives the checksum/bytes text and `RELEASE_SIZE`).
- `INSTALLER_SIZE = '~100 MB'` (already set) and `RELEASE_SIZE` (auto) both read ~100 MB.
- **Do not mix the MiB figure (95) into any display copy.** MiB is for the
  record only (site-facts §5), never the site.

---

## 2. The v2 releases (PROPOSED — tag naming is the CEO's call)

| | Windows | Android |
|---|---|---|
| **Tag** | `v2.0.0-preview.1` | `android-v2.0.0` |
| **Asset(s)** | `Aki-Setup-2.0.0-win64.exe` | `Aki-Android-2.0.0-arm64.apk`, `Aki-Android-2.0.0-arm32.apk` |

These tag/file names are **Reviewer 1's proposal and are not final**: the tag
naming and the display `version` wording are **with the CEO** (Manager routed
it). **Hold the `tag`, `file`, `file32` and `version` fields until the Manager
relays the chosen wording**, then set them to match the **actual published
asset names**. Everything else below can be prepared now.

- **v2 Android is arm64 + arm32 ONLY — no x86_64 button.** `content.ts` has no
  x86_64 field; add none. (This **supersedes** the "add x86_64" line in
  `aki-website` `docs/site-copy-v2.md` §3, which was for the 1.2 interim.)
- Tag mismatch to confirm: Windows tag has `-preview.1`, Android tag does not.
  Keep the **display `version` consistent** regardless (CEO picks; e.g. "2.0"
  for both).

---

## 3. Ready-to-paste — `RELEASE` (Windows), `content.ts` lines 8–18

Replace the object with this. `‹…›` = fill at apply from the published release;
**held** = wait for the CEO wording (do not guess).

```ts
export const RELEASE = {
  version: '‹held — CEO wording›',           // was '1.0 preview 1'
  tag: 'v2.0.0-preview.1',                    // ‹held — CEO tag naming›
  date: '‹publish date›',                     // was '7 December 2026'
  engine: 'Gecko 161',                        // unchanged (build is Gecko 161.0.1)
  file: 'Aki-Setup-2.0.0-win64.exe',          // ‹held — match published asset name›
  sizeMB: 100,                                // decimal; was 90
  bytes: 99998547,                            // measured on 31d60fa
  arch: 'Windows · x86_64',                   // unchanged
  sha256: '‹sha256 from SHA256SUMS.txt›',     // was '75bb…bf596'
}
```

Then **`SHOW_HERO_SIZE = false` → `true`** (same step, after the release is up).
`INSTALLER_SIZE`/`INSTALLER_SIZE_VERIFIED`/`RELEASE_SIZE` need no edit.

Renders that follow automatically (no edit): `DownloadPage.tsx:39/74/120`
(button, "100 MB · .exe · x64", Specs "Size" row `{sizeMB} MB ({bytes} bytes)`),
and `INSTALLER_SIZE`/`SHOW_HERO_SIZE` in `SignalHero.tsx`, `Horizon.tsx`,
`FeaturesPage.tsx`.

Derived URLs (auto — verify 200 after apply):
`INSTALLER_URL` → `…/download/v2.0.0-preview.1/Aki-Setup-2.0.0-win64.exe`,
`RELEASE_PAGE` → `…/releases/tag/v2.0.0-preview.1`,
`SUMS_URL` → `…/download/v2.0.0-preview.1/SHA256SUMS.txt`.

---

## 4. Ready-to-paste — `ANDROID`, `content.ts` lines 27–34 (dev3/site-v2: ~37–44)

```ts
export const ANDROID = {
  version: '‹held — CEO wording›',                 // was '1.0 preview 1'
  tag: 'android-v2.0.0',                           // ‹held — CEO tag naming›
  file: 'Aki-Android-2.0.0-arm64.apk',             // ‹held — match published asset›
  file32: 'Aki-Android-2.0.0-arm32.apk',           // ‹held — match published asset›
  sizeMB: ‹arm64 apk decimal MB›,                  // was 97
  needs: 'Android 8 or later',                     // confirm against the build
}
```

- No `sha256` field exists for Android — none to fill; still verify both APKs
  by hand against the Android release's `SHA256SUMS`.
- **No x86_64** field, no x86_64 button.
- Render: `AndroidBand.tsx:160` (`{version} · .apk · {sizeMB} MB · {needs}`).
- Derived URLs (auto): `ANDROID_URL`, `ANDROID_URL_32`, `ANDROID_RELEASE_PAGE`
  off `android-v2.0.0`.

---

## 5. Apply-time checklist (Dev 3, on `dev3/site-v2`, after CEO yes + published)

- [ ] Manager has relayed the CEO's **tag naming + display `version`** wording → set `tag`/`file`/`file32`/`version`.
- [ ] Both GitHub releases are public (not draft).
- [ ] From the Windows `SHA256SUMS.txt`: set `RELEASE.sha256`; confirm `RELEASE.bytes` (expect `99998547`); set `RELEASE.date`.
- [ ] `RELEASE.sizeMB = 100` (decimal). No MiB in display.
- [ ] `ANDROID.sizeMB` from the arm64 APK (decimal); confirm `needs`.
- [ ] Flip `SHOW_HERO_SIZE` → `true`.
- [ ] `curl -I` every derived URL → `200` (installer, 2 APKs, 2 release pages, SUMS).
- [ ] No Android x86_64 button anywhere.
- [ ] `npx tsc --noEmit` and `npm run build` pass.
- [ ] Download-page SHA-256 equals `SHA256SUMS.txt` exactly.

---

## 6. One-line diff summary (for the apply commit on dev3/site-v2)

Windows `v1.0.0-preview.1` → `v2.0.0-preview.1` (`Aki-Setup-2.0.0-win64.exe`,
sizeMB 100 / bytes 99,998,547 / sha from SUMS), Android
`android-v1.0.0-preview.1` → `android-v2.0.0` (arm64+arm32, no x86_64),
`SHOW_HERO_SIZE` → true. Tag/version wording per CEO. Closes the
two-releases-stale gap (site still pins v1.0.0-preview.1).
