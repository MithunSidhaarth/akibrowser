# Review — v2 customization series (dev3/v2-customization, 06fb488..5ae2855)

**Verdict: NOT merged. Blocker/High defects outstanding.** The series is held off
`release/v2.0-next`; it is in no build and no release.

**Method.** Four independent review angles (logic, Settings pane, design/a11y,
tests) over a read-only checkout of 5ae2855. The build/l10n angle and the
adversarial-verify pass did **not** run — the reviewer account hit its 5-hour
usage limit mid-run. So the findings below are reviewer-reported and
cross-confirmed by multiple angles, **not** adversarially verified, except the
three I confirmed by hand (marked ✓). The verify pass will re-run after the
limit resets; the fixes are clear regardless.

Severity per team rules: Blocker/High = fix before merge; Medium/Low = may ship,
goes in notes. v2 north star adds: non-compositor motion, copy differing from the
Designer's strings, dead controls, count theatre, over-claims, overlap/under-size
at 125/150% all count as High.

## Blocker / High (must fix before merge)

1. **✓ Unknown `aki.customize.preset` blanks the whole Settings window.** HIGH
   (no build needed). `editedDials` throws on an unknown preset
   (`aki-customize-apply.mjs:104`); `#preset()` returns the stored pref
   unvalidated (`ZenSettingsCustomize.mjs:92`); `watchPrefs` fires its callback
   synchronously (`ZenSettingsWindow.mjs:198`) inside `new ZenSettingsAppearance`
   in the `sections` literal (`:129`), and the top-level
   `new nsZenSettingsWindow()` (`:437`) has no try/catch. A hand-edited
   about:config value, or a preset renamed/removed on a later version, or a
   downgrade, leaves every pane blank. **Fix:** `#preset()` →
   `Object.hasOwn(PRESETS, id) ? id : DEFAULT_PRESET`. Add a test with an unknown id.
   (Reported by logic, pane, tests, design.)

2. **Fluent wipes the four preset cards.** HIGH (confirm in build; logic clear).
   `aki-customize-presets-label` is a Fluent **value** message set on the
   radiogroup `<div>` that then has the 4 cards appended
   (`ZenSettingsCustomize.mjs:152-166`; `zen-settings.ftl:317`). Fluent applies a
   value as textContent and removes the children → the cards become the word
   "Presets". **Fix:** make it an `.aria-label` attribute, or label with
   aria-labelledby as Zen's layout radiogroup does. (All four angles.)

3. **Count theatre: a fresh profile opens "Quiet, edited: 3".** HIGH (no build).
   Shipped pref defaults don't equal Quiet's values, so an untouched profile
   shows 3 edited dials, no card selected, Compact shown ON; and Reset-all then
   changes ~5 prefs the user never touched. Breaks "the default needs no
   adjusting" and the no-count-theatre bar. **Fix:** make the shipped
   `prefs/zen` defaults equal Quiet (accent `#ff9e7a`, border-radius 10,
   acrylic-urlbar false), and fix the compact/sidebar reads (below). Add a test
   feeding the YAML defaults through `optionFromPrefs` asserting
   `editedDials('quiet') === []`. (All four angles.)

4. **"Compact mode" dial never toggles compact mode.** HIGH (no build). It writes
   `zen.view.compact.hide-tabbar`/`hide-toolbar` (which only choose what compact
   mode *hides*), not compact mode itself (the `zen-compact-mode` attribute via
   `gZenCompactModeManager`). Focus preset never becomes compact; OFF writes a
   radio state none of Zen's options represent. **Fix:** drive compact mode via
   its manager/own pref, read the same back; or drop the dial and Focus's
   `compact:true` until it exists. (All four angles.)

5. **"Contrast is checked for you." is false.** HIGH (no build). The AA clamp
   values in the model are unused; the dial writes the raw accent fill unclamped
   (`aki-customize-apply.mjs:39-44`; copy `zen-settings.ftl:342`). Over-claim.
   **Fix:** implement the clamp, or change the copy. (All four angles.)

6. **Accent unreachable by keyboard; empty radiogroups have no tab stop.** HIGH
   (no build). Keyboard users can't change the accent, and a dial with no
   matching current option gets no tab stop (`ZenSettingsCustomize.mjs:245-273`,
   `213-241`). **Fix:** roving tabindex that always leaves one focusable control
   per group. (Logic, pane, design, tests.)

7. **Motion animates paint properties.** HIGH (no build). The three added
   transitions (`zen-settings-window.css:1309,1413,1444`) are not transform/
   opacity, contradicting the "compositor-only" claim. **Fix:** animate transform/
   opacity only, or drop. (Design, pane.)

8. **Segmented options are 28 px tall, under the 32 px floor** (7 of 9 dials;
   `zen-settings-window.css:1396-1407`). HIGH. (Design, pane.)

