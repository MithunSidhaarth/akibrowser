# Error-page audit (UX pass 2.0.1, item 10)

Scope: item 10 of `docs/upgrade/design/ux-pass-2.0.1.md` — "Check that failed
page loads show the existing error pages in Aki colours, not unstyled. Audit
only." No code change intended by the item; this records what the source says.
Everything about rendering still needs a build to confirm on screen.

## Finding

**Aki ships Gecko's stock error pages unchanged. There is no Aki overlay, no
chrome registration, and no stylesheet that re-colours them.**

Checked on `dev1/ux-pass` (off `release/v2.0.1-rc` @ `7d8e248`):

- No `src/**` file references `neterror`, `certerror`, `blockedSite`,
  `aboutNetError`, or `about:neterror` for styling (only an unrelated
  `ZenSiteDataPanel.sys.mjs`).
- No `jar.inc.mn` serves an error-page override.
- Aki's chrome CSS overlays (`src/aki/**/*.css`) target the browser window and
  the start page, not the in-content error documents.

So a failed load (DNS failure, offline, cert error, blocked site) renders with
Firefox/Gecko's default `aboutNetError.css` — stock greys and the default
Firefox accent variables, **not** the Aki dawn palette or `--aki-*` tokens.

## Severity

Low, matching the spec's own ranking. Error pages are infrequent and fully
functional; this is a brand-consistency gap, not a bug. Nothing is broken.

## What it is NOT

- Not a regression from 2.0.1 work — Aki has never styled these pages.
- Not a string problem — the error text is Gecko's existing, localized copy.
- Not fixable by a window-chrome stylesheet: these are in-content documents
  (`about:neterror` et al.), reached only via a privileged in-content sheet
  (an `aboutNetError.css` patch or a registered userContent-style override),
  which must be built and verified in a running browser.

## Recommendation

Leave for 2.0.1 (audit-only item, Low). If brand consistency on error pages is
wanted, it's a follow-up: a small in-content stylesheet mapping the error-page
surfaces/accent to `--aki-*` tokens (dawn accent for the primary button, Aki
surface for the card), light+dark, reduced-motion-safe. New code + a build to
verify, not a 2.0.1 blocker. No new strings required for a pure re-colour.
