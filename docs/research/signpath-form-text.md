# SignPath Foundation: paste-ready application text for Aki

For the CEO to submit **personally** at https://signpath.org/apply. I cannot see the form's real fields (the page did not render for my fetch), so this is answers per likely question; map each to the real field. Anything in `<...>` is yours to fill. Do not submit claims you cannot back with a link.

Companion: `docs/research/signpath-application.md` (eligibility, steps, timeline). Source of the conditions: https://signpath.org/terms (draft page).

## Before you press submit
- GitHub 2FA and SignPath 2FA on (required by the terms).
- Repo public; README has a download link and a "Code signing policy" section (text in the companion doc, **without** the SignPath attribution until approved).
- At least one published Release of the installer you want signed ("already released in the form that should be signed"). Today CI builds exist; check a public Release does too.

## Answers

**Project name:** Aki Browser

**Repository URL:** https://github.com/MithunSidhaarth/akibrowser

**Website / download page:** `<site URL>` / `<download page URL>`

**Licence:** Mozilla Public License 2.0 (OSI-approved). No commercial dual-licensing. LICENSE and all MPL file headers are kept.

**Short description (one paragraph):**
> Aki is an open-source desktop web browser for Windows, a fork of Zen Browser, which is itself a fork of Mozilla Firefox (Gecko engine). It focuses on privacy by default (strict tracking protection, bundled uBlock Origin), low resource use (tabs rest when memory is low) and an optional, off-by-default AI assistant. It is built from source by GitHub Actions using the Surfer tool.

**Is it a fork? Whose code is in the binary? (say this plainly)**
> Yes. Aki is a fork of Zen Browser (MPL 2.0) which is a fork of Firefox (MPL 2.0). Most of the binary is Mozilla's Gecko and Zen's code, compiled by us. Our own work is in the repository: patches, preferences, branding and the `src/aki` and `src/zen` overlays, the installer (`tools/aki-setup`) and CI. We do not use Mozilla's or Firefox's name or logo as our product identity; the About page and README credit "Based on Zen Browser". We maintain our patch set and build scripts ourselves and rebuild from the upstream source tree. We understand the terms ask for "own binaries only"; we are asking SignPath to review whether a maintained fork built from source qualifies.

**Third-party components shipped:** Gecko/Firefox and Zen (MPL 2.0); uBlock Origin (GPLv3), installed from the add-on store via browser policy; Rust crates and other open-source libraries listed in `<NOTICE/third-party file>`. No proprietary components. `<confirm: no bundled codecs or closed-source blobs in the installer; Widevine is not bundled>`

**Maintained?** Yes, active commits: `<link to commit graph>`.

**Released in the form to be signed?** The Windows installer `AkiBrowser-Setup.exe` (wrapper) and the full installer inside it, built by `.github/workflows/windows-installer.yml`. `<link to latest public release>`.
**Honest status today:** the installer is **not code-signed yet**. Windows SmartScreen currently warns users on first run; our README tells users to choose More info, then Run anyway. We have not claimed any signature.

**How is it built?** GitHub Actions from the public repository only. CI uploads the installer, submits it with `signpath/github-action-submit-signing-request@v3`, waits for approval, and checks the signature afterwards. Builds without SignPath settings ship unsigned with a warning. See `docs/code-signing.md` in the repo.

**Team and roles:**
- Authors and reviewers: `<GitHub handles>`
- Approver (every release is approved manually): Mithun Sidhaarth A M, `<GitHub handle>`
- All members use MFA on GitHub and SignPath.

**Uninstallation / system changes:** the installer registers a standard Windows uninstaller `<verify before submitting>`. It installs per-user `<verify>`; it sets default-browser only when the user chooses. No services are installed except `<verify: maintenance service if present>`.

**Privacy:** `<privacy page URL>`. Aki ships with strict tracking protection and no telemetry of ours `<verify against current build; Gecko telemetry defaults should be stated honestly>`. The browser connects to the network as any browser does and to update filter lists for uBlock Origin; the auto-update URL is deliberately dead until we have update infrastructure. Do NOT use SignPath's "will not transfer any information" sentence.

**Reputation / who are you:** `<your portfolio and GitHub links; BMSCE tech head; Aki repo stars/issues/downloads if any>`. Be factual: it is a young project. Do not inflate user counts.

**Why we need free signing:** we are a student-led open-source project with no budget for a certificate; unsigned installers are blocked or warned by SmartScreen and Defender.

**Code signing policy URL:** `<site>/code-signing-policy` (page must exist and be linked from home and download pages).

## Things to say if SignPath asks
- "Is the browser a hacking tool?" No: no feature identifies or exploits vulnerabilities or circumvents security measures. Ad/tracker blocking is by uBlock Origin and Gecko's own protection.
- "Can you drop upstream parts?" We cannot: Gecko is the engine. We can document exactly which source files are ours.
- "Dual licensing?" None.

## Do not
- Write "signed" or show the SignPath line anywhere before approval.
- Paste the SignPath API token into the form, an issue or chat.
- Apply for Cue in the same submission; apply separately after Cue has a CI release workflow.
