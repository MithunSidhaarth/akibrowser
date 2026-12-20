# Build verification — CI run 47339049412

What the latest **successful** Windows build confirms, and what still needs a
human to test in the running browser. Build: run `47339049412`, `main`,
2026-12-04, release Windows x86_64 installer. Every step concluded `success`.

> Note: the built installer binary itself could not be inspected here — the
> GitHub artifact storage host (`*.blob.core.windows.net`) is blocked by this
> environment's egress proxy. All findings below are from the **build logs and
> per-step conclusions**, which are authoritative for "did it compile/package,"
> but not a substitute for clicking through a running build.

---

## A. Confirmed by this build (compiled + packaged cleanly)

The pipeline ran end to end — `Import → Build → Package → Upload installer` all
`success`. That chain is itself strong verification:

- **Import success** → every `src/**` overlay was copied into the engine
  (start page `src/aki/newtab/**`, `src/aki/design/**`, `src/aki/sidebar/**`,
  `src/aki/sleep-saver/**`, `src/aki/window-controls/**`, and
  `src/zen/chrome-compat/**` incl. actors).
- **Build success** → all `moz.build` files are valid and everything they
  reference exists and compiled: `src/zen/chrome-compat/moz.build`
  (`AkiChromeConvert` after RC1; `AkiChromeUA`, `AkiWebStoreInstall` and the
  `AkiWebStore` actors were removed 2026-12-20), `src/zen/moz.build` DIRS. A missing file here
  fails configure/compile — it did not. The main binary built as **`aki.exe`**
  (`browser/app/aki.exe` in the log), confirming the binary rename.
- **Package success** → every `jar.inc.mn` manifest resolved and all referenced
  chrome files were bundled into `omni.ja`: the start-page themes (4 after the RC1 cut) + shell +
  thumbs (`chrome://browser/content/aki-newtab/…`), the Settings picker
  (`src/zen/settings/**`), window controls + design CSS/JS linked from
  `zen-assets.inc.xhtml`, and `chrome-ua-overrides.json`. A jar entry pointing
  at a missing source fails packaging — it did not.
- **Installer icon swap → success.** The "Put the Aki icon on the installer
  wrapper" step ran under `set -euxo pipefail`; the `ls -l` *after*
  `wine rcedit --set-icon …/7zSD.Win32.sfx …/firefox.ico` executed, which proves
  rcedit exited 0 (the swap succeeded). That same stub was then UPX-packed and
  used as the installer wrapper (`START_InstallerUpx …/7zSD.Win32.sfx`). So the
  earlier "installer shows a generic icon" problem is addressed at the exact
  resource it was wrong on. **Pixel-level confirmation still needs the artifact
  (blocked here)** — someone should open the downloaded `.exe` and eyeball the
  icon once.
- **Size/packaging guards held.** en-US only (the "Copy en-US strings" step ran;
  no multilocale), portable zip skipped, installer uploaded at **108 MB**.
- **28 JS unit tests pass** locally (chrome-compat + aki), independent of the
  build.

## B. Still needs manual runtime testing (a build existing ≠ it works)

Open a build and check each:

**Start page & themes**
- [ ] New tab AND home show the start page; default theme is `future-spatial`.
- [ ] Settings → Appearance → Start page switches theme live; thumbnails +
      `?theme=` preview render in the picker.
- [ ] Live data populates (real spaces, clock, trackers blocked, MB rested);
      sample data is labelled where live data is absent.
- [ ] All motion stops under `prefers-reduced-motion`.

**Design features 1–5**
- [ ] Dawn time-of-day accent + chrome tint shifts by phase (and space themes
      still win where they apply).
- [ ] Floating content canvas, tinted space pills, one spring-motion curve.
- [ ] Sleep Saver: resting states + "N tabs resting · ~X freed · Undo" note;
      tracker/memory numbers come from the real sources, not placeholders.

**Mac window controls**
- [ ] Traffic-light controls render per spec (12px dots, colours, hover glyphs,
      unfocused grey, RTL mirror) and the glyph weight looks right.

**Chrome Web Store install — REMOVED in RC1 (2026-12-20); skip this block**
- [ ] On `chromewebstore.google.com` the Chrome UA drops the "Switch to Chrome"
      banner and the **"Add to Aki"** button appears (actor may need a selector
      update if the store's markup changed; falls back to a floating button).
- [ ] Click → CRX download → convert → **repack (`nsIZipReader`/`nsIZipWriter`)**
      → AddonManager prompt → extension in `about:addons`.
- [ ] Chrome-only APIs still fail as documented (gcm, debugger,
      identity.getAuthToken, declarativeContent, enterprise/Chrome-OS); the
      side_panel/offscreen shim works where applicable.

**Per-site Chrome UA toggle — REMOVED in RC1; skip**
- [ ] `aki.chrome-compat.ua-fallback` actually changes the UA on listed sites.
      Caveat: current Gecko may no longer honour
      `general.useragent.override.<domain>`; if the UA doesn't change, switch to
      a `webRequest`/`nsIHttpChannel` rewrite (noted in CLAUDE.md §6).

**Branding**
- [ ] Dawn icon on app window + taskbar; **installer .exe icon** (per A, verify
      the pixels once the artifact is downloaded); "Based on Zen Browser" credit
      visible; no Zen/Firefox trademark names in UI.

## C. Not verifiable until infra exists
- Auto-update (deliberately dead `.invalid` host; needs Aki update server + MAR
  signing).
- Signed installer (no Aki code-signing cert yet).
- Aki's own release pipeline (Zen publish jobs are repo-gated off — see
  `docs/build-ci-audit.md` §2).
