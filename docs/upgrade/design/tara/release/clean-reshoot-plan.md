# Clean-profile re-shoot plan for the Releases page images

Why: the RC2/RC3 shots show one person's installed apps (names, icons) and a personal Start menu. Public images need a machine with no personal data.

## Setup
- Use Windows Sandbox or a fresh VM (a disposable Windows with no account, files or browser history). Not a normal user profile.
- Set the display to 1440x900 (or 1600x1000 for the site strip) at 100% scale, so the shots match the site crops.
- Install only apps that carry no personal data and are fine to show: the stock Windows apps plus a few open-source ones (for example 7-Zip, Notepad++, VLC, GIMP, Audacity, OBS Studio, Blender). No logins, no chat or mail apps, no employer or club software.
- Install Tara from the published v0.1.0 TaraSetup.exe, after checking its SHA-256 against SHA256SUMS.txt. This also proves the public download works.
- Leave Widgets as they ship (Off), then turn on the same ones for the widgets shot (Most used, Now playing with a neutral public-domain track, Day arc, Focus, Countdown with a made-up event name). Use made-up text only.

## Shots (each 2560x1600 source, then WebP for the site)
1. Library, Dawn sky (the site strip: dawn, day, evening, night). Change the VM clock for each time of day; keep the same crop.
2. Search with "ph" typed (or a letters-of-each-word search, for example "vlc" in a 7-Zip-and-VLC set).
3. Widgets on (names and data made up).
4. TARA panel, top of the list (the polish items from backlog v0.1.1 stay visible; do not hide them).
5. About card (after the v0.1.1 polish, if it is out; otherwise RC3 as is, with the text scrolled to the top).
6. Start with Windows Off, inside the panel shot above.

## Before any image goes up
- Read every pixel of each shot: no username, computer name, folder path, email, notification or taskbar item.
- Alt text and captions from release/releases-captions.md: "Screenshot of the early version", "example information" for widgets.
- No third-party trademarks as the subject of a shot; app icons appear only as ordinary apps in the list.
- Replace the local-only RC3 shots (they show the owner's app icons) and the current lib-*.webp on the site strip if they show the same apps. Until then the site strip keeps the RC2 set, which is already on the local build only.

## Who does what
- Dev 3 (or whoever has the build): the Sandbox run and raw PNGs, local only.
- Designer: crops, WebP, alt text, a check for personal data.
- Reviewer: one pass on the final images.
