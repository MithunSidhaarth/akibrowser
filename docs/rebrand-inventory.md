# Zen → Aki rebrand inventory

Snapshot of every place the tree says "zen" (any case, plus `zen-browser`,
`zenbrowser`, `zen_browser`), taken before the rebrand started. 2,980 of the
~3,250 tracked files match. Most of those are internal identifiers, not text a
user ever sees.

Legend: **Change** = renamed in the rebrand, **High risk** = needs a decision
first, **Keep** = left as is on purpose.

## 1. User-visible strings — Change

| Where | What | Count |
| --- | --- | --- |
| `locales/*/browser/browser/*.ftl` (en-US + 40 locales) | The word "Zen" inside message values: "Zen Mods", "Little Zen", "Add Space to Zen", "Donate to Zen", "Hide from Zen" … Message IDs (`zen-…`) are not visible and stay. | ~760 lines |
| `src/browser/locales/en-US/installer/custom-properties.patch` | Windows uninstaller: "Tell Zen´s Team why you uninstalled" | 1 |
| `src/browser/components/preferences/zen-settings.js` | File-picker title "Export Zen Mods" | 1 |
| `build/AppDir/zen.desktop` | `Name=Zen Browser`, comment | 2 |
| `src/toolkit/moz-configure.patch` | `MOZ_APP_VENDOR` default "Zen Team" (shown in About, also part of the profile path on macOS, see §3) | 1 |
| Branding (`surfer.json` brands) | Already AkiBrowser / Aki / Aki Twilight. Window title and About name come from here. | done |

## 2. Links to Zen's services — Change (to placeholders or our repo)

| URL | Where |
| --- | --- |
| `https://share.zen-browser.app` | `prefs/zen/share.yaml` — tab-sharing server |
| `https://zen-browser.app/*` | `prefs/zen/mods.yaml` — site allowed to install mods |
| `https://zen-browser.app/mods/`, `/about/`, `/privacy-policy/` | about dialog, settings |
| `https://www.zen-browser.app/donate` (×5) | library "Donate" button, about page |
| `https://links.zen-browser.app/uninstall-feedback` | NSIS uninstaller survey |
| `https://docs.zen-browser.app/...` | window-sync help link, README |
| `https://zen-browser.app/funding.json` | `.well-known/funding-manifest-urls` |
| `github.com/zen-browser/desktop` (×40) | issue links in code comments, `package.json`, mozconfig `MOZ_SOURCE_REPO`, issue template |

## 3. Build identity — High risk (one commit, needs your OK)

| Setting | Current | Effect of changing |
| --- | --- | --- |
| `surfer.json` `binaryName` | `zen` | Executable name (`zen`, `zen.exe`), `engine/obj-*/dist/zen`, package names `zen.linux-x86_64.tar.xz`, `zen.installer.exe`. CI scripts reference these names in ~40 places. |
| `surfer.json` `appId` | `zen` | Surfer's internal ID; fed into branding generation. |
| `configs/common/mozconfig` `--with-app-basename` / `MOZ_APP_BASENAME` | `Zen` | App name in `application.ini`, Windows registry keys, macOS bundle name. |
| `src/toolkit/moz-configure.patch` `MOZ_APP_PROFILE` | `zen` | **Profile folder.** Linux `~/.zen`, Windows `%APPDATA%\zen`. Changing it means a fresh, empty profile. |
| `src/toolkit/moz-configure.patch` `--with-user-appdir` | `zen` | Same as above on Linux. |
| `src/toolkit/moz-configure.patch` `MOZ_APP_VENDOR` | `Zen Team` | Profile path on macOS, Windows registry vendor key. |
| `--with-distribution-id` | `app.zen-browser` | Distribution ID in update pings and policies. |
| `build/flatpak/app.zen_browser.zen.yml.template` | `app.zen_browser.zen`, `--persist=.zen` | Flatpak ID and persisted profile folder. |
| `StartupWMClass=zen`, `Icon=zen`, `Exec=zen` | desktop file | Must match the binary name or the dock icon breaks. |

