# SignPath Foundation application checklist (Aki and Cue)

Docs only. Tags: **[D]** read on signpath.org/terms (the page is marked *Draft*), **[I]** my inference, **[?]** not stated or not read. The `/apply` form did not render for my fetch, so **its exact fields are unknown [?]**: have the CEO open it and compare with section 2.

Source: https://signpath.org/terms (Code of conduct, "Conditions for free OSS SignPath.io subscriptions"). Related: `docs/code-signing.md` (the CI wiring, already done for Aki).

## 1. Eligibility, project by project

| Condition [D] | Aki (`MithunSidhaarth/akibrowser`) | Cue (`MithunSidhaarth/cue-notch`) |
|---|---|---|
| OSI licence, no commercial dual-licensing | MPL 2.0: OK | MIT: OK |
| No proprietary component | Bundled uBlock Origin (GPLv3) is open source: OK [I] | Check `NOTICE`; the 29 sound files are not in the repo (see `docs/research/cue-sounds.md` in the Cue repo). Do not ship unlicensed sounds in a signed build |
| Actively maintained | Yes | Yes |
| **Already released in the form to be signed** | Installer exists but no release is published from CI yet [I] | README says installer is "not code-signed"; confirm a public GitHub Release exists |
| Functionality described on download page | Needs the site's download page live | Needs a download page or README section |
| Sign **own binaries only**: team maintains all source and build scripts; upstream libraries may be unsigned [D] | **Risk.** Aki is a fork of Zen and Firefox; the signed installer contains Gecko built from Mozilla source. Reviewer's call [I]. Say plainly in the application: "fork, we build it from source in CI, our patches are in the repo" | Fine: Tauri app we wrote |
| No hacking tools, respect privacy, announce system changes, **provide uninstallation** | Installer must register an uninstaller [?] check | Same [?] check |
| Reputation of project "verifiable" [D], no number given | Public repo history, site, issues | Same, thinner |
| Builds from source verifiably, by CI; every release manually approved [D] | Wired (`.github/actions/sign-windows`) | **Not wired**: Cue needs a GitHub Actions release workflow first |
| 2FA for all team members on GitHub and SignPath [D] | CEO + any maintainer | Same |

Apply **separately per project**. Do Aki first: its CI is ready. Cue's blocker is the missing CI release workflow, which a Dev must write before the signing step can exist.

## 2. What only the CEO can do
1. Turn on 2FA on GitHub and on the new SignPath account.
2. Open https://signpath.org/apply, sign in, fill the form with the CEO's own identity, project URL, licence, description. Accept the terms. Save a copy of every answer into the repo's ops notes, not secrets.
3. Be the named **Approver** (and Author/Reviewer if solo): each signing request waits for a human click.
4. After approval: create the API token, set `SIGNPATH_API_TOKEN` (secret) and `SIGNPATH_ORGANIZATION_ID` (variable) in each repo. Never paste the token in chat or a doc.
5. Approve the first signing request and check the signature on a clean Windows PC.

## 3. What a Dev must have ready before the CEO applies
- Public repo with LICENSE, README with a download link, one published release, a **Code signing policy** section/page linked from the **home page and the download page** [D].
- Aki: confirm `tools/aki-setup/aki-setup.rc` and the browser branding set product name and a stable product version (SignPath enforces file metadata [D]).
- Cue: a CI workflow that builds the installer from the repo, uploads one artifact, and a SignPath step like Aki's.
- Uninstaller present and announced; no telemetry the policy text would contradict.

## 4. Code signing policy text (paste-ready, site and README)

Replace names/links in `<...>`. The attribution sentence is the one SignPath publishes [D]; only use it after approval.

```md
## Code signing policy

Free code signing provided by [SignPath.io](https://about.signpath.io), certificate by [SignPath Foundation](https://signpath.org).

**Team roles**
- Authors and reviewers: <list of GitHub users or "the maintainers team">.
- Approvers: Mithun Sidhaarth A M (<GitHub handle>).
Every release is built by GitHub Actions from this public repository, and each signing request is approved by an Approver before the file is signed. Pull requests from non-maintainers are reviewed by a team member.

**Privacy**
<Aki: link to the Aki privacy page.> / <Cue: "Cue does not send your data to any server except what you choose to connect.">
(Only use the SignPath sentence "This program will not transfer any information to other networked systems unless specifically requested by the user or the person installing or operating it" if it is true for that product. Aki's bundled uBlock Origin filter-list updates and Mozilla-origin services are network use; list them instead of copying the sentence.)

**What is signed**
The Windows installer (`AkiBrowser-Setup.exe` / Cue's installer). Source: <repo URL>.
```
Why the privacy caution: copying the SignPath sentence into a browser that updates filter lists would be a false statement on a security page.

## 5. Timeline (estimates, none published by SignPath [?])
| Step | Who | Time |
|---|---|---|
| Publish policy section, one release, uninstaller check | Dev | 0.5 day |
| Submit Aki application | CEO | 30 min |
| SignPath review ("initial verification of project reputation and control" [D]) | SignPath | unknown; assume days to weeks [I] |
| Link GitHub build system, project, policy, token | CEO | 1 hour |
| First signed Aki build and test on clean PC | Dev + CEO | 0.5 day |
| Cue: write release CI, then apply | Dev + CEO | 1 day + review wait |
Approval is not guaranteed; SignPath says it "is under no obligation to accept your project" [D]. Fallback: paid OV certificate (`docs/research/code-signing.md` in the Cue repo). Signing alone does not remove the SmartScreen warning on day one; reputation builds per release.

## 6. Do not
- Claim "signed by Aki" anywhere: the publisher shown is SignPath Foundation.
- Add the SignPath attribution before approval.
- Let CI sign a build from a fork or an unreviewed branch (breaks origin verification [D]).
