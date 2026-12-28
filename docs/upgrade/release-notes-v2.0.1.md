<!--
DRAFT by the Researcher for the CEO. Based on commits v2.0.0-preview.1 (7c8c928) .. release/v2.0.1-rc (7d8e248), read from the repo.
Remove this comment, the "Needs verification" section and the "Before publishing" section before the public copy goes out.
Nothing below ran in a real 2.0.1 build yet: every item says what was only written.
-->

# Aki 2.0.1 (pre-release)

A small update to Aki 2.0 preview 1: it closes some private-window leaks on the start page, cleans up wording, removes the Donate links, and adds a quiet check for new versions. Still a **pre-release**: please test it and tell us what breaks.

## What changed since 2.0.0-preview.1

**Private windows**
- **The start page no longer reads or writes your saved quick tabs, scratch note or pinned sites in a private window.** This covers the Quiet, Launchpad and Columns start pages. Before this, those items were stored in a place that private windows share with normal ones, so a private start page could show them. The fix treats an unknown state as private. Private windows also keep their earlier rule of showing no history tiles.
- **The private-window banner has new wording.** It now reads: "Aki does not save history, cookies or form entries from private windows. Downloads and bookmarks you make are kept. Your network and the sites you visit can still see what you do." The private space in the sidebar is named "Private" instead of "Incognito".

**Start page wording and empty states**
- **Tracker count wording.** The count now says "N tracker connection(s) blocked today" on Quiet and Launchpad. Launchpad hides the line when the count is 0 or the data is a sample, instead of showing "0 trackers blocked".
- **Quiet start page, empty state.** With no quick tabs it shows "Ad blocking is on" and an "Add quick tab" tile, instead of a paragraph and a button. It shows a 7-day tracker figure only when a real one exists; the current build gives only today's count, so that phrase stays hidden.
- **Tiles.** Tiles show the site's real name instead of a piece of its address, and show the first letter when a site has no icon, instead of a blank square.

**Sidebar**
- Nothing visible changed. A named space switcher was tried in this cycle and then reverted, so the sidebar is the same as in preview 1 apart from the "Private" name above.

**Donate removed.** Three places that offered a donation are gone: the "Update Complete" card, the Settings navigation link, and the button in the Library footer. There is no donation page, so those links promised something that did not exist.

**A quiet check for new versions.** Once a day, Aki asks GitHub whether a newer release exists. If one does, you get a small badge on the Aki mark and a row in Settings → About with a Download button that opens the release page. Aki does not download or install anything by itself. You can turn the check off in Settings (Check for new versions). Private windows never run the check. The old built-in Gecko updater block in About and Settings is hidden, because its address is still a dead placeholder.

## Known limits
- **The installer is not code-signed.** Windows SmartScreen may warn the first time: choose "More info", then "Run anyway". Signing is being arranged but is not done.
- **Windows only.** There is no Android build in this release.
- **YouTube ad blocking is not verified.** Ad blocking has been confirmed only on the ad-network requests we tested. Ads built into the video itself, sponsor segments and the YouTube app are not covered. We do not claim ads are gone.
- **Strict tracking protection is locked.** It is on in normal and private windows and cannot be lowered in Settings. A few sites may break. You can still pause uBlock Origin per site.
- **uBlock Origin cannot be turned off.** It is installed by Aki's policy so it cannot fail silently; you can pause it per site.
- **Sync still uses Mozilla's account service.** Aki inherits it from Zen and Firefox. We have not moved it, so signing in to sync sends data to Mozilla's servers. [Not checked in a build; there is no override in our prefs.]
- **The new-version check is notify-only.** Updating means downloading the new installer yourself. The Gecko updater is off.
- **Everything not listed under "verified" below has not run in a real 2.0.1 build.**

## Upgrading
Your profile is kept (`%APPDATA%\aki`). Back up the profile folder before trying a pre-release. How the installer behaves when Aki is already installed and running has **not been verified**; close Aki first.

## Install
Download the installer from the release page on GitHub (`MithunSidhaarth/akibrowser`, Releases), and compare its checksum with `SHA256SUMS.txt` on the same page. Windows only.

## What to check after install
1. Open **Settings → About**: the version reads 2.0.1, and there is no red "Could not check for updates" message.
2. Open **Settings → General**: the "Check for new versions" switch is there and works.
3. Open a **private window**: the banner has the new wording, the sidebar space is called "Private", and the start page shows none of your saved quick tabs, scratch note or pinned sites.
4. In a normal window, add a quick tab, then open a private window: it must not appear there. Switch the start page to Columns, pin a site, repeat.
5. On the Quiet and Launchpad start pages: no "0 trackers blocked" line; after browsing, "tracker connection(s) blocked today" appears.
6. Look for "Donate" or "Support Aki" in Settings, the Library and the "Update Complete" card: there should be none.
7. Confirm uBlock Origin is installed and allowed in private windows, and that Settings does not say "managed by your organization".
8. Report problems at the Issues page of the repository, with your Windows version.

## Needs verification (internal, remove before publishing)
| Item | Status |
|---|---|
| Private start-page fixes (Quiet, Launchpad, Columns) | Code read; unit tests added (`tools/aki/tests/newtab-private-storage.test.mjs`, `newtab-sitename.test.mjs`). **Not run in a built browser.** |
| Daily GitHub check, badge, About row, Settings switch, kill switch `aki.update.check.enabled` | Written, pure logic has unit tests (`update-logic.test.mjs`). The fetch, badge and rows **need a build** (commit messages say so). |
| Check calls the GitHub releases list and accepts pre-releases (`aki.update.check.prereleases = true`) | Set in `prefs/zen/aki-update.yaml`; not run. |
| Donate removals (3 places) | Diffs read; **needs a build** to confirm no empty gaps. |
| Banner wording, "Private" space name | Strings read; not seen on screen. |
| Strict tracking protection locked, uBlock Origin bundled | Verified on the earlier build 7c8c928 (CI run 51802416479 per README). Not re-checked on 7d8e248. |
| Sidebar | Reverted; no change to verify. |
| Mozilla sync present | Inference from absence of a sync-server override; not checked in a build. |

## Before publishing (two files, plus one catch)
1. **README row:** the status line and the "Honest status" paragraph still say "Aki 2.0 is a **preview**" and the download notes (`README.md` lines ~29, 44, 69, 83). Update the version, the verified-on-build row (add the new build SHA once a build exists), and add the Donate/Update-check changes to the status table.
2. **Site `content.ts` `RELEASE`** (in `aki-website`, `src/content.ts`, lines 8-18): update `version`, `tag` (for example `v2.0.1-preview.1` or the tag the CEO picks), `date`, `file`, `sizeMB`, `bytes` and `sha256` from the new `SHA256SUMS.txt`. `INSTALLER_URL`, `RELEASE_PAGE` and `SUMS_URL` are built from `tag` and `file`.
3. **Catch: the version number.** `surfer.json` on the RC branch still has `displayVersion: "2.0.0"`. The update check compares the running version with the newest GitHub release, so a build that says 2.0.0 will badge "a new version is available" for 2.0.1 forever. Bump the version in `surfer.json` (and the Android `versionName` if Android ships) **before** cutting the build.
4. **Pre-release flag:** keep the GitHub release marked as pre-release; the update check relies on it (`aki.update.check.prereleases`).
5. Remove the top comment, the "Needs verification" section and this section from the public copy; the public copy should sit next to `docs/upgrade/release-notes-v2.0-public.md`.
