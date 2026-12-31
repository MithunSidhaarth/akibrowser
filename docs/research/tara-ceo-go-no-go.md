# Tara 0.1: CEO go / no-go (one page), 2026-12-31

**Recommendation: NO-GO for a public release today. Go for an internal test round.** Nothing public until the three decisions below are made and the two runtime tests pass.

## Passed (with evidence)
- **No networking code.** No HTTP, socket or TLS crate in the Windows build (330 packages, static audit). An idle 5-minute run of a debug build opened no sockets.
- **Licences understood.** No copyleft except Slint's own three-way choice. The shipped fonts (Geist, Bricolage) are OFL with their texts in the notices draft.
- **Site honesty.** The four risky lines were fixed or cleared. There is no Download button, no Windows 10 claim, no speed or memory figures, sample data is labelled. 0 third-party requests; 0 contrast violations.
- **Kannada text** renders correctly (Dev 3's run, 100% DPI).
- **Hostile-input tests, QA scripts and release notes** are written and ready.

## Open (owners)
| Item | Owner | Size |
|---|---|---|
| Used run and blocked-network run of the exe | Reviewer or CEO | 15 min |
| Indic: Devanagari, Tamil, Telugu, search box, 150% DPI | Reviewer | 15 min |
| Windows 11 QA pass | Reviewer or CEO | 30 min |
| URL/bookmark hand-off with the security tests | Dev 1, then Reviewer | not built yet |
| About screen with the Slint credit (if B) | Dev 1 | small |
| Notices: Geist Mono TTF, Outfit decision, font file origins | Dev 1, Dev 2 | small |
| Installer and the release workflow, clean-VM log | Dev 2 | in progress |
| Site: three loose lines, S-1 to S-3 fixes | Designer, Dev 3 | small |
| csage widget: privacy rules and the names toggle (P-1) | Dev 1, CEO | decision |
| Release exe numbers (size, install size) | Dev 2 | after a release build |

## Only you can decide
1. **Licence, A or B.** B keeps Tara MIT and needs a Slint credit (About screen plus site badge). SignPath's terms (free code signing) ask for an OSI licence for "all components", so B **probably blocks free signing**, which SignPath would have to confirm. A (GPL-3.0) fits SignPath and costs the MIT binary. See `tara-licence-ceo-onepager.md`. **Reply "A" or "B".**
2. **Code signing.** Free signing (SignPath) depends on the licence answer; the paid route (Azure Artifact Signing) is not confirmed available from India. Without signing, Windows will warn on every download. **Decide: ship 0.1 unsigned as a labelled pre-release, or wait for signing.**
3. **Public release.** A GitHub pre-release only, then the site Download section. **Say "go" yourself;** no one else can.
4. **csage names toggle (P-1).** The user-typed label (my recommendation), the email's local part, or no toggle (slot number only). Never the raw email.
5. Who controls the site's domain.

## If you say go later, the order is
Licence answer → About screen and footer line → used and blocked network runs → Windows 11 pass → installer dry run on a test tag → Reviewer end-to-end PASS on the exact hashes → your "go" → pre-release → site download.
