# Release → site download links: exact old→new (PLAN, HELD)

**Status: PLAN ONLY. Do not apply.** Apply to the `aki-website` repo **only
after** (1) the Manager relays an explicit **CEO yes**, **and** (2) the v2
releases are actually **published** on GitHub. Until both are true, nothing in
the site changes. No PR, no push to `aki-website` `main`.

Every download link on the site is derived from two objects in
`aki-website` `src/content.ts`: **`RELEASE`** (Windows) and **`ANDROID`**.
Change those objects and the URLs, buttons, size strings and spec rows follow.
Field locations below are from the current `content.ts` (pre-apply).

---

## 0. Why this update (two problems, one change)

1. **The site is two releases stale.** `content.ts` still pins
   `v1.0.0-preview.1` (7 Dec 2026) — the *oldest* build. The live published
   build is `v1.2.0-preview.1`. Jumping straight to **v2** closes that gap in
   one step; the interim "pin to 1.2 first" idea in
   `aki-website` `docs/site-copy-v2.md` §3 is then moot.
2. **v2 needs real, verified links.** Fill size/bytes/sha **only** from the
   published `SHA256SUMS.txt` — never guess.

**Supersedes:** `site-copy-v2.md` §3 said "add the x86_64 Android link." That
was for the 1.2 interim build. **v2 Android is arm64 + arm32 ONLY — no
x86_64 button.** Do not add one.

---

## 1. The v2 releases (as specified by Reviewer 1)

