# Site facts — every number the Aki site prints, checked against a real source

Each number the v2/v3 Aki site shows is listed here with **where it comes
from** and a status: **Verified** (checked against code/config/a release
artifact in this repo), **Measured** (from a real build/runtime run — named),
**Estimated** (an honest guess, labelled as one on the site), or **Pending**
(waiting on a real source — do not publish a hard number yet).

Source of truth is the code, not the handoff docs. Checked on branch
`docs/site-facts` against `origin/main`, 2026-12-23.

---

## 1. "~402k ad & tracker filter rules" — **Measured live: 408,767 network filters**

- **What ships:** one extension, uBlock Origin, installed by policy —
  [`src/zen/distribution/policies.json`](src/zen/distribution/policies.json):
  `uBlock0@raymondhill.net`, `installation_mode: normal_installed`,
  `private_browsing: true`. **No `filterLists` key is set**, so uBO runs its
  **default enabled lists**: uBO's built-in filters (Badware risks, Privacy,
  Quick fixes, Unbreak), **EasyList**, **EasyPrivacy**, **Peter Lowe's Ad and
  tracking server list**, and the browser-language regional default. On-by-
  default and allowed in private windows — both true per the policy above.
- **The number, measured live (2026-12-23):** launched the Aki 2.0.0 build
  headless over Marionette on a throwaway profile and read uBlock Origin's own
  dashboard (the `tools/aki/qa/smoke.mjs` `adblock-filter-count` step):
  **408,767 network filters + 44,502 cosmetic filters**, `low: false`,
  **uBO 1.77.4**, active and allowed in private windows.
  - **Caveat:** the build measured was sha **`220ecb4`** (BuildID
    20261221211344), **not `31d60fa`** — I did not have the 31d60fa artifact
    locally. The count is driven by the bundled uBO version + its default
    lists, not by Aki's own sha, so `31d60fa` should read the same unless it
    changed the uBO bundle; Dev 3 / Reviewer confirm on the shipping build.
  - It is a **runtime** number, not static in the repo — it drifts a little as
    the upstream lists update.
- **How the site must label it:** "ad & tracker filter rules, from uBlock
  Origin's default lists." **~402k is honest** (live reading ~409k). To survive
  list drift, prefer **"over 400,000"** or "~400k" rather than a pinned exact
  figure. Dev 3 re-confirms against the launch build before go-live.
- **Watch out:** this is a *filter-rule* count, not "trackers blocked." Don't
  conflate the two on the site.

## 2. "4 start-page designs" — **Verified**

- **Themes dir** [`src/aki/newtab/themes/`](src/aki/newtab/themes/):
  `quiet`, `launchpad`, `columns`, `workbench` — exactly four, one `.html` +
  `.js` each.
