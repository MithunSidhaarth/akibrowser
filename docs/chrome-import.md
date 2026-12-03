# Importing from Chrome, Edge and Brave

AkiBrowser inherits Gecko's built-in migration, so it can import from the
Chromium family directly — no add-on needed. Zen already extends the base
migrator (`src/zen/migration/ZenProfileMigrators.sys.mjs`) with an "All
profiles" option and Arc/Dia support; AkiBrowser keeps that.

## What imports

| Browser | Bookmarks | History | Saved passwords | Cookies | Autofill |
| --- | --- | --- | --- | --- | --- |
| Chrome / Chromium | yes | yes | yes* | yes | yes |
| Microsoft Edge | yes | yes | yes* | yes | yes |
| Brave | yes | yes | yes* | yes | yes |

Start it from the AkiBrowser migration wizard (first run, or
`about:preferences` → Import). Pick the browser and the profile; with several
Chrome profiles the "All profiles" option imports them together.

\* **Passwords** are stored by Chromium browsers under OS encryption, so import
works only on the same machine and user account:

- **Windows:** passwords are sealed with DPAPI. Newer Chrome/Edge also add
  *App-Bound Encryption*; where that is on, some passwords may not import and
  are skipped rather than failing the whole import.
- **Linux:** passwords are protected by the system keyring (GNOME Keyring /
  libsecret or KWallet) or, as a fallback, a fixed key. Import needs the
  keyring unlocked.
- Bookmarks and history have no such limit.

Brave and Edge are Chromium-based, so they import through the same path as
Chrome; the browser must be **closed** during import (the profile databases are
locked while it runs).

## Tooling in this repo

`tools/chrome-compat/parse-chrome-bookmarks.mjs` parses a Chromium `Bookmarks`
file into a flat list. It is a dependency-free export/fallback helper and a test
fixture (see `tools/chrome-compat/tests/`), not the runtime path — the runtime
import is Gecko's own migrator. History and saved passwords live in SQLite
databases (`History`, `Login Data`) that the Gecko migrator reads directly.

## Status / what is untested here

The Gecko migrator itself could not be exercised in this environment (it needs
a built browser and real source profiles). What is tested: the Bookmarks
parser against sample Chrome data. To verify end to end, build AkiBrowser and
run the import wizard against real Chrome/Edge/Brave profiles on Windows and
Linux.
