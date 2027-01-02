# Aki 2.0.2 (preview)

A small fix release. Based on Zen Browser and built on Gecko. Windows only.

## Updates are still by hand
Aki 2.0.2 does not update itself. To get it, download the setup from this page and run it over your current Aki. Your bookmarks, tabs and settings stay. Close Aki first.

Once a day Aki still asks GitHub whether a newer version exists and shows a small badge if there is one. You can turn that off in Settings. Automatic updates will come in a later version.

## Fixed
- **The "Aki couldn't update automatically" popup is gone.** Aki was looking for updates at an address that doesn't exist yet, and after ten failed tries it told you to update by hand. It no longer looks there.
- **Sidebar spaces.** The highlight now sits centred on the space's icon, and the icons no longer disappear when space is tight. The folded sidebar shows every space.
- **Launchpad start page.** The page no longer jumps while it loads.
- **File details.** Aki's own program files now name Aki and its version in Windows, instead of "Mozilla Foundation, 161.0.1".

## Changed
- The opening animation uses Aki's new logo.

## Known limits
- **The setup is not code-signed.** Windows may warn the first time: choose "More info", then "Run anyway". Check the download against `SHA256SUMS.txt`.
- Ad blocking on YouTube is not verified.

Aki is an independent browser. It is not affiliated with Mozilla or the Zen team. Licensed under the MPL 2.0.