| | Windows | Android |
|---|---|---|
| **Tag** | `v2.0.0-preview.1` | `android-v2.0.0` |
| **Asset(s)** | `Aki-Setup-2.0.0-win64.exe` | `Aki-Android-2.0.0-arm64.apk`, `Aki-Android-2.0.0-arm32.apk` |
| **Checksums** | `SHA256SUMS.txt` on the tag | (verify against its release's sums) |

**Flag for the Manager/Reviewer:** the Windows tag carries `-preview.1` but the
Android tag is `android-v2.0.0` (no `-preview`). Confirm the display wording so
the site is consistent (e.g. both shown as "2.0 preview", or Windows "2.0
preview 1" + Android "2.0"). Pick one before apply.

---

## 2. `RELEASE` (Windows) — `content.ts` lines 8–18, 24

| Field | Old (live now) | New (v2) | Source at apply |
|---|---|---|---|
| `version` | `'1.0 preview 1'` | `'2.0 preview 1'` *(confirm wording, §1)* | — |
| `tag` | `'v1.0.0-preview.1'` | `'v2.0.0-preview.1'` | fixed |
| `date` | `'7 December 2026'` | `'<publish date>'` | GitHub release date |
| `engine` | `'Gecko 161'` | `'Gecko 161'` | build is Gecko 161.0.1 — keep |
| `file` | `'Aki-Setup-1.0-preview-win64.exe'` | `'Aki-Setup-2.0.0-win64.exe'` | fixed |
| `sizeMB` | `90` | `<round(bytes / 1048576)>` | computed from bytes |
| `bytes` | `94204851` | `<exact asset bytes>` | release asset size |
| `arch` | `'Windows · x86_64'` | unchanged | — |
| `sha256` | `'75bb…bf596'` | `'<sha256 of the .exe>'` | `SHA256SUMS.txt` |

**`INSTALLER_SIZE`** (line 24, a separate string): `'90 MB'` → `'<sizeMB> MB'`.
**It must equal `${RELEASE.sizeMB} MB`** — three values carry the size and must
agree: `RELEASE.sizeMB`, `RELEASE.bytes`, `INSTALLER_SIZE`.

> **Size formula (match the existing convention):** `sizeMB` is **MiB-rounded**
> — `94204851 / 1048576 = 89.8 → 90`. Use `round(bytes / 1048576)`, not
> `bytes / 1e6`.

### Where these render (no edit needed — they read the fields)
- `DownloadPage.tsx:39` button "Download {sizeMB} MB installer"
- `DownloadPage.tsx:74` "{sizeMB} MB · .exe · x64"
- `DownloadPage.tsx:120` Specs "Size" row → `{sizeMB} MB ({bytes} bytes)`
- `SignalHero.tsx:147`, `Horizon.tsx:126`, `FeaturesPage.tsx:59` → `INSTALLER_SIZE`

### Derived URLs (auto from `tag`/`file` — verify they 200 after apply)
- `INSTALLER_URL` → `…/releases/download/v2.0.0-preview.1/Aki-Setup-2.0.0-win64.exe`
- `RELEASE_PAGE`  → `…/releases/tag/v2.0.0-preview.1`
- `SUMS_URL`      → `…/releases/download/v2.0.0-preview.1/SHA256SUMS.txt`

---

## 3. `SHOW_HERO_SIZE` — **new flag, does not exist yet**

Reviewer: "flip `SHOW_HERO_SIZE` false→true once the installer is published."
There is **no such constant in the site today** — the installer size is shown
**unconditionally** (hardcoded `'90 MB'`). So the apply step must **introduce**
it, defaulting to **false**, and gate the hero/band size mentions so the site
never shows a stale or placeholder size before the real v2 size is known:

1. Add to `content.ts`: `export const SHOW_HERO_SIZE = false`.
2. Gate the three `INSTALLER_SIZE` mentions on it:
   - `SignalHero.tsx:147` — the hero HUD "Installer **{INSTALLER_SIZE}**"
   - `Horizon.tsx:126` — "Built on Gecko, {INSTALLER_SIZE} to download."
   - `FeaturesPage.tsx:59` — same line.
   When `false`, drop the size clause (e.g. "Built on Gecko." / HUD without the
   size); when `true`, show it as now.
3. The **DownloadPage** size/bytes (§2) are the page people go to for the real
   number — fill those at publish rather than gate them, so the download page
   always states the true size once live.
4. **Flip `SHOW_HERO_SIZE` to `true` only after** `RELEASE.sizeMB`/`bytes`/
   `INSTALLER_SIZE` are set from the real artifact.

*(This is the one item that is more than a `content.ts` value swap — it touches
three components. Keep it minimal: one flag, one `&&` per mention.)*

---

## 4. `ANDROID` — `content.ts` lines 27–34

| Field | Old (live now) | New (v2) | Source at apply |
|---|---|---|---|
| `version` | `'1.0 preview 1'` | `'2.0'` *(confirm wording, §1)* | — |
| `tag` | `'android-v1.0.0-preview.1'` | `'android-v2.0.0'` | fixed |
| `file` | `'Aki-Android-1.0.0-preview.1-arm64.apk'` | `'Aki-Android-2.0.0-arm64.apk'` | fixed |
| `file32` | `'Aki-Android-1.0.0-preview.1-arm32.apk'` | `'Aki-Android-2.0.0-arm32.apk'` | fixed |
| `sizeMB` | `97` | `<arm64 apk MiB>` | release asset size |
| `needs` | `'Android 8 or later'` | confirm (keep unless the build changed it) | — |

- No `sha256` field exists for Android, so there is none to fill — still verify
  both APKs against the Android release's `SHA256SUMS` by hand at apply.
- **No x86_64 field** exists and **none is added** (v2 = arm64 + arm32 only).
- Renders: `AndroidBand.tsx:160` ("{version} · .apk · {sizeMB} MB · {needs}").

### Derived URLs (auto — verify after apply)
- `ANDROID_URL`         → `…/releases/download/android-v2.0.0/Aki-Android-2.0.0-arm64.apk`
- `ANDROID_URL_32`      → `…/releases/download/android-v2.0.0/Aki-Android-2.0.0-arm32.apk`
- `ANDROID_RELEASE_PAGE`→ `…/releases/tag/android-v2.0.0`

---

## 5. Apply-time checklist (run only after CEO yes + published)

- [ ] Both GitHub releases exist and are **public** (not draft).
- [ ] Pull `SHA256SUMS.txt`; set `RELEASE.sha256`, `RELEASE.bytes`.
- [ ] `RELEASE.sizeMB = round(bytes / 1048576)`; `INSTALLER_SIZE = "${sizeMB} MB"` — all three agree.
- [ ] Set `RELEASE.date` to the real release date; confirm `version` wording (§1).
- [ ] Set `ANDROID.sizeMB` from the arm64 APK; confirm `version`/`needs`.
- [ ] Add `SHOW_HERO_SIZE = false`; gate the 3 hero/band mentions (§3); flip to `true` after sizes are set.
- [ ] `curl -I` every derived URL → `200` (6 Windows/Android links + 2 release pages + SUMS).
- [ ] No Android x86_64 button anywhere.
- [ ] `npx tsc --noEmit` and `npm run build` pass.
- [ ] Download page SHA-256 matches `SHA256SUMS.txt` exactly (keep that discipline — the old pin matched).

---

## 6. One-line diff summary (for the apply PR description)

Windows `v1.0.0-preview.1` → `v2.0.0-preview.1` (`Aki-Setup-2.0.0-win64.exe`),
Android `android-v1.0.0-preview.1` → `android-v2.0.0`
(`Aki-Android-2.0.0-arm64/arm32.apk`), size/bytes/sha from the published
`SHA256SUMS.txt`, add `SHOW_HERO_SIZE` (true once the installer is up). No
x86_64. Closes the two-releases-stale gap.
