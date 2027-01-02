# Code signing (Windows)

Why: an unsigned installer from a new publisher is what Windows SmartScreen,
Microsoft Defender and browser download checks warn about. Aki is not signed
yet: the Windows installer and setup ship unsigned, so users see that warning
on first run.

The signing step below is wired for **SignPath Foundation**, which gives free
code signing to open-source projects. It only takes projects that already show
public adoption, and Aki is too new for that today. When a signing identity
exists, the certificate is issued to the SignPath Foundation and the private
key never leaves SignPath's HSM.

Signing does not remove every warning on day one: SmartScreen still builds
reputation per file and publisher. Signing every release with the same
certificate is what lets that reputation build and carry over to new versions.

## What the build does

- `.github/actions/sign-windows/action.yml` uploads one `.exe`
  (`actions/upload-artifact@v7`, `archive: false`), submits it with
  `signpath/github-action-submit-signing-request@v3`, waits for approval,
  puts the signed file back in place, and checks the signature is there
  (`tools/aki-setup/check-signed.py`).
- `windows-installer.yml` signs the full installer (`*.win64.installer.exe`)
  **before** it is wrapped, then signs `AkiBrowser-Setup.exe` after wrapping.
- `windows-setup.yml` does the same when it re-wraps an earlier installer
  (it skips the inner signing if that installer is already signed), and its
  Windows test job prints the signature Windows sees.
- Signing appends the certificate after the setup's payload trailer.
  `tools/aki-setup/src/logic.rs` (`data_end`) reads the PE security directory
  and finds the trailer just before the certificate; covered by
  `cargo test` (`payload_found_in_signed_exe`) and checked against a really
  signed exe (`real_signed_exe`, ignored by default).
- Without the settings below, builds still run and ship unsigned, with a
  warning annotation on the run.

## Set up (one time, by the project owner)

1. Apply at https://signpath.org/apply with the `MithunSidhaarth/akibrowser`
   repository. Turn on two-factor authentication on GitHub and SignPath for
   everyone on the team (required).
2. When approved, in SignPath:
   - add the predefined **GitHub.com** trusted build system and link it to
     the project;
   - create (or use) a project, e.g. slug `aki`, with an artifact
     configuration whose root is `<pe-file>` (a single `.exe`);
   - use the `release-signing` signing policy, with Mithun Sidhaarth as
     approver;
   - create an API token for a CI user that may submit to that policy.
3. In GitHub, Settings → Secrets and variables → Actions:
   - secret `SIGNPATH_API_TOKEN`;
   - variable `SIGNPATH_ORGANIZATION_ID`;
   - optional variables `SIGNPATH_PROJECT_SLUG` (default `aki`),
     `SIGNPATH_SIGNING_POLICY_SLUG` (default `release-signing`),
     `SIGNPATH_ARTIFACT_CONFIGURATION_SLUG` (default: the project's default).
4. Run **Windows installer (manual build)**. Each signing request waits (up
   to two hours) until it is approved in SignPath.

## SignPath Foundation conditions to keep

- Everything shipped stays under an OSI licence (MPL 2.0); no proprietary
  code from the Aki team inside the signed files, and no commercial
  dual-licensing of the browser.
- Releases are built by CI from this repository only, and every signing
  request is approved by a person.
- Product name and version are set, and match, in the signed files. SignPath
  checks this. Setup reads its version from `surfer.json`
  (`tools/aki-setup/build.rs`). Up to 2.0.1 most of Aki's own programs said
  "Mozilla Foundation, 161.0.1"; `src/config/create_rc-py.patch` makes them say
  Aki and Aki's version. **Unbuilt**: check the next build's files. Not changed:
  files from Microsoft, ANGLE's `libEGL`/`libGLESv2`, and the company name on
  `maintenanceservice_installer.exe` (Mozilla's own service installer).
- A "Code signing policy" section (team roles, privacy statement) is on the
  website's download page, linked from the home page, and in the README. The
  SignPath credit line goes in only after SignPath approves Aki.
- The setup window says what the daily update check sends and to whom, links
  the privacy page and has a switch to turn the check off.
- Uninstall steps are in the README.

## Clearing a file Defender already flagged

Signing helps new releases. For a file already out there, submit it at
https://www.microsoft.com/en-us/wdsi/filesubmission as *Home customer* →
*Incorrect detection*.