**Recommendation:** change all of these together to `aki` / `Aki` / `AkiBrowser` /
`app.akibrowser` now, while nobody has a profile to lose. Since there are no
AkiBrowser users yet, there is no profile migration to write.

## 4. Internal identifiers — Keep

Renaming these is thousands of edits with no user-visible effect, would break
every merge from upstream Zen, and would reset users' settings.

| Kind | Examples | Count |
| --- | --- | --- |
| Preference names | `zen.workspaces.enabled`, `zen.view.compact` | 213 unique |
| Fluent message IDs | `zen-library-…`, `zen-share-…` | 678 unique |
| JS/C++ identifiers | `gZenWorkspaces`, `ZenSpaceManager`, `nsZenModsBackend` | 193 unique |
| CSS classes and variables | `.zen-…`, `--zen-primary-color` | ~1,100 unique |
| File and folder names | `src/zen/**`, `prefs/zen/*.yaml`, `zen-*.ftl`, `zen-icons/` | 2,729 paths in 139 folders |
| Window types / events | `Zen:Settings`, `Zen:BoostEditor`, `Zen:UrlbarSearchModeChanged` | ~10 |
| Env vars in mozconfigs/CI | `ZEN_RELEASE`, `ZEN_GA_DISABLE_PGO`, `~/.zen-keys/` | ~30 |
| Bundled font name | `Zen-Junicode` | 3 |
| Test fixtures | "Zen Settings Test", "Zen User" | ~60 |

`src/zen/` is the only folder the user asked about by name ("internal directory
names"). It is referenced by `moz.build`, `jar.inc.mn` and dozens of
`chrome://browser/content/zen-…` URLs. Recommendation: keep it.

## 5. CI — Change names, disable what targets Zen's infrastructure

| File | Issue |
| --- | --- |
| `build.yml` | Named "Zen Release builds"; pushes to `zen-browser/updates-server`, `windows-binaries`, `release-utils`, `flatpak`, `flathub/app.zen_browser.zen`; "Zen Browser Robot" commits; Blacksmith runners. |
| `twilight-release-schedule.yml` | Cron every 2 days → `build.yml`. |
| `check-candidate-release.yml` | Weekly cron. |
| `issue-metrics.yml` | Monthly cron that reads `repo:zen-browser/desktop`. |
| `sync-upstream.yml`, `sync-external-patches.yml`, `design-tokens.yml` | Assume Zen's secrets. |
| `pr-title.yml` | Closes PRs whose title isn't `gh-<number>: …`. |
| `src/generate_release_notes.sh` | Pulls Zen's release notes. |
| `.github/ISSUE_TEMPLATE/*` | Zen logos, "About Zen", Zen discussions link. |
| `CODEOWNERS` | Zen maintainer. |

## 6. Docs — Change or remove

| Path | Note |
| --- | --- |
| `docs/issue-metrics/*.md` (16 files) | Zen's own issue statistics, ~7,000 links. Not ours; remove. |
| `docs/assets/zen-*.svg` | Zen logos. |
| `CONTRIBUTING.md`, `SECURITY.md`, `CODE_OF_CONDUCT.md`, `prefs/README.md` | Zen names and links. |
| `docs/coding-style/**` | Mozilla's coding style docs. Keep. |

## 7. Icons and logos — Replace with placeholders

`configs/branding/{release,twilight}/` — 32 files each (PNG, ICO, ICNS, BMP,
SVG), plus `docs/assets/zen-*.svg`. Full list with sizes is in
`docs/branding-placeholders.md` once placeholders are in.
`src/zen/images/**` and `zen-icons/**` (422 UI icons) are UI glyphs, not the
logo; keep.

## 8. Must stay

- `LICENSE` (MPL 2.0) and every MPL header.
- A visible "Based on Zen Browser" credit (README and the About dialog).
- Mozilla/Firefox trademarks are not used as the product name or logo.
  Note: Firefox-derived file *names* such as `firefox.ico`, `firefox.icns`,
  `firefox-wordmark.svg` are required by the Gecko build system and are not
  shown to users; their *contents* get replaced.