- **Default** [`prefs/zen/aki-newtab.yaml`](prefs/zen/aki-newtab.yaml#L9-L10):
  `aki.newtab.theme = "quiet"`. Comment: "a stored 'ledger' or any unknown id
  shows quiet."
- **Display names** (Settings → Appearance): Quiet, Launchpad, Space columns,
  Workbench.
- **Site must say:** **four** themes — Quiet (default), Launchpad, Columns,
  Workbench. **Never "16"**, and the 4th is **Workbench, not "Board".** The
  live site's "sixteen ways to begin" is false.

## 3. "0 sends without asking" / AI off by default — **Verified**

- [`prefs/zen/aki-ai.yaml`](prefs/zen/aki-ai.yaml#L15-L16): `aki.ai.enabled =
  false`. Header: on a clean install the AI chrome is hidden and the AkiAI
  actor is not registered. Nothing leaves the page until the user opts in from
  Settings → Appearance.
- **Site must say:** AI is off until you turn it on; no auto-send. True.

## 4. "Aki for Android 2.0" — **Built, unverified on a device**

- `versionName` is 2.0.0 (per CLAUDE.md §4). GeckoView + Jetpack Compose app
  under `android/`.
- **What actually landed** ([`docs/aki-features.md`](docs/aki-features.md)
  §16): two v2-parity items — **Appearance** (System/Light/Dark theme + accent
  Violet/Coral/Pink/Cyan/Ink) and **URL-level session restore** (reopens each
  non-private tab's url + space on cold start; private tabs never saved). Both
  **written, device-verify pending** (no Kotlin compiler in CI's doc env).
- **Not yet released:** the Android release is gated on the git tag
  `android-v2.0.0`, which **does not exist yet** (CI keys the version name and
  publish gate off it).
- **Site must say:** Android app with theme/accent + session restore;
  **preview / not yet published** — do not imply it's on a store.
- **Watch out:** don't list cut desktop features (Rewind, Rail, etc.) as
  Android features. Android has *two* parity items, not the full desktop set.

## 5. Installer size — **Measured on 31d60fa: 99,998,547 bytes (~100 MB)**

- **Current build (`31d60fa`):** the installer (`AkiBrowser-Setup.exe`) is
  **99,998,547 bytes = ~100.0 MB (decimal) / 95.4 MiB**. Source: Dev 3's CI
  measurement, recorded in `aki-website` `dev3/site-v2` `src/content.ts`
  (`INSTALLER_SIZE='~100 MB'`, `INSTALLER_SIZE_VERIFIED=true`), corroborated by
  Reviewer 1. Formal confirmation from Reviewer's run **51135997335** + the
  published `SHA256SUMS.txt` is the final gate before go-live.
- **Units rule (Manager, 2026-12-23):** the site shows **decimal MB** — "about
  100 MB" — everywhere. Use `RELEASE.sizeMB=100` and the exact bytes for the
  checksum text; **do not mix** the MiB figure (95) into display copy.
- **Earlier measurement (superseded):** 88.3 MB (92,614,123 bytes), run
  47460941148, sha `d628691`, 2026-12-05 — an older, smaller build; not the v2
  installer.
- **For the site:** "~100 MB" is now backed. Hold the hero size behind
  `SHOW_HERO_SIZE` until the 31d60fa installer is actually published (see
  `docs/upgrade/release-site-links.md`).

## 6. "~100 MB freed per resting tab" — **Estimated (external, not measured by Aki)**

- **The browser does not measure this.**
  [`src/aki/sleep-saver/AkiSleepSaver.mjs`](src/aki/sleep-saver/AkiSleepSaver.mjs#L22-L28)
  deliberately stores **0 MB** and never reports "MB freed": "the tab's process
  is already gone by the time the discard event fires, so any figure would be a
  guess dressed up as a measurement." `window.AkiStats.summary()` returns only
  `tabsRestedToday` and `trackersBlocked` — **no MB**. The sidebar note reads
  "N tabs are resting. Undo", with no freed figure.
- **So where does ~100 MB come from?** It's a **generic per-tab memory
  rule-of-thumb**, not anything Aki computes. It must be chipped **Estimated**
  everywhere it appears, and the tab calculator must state its assumptions on
  screen (the spec already does: "~2 in 3 idle tabs rest at ~100 MB each",
  output prefixed `~`).
- **Site must say:** labelled estimate only. Never present it as a measured
  per-tab saving, and never show "MB freed" as if the browser reported it.
- **Watch out (juniors):** this is the single most tempting number to
  over-claim. The product intentionally refuses to measure it; the site must
  not quietly invent it.

---

## Summary for the site team

| Site number | Status | Safe to print as-is? |
|---|---|---|
| ~402k filter rules | **Measured live: 408,767** (uBO 1.77.4, build 220ecb4) | Yes — prefer "over 400,000 from uBO default lists"; Dev 3 re-confirms on 31d60fa |
| 4 start themes | Verified | Yes — Quiet/Launchpad/Columns/Workbench |
| AI 0 auto-sends / off by default | Verified | Yes |
| Aki for Android 2.0 | Built, unverified; unreleased | Yes, as "preview" — not "on the store" |
| Installer size | **Measured: 99,998,547 B (~100 MB) on 31d60fa** | Yes, as "about 100 MB" (decimal); hero size gated until the build is published; confirm vs published SHA256SUMS |
| ~100 MB freed/tab | Estimated (external) | Only with an "Estimated" chip and stated assumptions |

**Why:** the site can claim anything the build actually does — but only that.
Two numbers are not ours to state as fact yet: the installer size (unbuilt) and
the per-tab memory saving (the product refuses to measure it). Everything else
has a file in this repo behind it.
