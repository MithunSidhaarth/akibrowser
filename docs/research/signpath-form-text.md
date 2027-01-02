# SignPath Foundation: paste-ready application text for Aki

For the CEO to submit **personally** at https://signpath.org/apply. Nobody here has seen the form's real fields, so match each answer to the closest one. Anything marked `[CEO: ...]` only the CEO can answer. Facts below were checked on 2 January 2027 against the source, the published 2.0.1 release or an installed 2.0.0; where something was only read in code, it says so.

Companion: `docs/research/signpath-application.md`. Conditions: https://signpath.org/terms (marked draft).

## Before you press submit
- [ ] Two-step login is on for everyone with write access to the repo. `[CEO: confirm]`
- [ ] The branch with the README, setup and file-details changes is on `main`.
- [ ] Aki 2.0.2 is published, or the answer about automatic updates is changed to match 2.0.1.
- [ ] The website agrees with this form: who has write access, whether the application has been sent, and a privacy page that mentions Widevine, OpenH264 and safe browsing.
- [ ] You have decided whether to send SignPath the short question first (fork, short track record).

## Answers

**Project name:** Aki Browser

**Repository:** https://github.com/MithunSidhaarth/akibrowser

**Website:** https://akibrowser.tech

**Download page:** https://akibrowser.tech/download

**Privacy policy:** https://akibrowser.tech/privacy

**Code signing policy:** https://github.com/MithunSidhaarth/akibrowser#code-signing-policy (also a section on the download page)

**Licence:** Mozilla Public License 2.0. No dual licensing. LICENSE and the MPL file headers are kept.

**Description**
> Aki is an open-source web browser for Windows. It is a fork of Zen Browser, which is a fork of Mozilla Firefox (Gecko engine). It has strict tracking protection on by default, includes uBlock Origin, rests idle tabs when memory is low, and has an optional AI helper that is off by default.

**Is it a fork? Whose code is in it?**
> Yes. Most of the program is Mozilla's Gecko and Zen's code (both MPL 2.0), which we compile from source. Our repository was started from Zen's code but is not marked as a fork on GitHub. Our own work is the patches, settings, branding, `src/aki`, the setup program in `tools/aki-setup` and the build workflows. The README credits Zen Browser and Mozilla Firefox, and we don't use Mozilla's name or logo as ours. Your terms ask for signing your own binaries only, so please tell us whether a fork built from source qualifies.

**Parts we did not compile from our own source**
> - Microsoft runtime files, included as Microsoft ships them: the Visual C++ runtime and Windows App SDK files. Most carry Microsoft's signature. These are not open source.
> - `onnxruntime.dll` and `dxcompiler.dll`: Microsoft open-source projects. They carry no signature.
> - uBlock Origin (GPLv3): included unmodified, as the add-on file signed by Mozilla. The build downloads a fixed version and checks its SHA-256. It updates itself from Mozilla's add-on site.

**Widevine (closed source, Google)**
> Not in the installer: it is not among the files of an installed Aki. As in Firefox, DRM support is on by default, and the browser downloads Widevine from Google into the user's profile after install, without asking first. Turning DRM off in Settings stops that. OpenH264 comes from Cisco the same way. (How they are downloaded was read in the source, not watched on the network.)

**Released in the form to be signed?**
> Yes, as a preview: https://github.com/MithunSidhaarth/akibrowser/releases/tag/v2.0.1 (published 29 December 2026). One file, `Aki-Setup-2.0.1-win64.exe`, which contains the full installer. It is not signed, and the README says so.

**How is it built?**
> By GitHub Actions in the public repository (`.github/workflows/windows-installer.yml`). The signing steps are written but have never run with real SignPath settings.

**What would be signed**
> The setup program and the full installer inside it. We also plan to sign the update programs inside the browser; that step is not written yet.

**Installation and system changes**
> Installs for all users into `C:\Program Files\AkiBrowser` and asks for administrator permission. It also installs the Mozilla Maintenance Service, the same update helper Firefox uses and shared with Firefox if that is installed. Automatic updates are off. The published 2.0.1 still tries an update address that does not exist; 2.0.2 stops that. Firefox's scheduled default-browser check is left out of the build.

**Uninstalling**
> Through Windows Settings > Apps > Installed apps > AkiBrowser. It leaves the user's profile. The maintenance service is removed when no other browser uses it (read in the uninstaller's source; uninstalling was not tried). Steps are in the README.

**What it sends**
> Like any browser it contacts the sites the user visits, plus Google's safe-browsing servers, Mozilla's servers (add-on updates and the settings lists Firefox uses) and filter-list servers. Once a day it asks GitHub whether a newer version exists; GitHub sees the IP address and browser version. That check has a switch in Settings, and the next setup has one before installing. Mozilla telemetry is switched off and locked in Aki's default settings. Aki has no telemetry of its own.

**Team**
> - Author and approver: Mithun Sidhaarth (`MithunSidhaarth`)
> - Others with write access and their role: `[CEO: name them, or remove access first]`
> - Everyone uses two-step login on GitHub and SignPath: `[CEO: confirm]`

**Reputation**
> Aki is new. The repository dates from 3 December 2026 and has 1 star; the 2.0.1 setup had been downloaded 17 times by 2 January 2027. `[CEO: anything about you or the college you want to add]`

**Why free signing?** `[CEO: your own words]`

## Do not
- Use SignPath's sentence "This program will not transfer any information to other networked systems..." It is not true for a browser.
- Say "signed", or show the SignPath credit, before approval.
- Paste the SignPath token into the form, an issue or a chat.
