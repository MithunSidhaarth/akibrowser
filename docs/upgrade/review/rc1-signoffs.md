# RC1 review sign-offs (Reviewer 1, 2026-12-20)

Integration branch `release/v1.1.0-preview.1`. Harness: `node tools/aki/sim/run.mjs`
(layers 1-3 plus the render layer): 0 new faults. Known open faults are listed in
`tools/aki/sim/known-faults.json` and only shrink.

## Signed off and merged
| Item | Branch / tip | Checked by |
|---|---|---|
| Chrome UA + Web Store cut | dev1/cut-chrome-ua-webstore | reading, no dangling refs |
| Desktop ad-block (bundled uBO, policy `normal_installed` + `private_browsing`) | dev1/adblock-bundled-ubo cb72f9d | reading + sim (7 scenarios on the real API); pin SHA-256 matches AMO file |
| Start-page idle timer | dev1/newtab-idle-timer a549aa6 | render sim: idle/polling pass; 4 unit tests |
| Android ad-block + private-tab refilter + honest counts | android/p0-1-adblock 8edc4ee | reading; AdBlockLogic unit tests (Dev 2 ran them) |
| Android private links, S2 FLAG_SECURE, S3 no suggestions, S5 URL guard, section H | android/p0-2-private-links 0b4a767 | reading; pure-logic unit tests (Dev 2 ran them) |
| Cuts: Rewind, Spaces, Undo, Page Watch, Capture, Compare, Side apps, Beam, cursor, sounds, extra looks, 14 themes, quick tabs | dev3/cut-rewind, dev3/cut-spaces 2bb6009 | reading + path/pref/test checks |
| Start-page CSP, launch hold cap, Zen store / Share menus hidden, IST fix | dev3/cut-spaces | see below |
| Icon package | dev3/icons 3f7ace2 | reading; paths exist; rcedit step points at the new firefox.ico |

## Verified here
- IST patch `git apply --check` passes against `FIREFOX_161_0_1_RELEASE` (UnitConverterTimezone.sys.mjs).
- `nsITrackingDBService` constants TRACKERS_ID, CRYPTOMINERS_ID, FINGERPRINTERS_ID, SOCIAL_ID exist in the 161.0.1 IDL.
- `package-manifest.in` patch applies to 161.0.1; bundled uBO xpi SHA-256 and signature file checked.

## Unverified until a build or a device
- Start-page CSP accepted by Gecko on chrome:// (static test only; render sim bypasses CSP).
- uBO installs, is enabled and allowed in private windows on a fresh Windows profile (CI smoke is not built yet).
- Android: onReady gate not implemented (6 s timeout + private-permission settle is what ships); late-ready reload (emulator test A5); FLAG_SECURE behaviour; GeckoView API signatures.
- Android count label says "trackers": onContentBlocked is believed to fire only for cancelled requests (section H Q5), not confirmed on a device.
- Icons and tile colour as rendered in the installer; installer .exe icon swap (rcedit).
- Real YouTube ad blocking: only the owner's device test (adblock-test.md) decides this.
- Everything under `src/` is unrun: nothing here has been through a CI build since d628691.

## Open lows (not blocking)
- Android: `loadUri(url)` is passed the untrimmed string after `isLoadable` trims it; pass `url.trim()`.
- Android: some labels still use contractions ("isn't", "couldn't"), against the en-GB house rule.
- Update URL is still the dead `updates.akibrowser.invalid`.