9. **Dead dials.** HIGH (no build). Density, Interface-text-size and Sidebar
   "Auto" write prefs nothing reads, but their copy claims an effect. Dev 3
   flagged the consumers as a later commit; until then the copy over-claims.
   **Fix:** land the consumers in the same milestone, or hide the dials/soften
   copy. (Design, logic.)

10. **Accent dial has no visible effect while the default-on dawn accent is
    active** (`aki-design.css:55-57`). HIGH (no build). (Logic.)

11. **"High contrast" preset doesn't raise contrast; in dark mode it lowers
    accent contrast** (`aki-customize-model.mjs:125-133`). HIGH. (Logic, design.)

12. **Window-dots dial overridden by Aki's window-controls layer on Windows/
    Linux; "Left" not applied live** (`aki-window-controls.css:44-58,173-174`).
    HIGH (build). (Logic.)

13. **Sidebar dial ignores `zen.view.sidebar-expanded` (stale state after any
    Zen sidebar toggle); "Auto" collapses exactly like "Rail"**
    (`aki-customize-apply.mjs:57-64,145-148`). HIGH (no build). (Logic, pane, tests.)

14. **Heading copy differs from the Designer:** the comma is dropped ("Focus
    edited: 1 change") and an extra "Customize" header that isn't a Designer
    string was added (`zen-settings.ftl:315,320-323`;
    `ZenSettingsCustomize.mjs:138-143`). HIGH (copy). (All four angles.)

15. **Blur "On" turns on two backdrop blurs → breaks "one blur max"**
    (`aki-customize-model.mjs:111-114`). HIGH (build). (Design.)

## Medium (may ship, fix soon)

- Blur dial reads only `acrylic-sidebar` but writes both prefs → shows Off while
  the urlbar is frosted by default (`aki-customize-apply.mjs:35-37,131-133`).
- Corners dial can't change the page-canvas corners while the default-on floating
  canvas pins them at 14 px (`aki-design.css:79-81`). (build)
- Spacing is 25–50 % of the Designer's values, the card has no inner padding, and
  many px values are hard-coded instead of tokens (`zen-settings-window.css`).
- No forced-colours handling for the selected state (`zen-settings-window.css`).
- **Tests mostly re-assert the writes, so they can't catch #1, #4 or #5.** The
  l10n guard rebuilds ids from the model, so controller typos pass; the
  "no dead prefs" guard passes with three unread prefs and checks no types; the
  preset tests cover 14 of 32 Designer table cells and only expand Quiet.
  Strengthen alongside the fixes above.

## Low

- Bool dials accept any value and write false (contract says throw on unknown).
- Accent matching is case-sensitive; `dialPrefs` claims de-dup it doesn't do.
- Comment "see aki-customize.css" is stale — the CSS is in
  `zen-settings-window.css` (verified: no such import; not a build-breaker).
- All nine Reset buttons share the name "Reset"; heading levels jump h3→h5; RTL
  arrows/thumbnail don't mirror; lede "Presets set every dial below." is untrue
  for Window dots.

## Re-review 2026-12-21 (tip bdab4b2, merged at 3d0d7fe)

All 15 original Blocker/High findings fixed and evidence-backed (3-angle
review → adversarial verify → critic). Confirmed independently:

- #1 unknown-preset no longer blanks Settings (`normalizePreset` +
  `Object.hasOwn`); #3 fresh profile reads Quiet / 0 edited; #4 compact writes
  the real `zen.view.compact.enable-at-startup`; #9 dead dials withheld; #13
  sidebar reads live `sidebar-expanded`; #15 one blur only.
- #11 re-worked on bdab4b2 and is now **better than the reviewed 7110b49**:
  Theme stays System (never yanks a dark user into a light window) and uses a
  new scheme-adaptive **Ink** accent. Reviewer recomputed: #16131c on paper =
  **16.42:1**, #f0edf5 on dark = **15.63:1** — clears 7:1 in both schemes.
- One NEW High the critic caught (Rdesign1): the dead-dial pass dropped the
  Sidebar "Auto" option but left `aki-customize-dial-sidebar-desc = Auto folds
  to the rail below 1440 px.` — copy for a feature that no longer exists. Fixed
  on merge at 3d0d7fe → "Rail or expanded." The id-only l10n test was blind to
  copy content; strengthening it is tracked below.

### Deferred to release notes (Low)

- **Rlogic1** — the #15 fix made the blur dial write `acrylic-sidebar` only, so
  the url-bar frost (`zen.theme.acrylic-urlbar`, shipped default true) is no
  longer reachable from the picker. Not an over-claim (the dial truthfully owns
  the sidebar acrylic) and the frost-by-default predates the picker. Follow-up:
  either expose a url-bar blur option or flip `acrylic-urlbar` default off to
  match Quiet's `blur:false` intent. Hand to Dev 3 / Designer.

## What was OK

Pure model/apply logic is clean JS with no browser globals and unit-tested;
round-trip holds for the options tested; all tests pass; prefs YAML parse; node
--check clean; the module is importable and correctly registered in the jar.
