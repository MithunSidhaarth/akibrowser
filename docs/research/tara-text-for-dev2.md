# Paste-ready text: About (option B), privacy (README and app), and the rc1 PR description

For Dev 2 (README, app strings, installer) and Dev 1 (About screen). Claims are ledger-backed. **[CONFIRM]** = verify in code before pasting; **[IF A]** = replaces the text if the CEO chooses option A. Nothing here has been run.

## 1. About screen (licence option B: MIT + Slint Royalty-free 2.0)

Required by Slint's licence: an About screen reachable from the top-level menu that shows the Slint acknowledgement (`AboutSlint { }` or the line "Built with Slint, https://slint.dev"). Reached from the **TARA** menu. [Owner: Dev 1, `ui/`]

```
Tara 0.1.0  (early version)
Your apps, right on your desktop.

Tara's own code is open source under the MIT licence.
Built with Slint (https://slint.dev), used under the Slint Royalty-free licence.
[AboutSlint widget here]

Fonts: Geist, Geist Mono and Bricolage Grotesque, under the SIL Open Font Licence.
Full licences are in the "licenses" folder next to Tara, and in THIRD-PARTY-LICENSES.txt.

Source: https://github.com/MithunSidhaarth/tara
```
- Show the version from the build, not typed by hand.
- Keep the licence names exact; the "licenses" folder is where Dev 2's installer puts the texts.
- **[IF A]** replace lines 3 and 4 with "Tara is free software under the GNU General Public Licence, version 3. You can get its source code at the link below." and drop the Slint line (the widget is then optional).
- **[CONFIRM]** the font list matches what ships (Geist Mono is in the RC1 branch; Outfit was dropped).

README licence block (matches `installer/licence-B/README-line.md`, wording tightened; the badge sentence only after a download page exists):
```
## Licence
Tara's own code is under the MIT licence (see LICENSE).
Tara is built with the Slint toolkit, used under the Slint Royalty-free licence;
the app credits Slint in its About screen. Third-party licences are in
THIRD-PARTY-LICENSES.txt.
```

## 2. Privacy text

### README, "Privacy" section
```
## Privacy
- Tara has no networking code: no browser engine, no web results of its own, no account.
- It reads your Start-menu list and your wallpaper on your PC. The wallpaper is read
  once, at start-up, and a tiny blurred copy is kept for the glass look.
- It reads how often you've opened each app, from Windows' own records on your PC
  (UserAssist, in your user registry), and adds the launches it makes itself. The
  counts are kept in Tara's settings file, %APPDATA%\Tara\config.json. [CONFIRM key and what is stored]
- When you type a web address or a search and press Enter, Tara hands it to your
  browser, and your browser does the connecting. If you haven't chosen a browser,
  a search opens on duckduckgo.com in your default browser. [CONFIRM against handoff.rs]
- Tara doesn't log what you type.
- Settings live in %APPDATA%\Tara\config.json. Delete that folder to remove them.
```
[HOLD until the used and blocked-network run passes: "Tara makes no network calls." Do not write "nothing leaves your PC".]
[HOLD: any line about the Claude-usage or screen-time cards, until their code is read.]

### In the app (one screen or a "Privacy" row in the TARA menu, about 6 lines)
```
What Tara looks at
• Your list of apps and your wallpaper, on this PC.
• How often you open each app, from Windows' own records. Kept in Tara's settings on this PC.
What Tara does not do
• It has no way to go online, and no account.
• It doesn't keep what you type.
When you search the web
• Tara gives your words to your browser. Your browser does the rest.
```
- "Has no way to go online" is the plain form of "no networking code". Keep it only while the CI guard (the grep in `release.yml`) stays in place.

## 3. Pull request description: `dev2/tara-rc1` to `main` (plain, no AI attribution)

**Title:** Release candidate 1: installer, release workflow, licence kits, fonts

```
## What this is
The pieces needed to cut a first pre-release of Tara (0.1.0). Nothing here is
published; tagging a release stays a separate step that needs the owner's go.

## What's in it
- Release workflow (.github/workflows/release.yml): on a v* tag it builds Tara,
  runs a source check that fails the build if a networking crate or socket API
  appears, builds the installer, writes and verifies SHA256SUMS.txt, and creates
  a GitHub pre-release. It does not sign anything.
- Installer (installer/tara.iss, Inno Setup 6.3+): per-user, no admin, "start with
  Windows" off by default, removes only what it installed. Compiled and install/
  uninstall-tested with a stub exe, not yet with the release exe.
- Licence kits (installer/licence-A and licence-B): ready-to-apply text for either
  choice. The owner has not chosen yet; the default in this PR is MIT.
- Fonts: Geist and Geist Mono (with their OFL texts), Bricolage Grotesque condensed;
  Outfit removed.
- THIRD-PARTY-LICENSES.txt, and the m:ss timer drawn as one Text (fix A-2).
- README and Cargo.toml updates (version 0.1.0, MIT).

## What this does not claim
- Not run on a release exe by a second person; the Windows 11 QA pass, the
  Indic-script check beyond Kannada, and the hand-used and firewall-blocked
  network runs are still to do.
- Not signed. Windows SmartScreen may warn.
- The README still has wording that the claims review flagged (tagline, "small",
  "no network access"); those fixes are on the features branch.

## How to check
- cargo test --release; cargo build --release
- Read release.yml; confirm it only runs for v* tags and creates a pre-release
- iscc /DAppVersion=0.1.0 installer\tara.iss (needs the release exe and the files it lists)

## Before any release tag
Owner's licence choice (A or B), About screen with the Slint credit if B,
Reviewer's pass on the exact commit, the network runs, and the owner's go.
```
- **Merge note:** `origin/main...dev2/tara-rc1` reports multiple merge bases (it already contains PR #1 and #2); rebase or merge `main` first so the PR diff is only RC1. Do not squash away the guard commits.
- **Attribution:** commits and the PR body carry no AI or co-author lines (owner's rule).
