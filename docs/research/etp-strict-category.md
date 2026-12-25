# Why Aki's strict tracking protection ends up "standard", and the smallest fix

Evidence tags: **[S]** read in Firefox source (ContentBlockingPrefs.sys.mjs, via searchfox rev 878c1c96) or the Mozilla policy page; **[R]** read in our repo; **[I]** inference; **[?]** needs a build to confirm. I did not run a build.

## What we do today
`prefs/zen/aki-features.yaml` sets `browser.contentblocking.category = "strict"` plus the individual `privacy.trackingprotection.*` prefs and `cookieBehavior = 5` [R]. Surfer compiles these as **default-branch** values (not user values) [I: pref yaml becomes defaults; the tool also has an optional `locked` field, `tools/ffprefs/src/main.rs`]. Build 31d60fa reports category "standard" (Manager's observation).

## The Firefox mechanism [S: [ContentBlockingPrefs.sys.mjs](https://searchfox.org/mozilla-central/source/browser/components/protections/ContentBlockingPrefs.sys.mjs)]
- Startup: `init()` runs `setPrefExpectationsAndUpdate()` (= `setPrefExpectations()` then `updateCBCategory()`), then `matchCBCategory()`.
- `updateCBCategory()` (category to prefs) **returns early if `browser.contentblocking.category` has no user value**. A default-branch "strict" does not count. So nothing applies the strict table.
- `matchCBCategory()` (prefs to category) writes the category: "standard" if `prefsMatch("standard")`, else "strict" if `prefsMatch("strict")`, else "custom". It checks **standard first**. Every entry in the standard table is `null`, and for a null entry the check is only "has no user value". Our values are all default-branch, so they have no user value, and standard matches.
- Result **[I, consistent with the observation]**: category is written "standard" as a user value, while the effective prefs are still our strict-like defaults. One caveat: I could not see whether `prefsMatch` also compares the category pref's own default ("strict") before accepting "standard"; if it does, something else writes "standard". Confirm in a build.
- Direction: category to prefs only when the category has a user value and is not "custom". Prefs to category only picks standard, strict or custom; it never rewrites individual prefs. Once a user value "standard" exists, the next startup runs `updateCBCategory()` and **writes the standard table** (clears user values), so it can undo anything we set on the user branch.
- Locks: writes skip locked prefs, but the matching check does not look at locks, so a locked pref that differs makes the category "custom".
- Strict table: the strict values come from the default of `browser.contentblocking.features.strict` (a firefox.js string, not shown in this file) plus fixed allow-list entries (baseline true, convenience false).
- Policies: an `EnableTrackingProtection` policy **without `Category`** (or a `Cookies` policy) forces "custom" [S].

## What this means for users now
- Probably partial protection **[?]**: the individual prefs we set are effective, so tracking protection, cryptomining, fingerprinting, email tracking, and Total Cookie Protection work; but strict-only items from the `features.strict` string that we did not set (for example query-parameter stripping, bounce-tracking protection, referrer relaxing) are probably off, and Settings shows Standard. Check `about:config` in the build.
- Existing v1.2 profiles probably already have a user-value "standard", so fixes that only touch defaults won't change them.

## Options

| Option | How | Fixes new profiles | Fixes old profiles | Settings radio | Risk |
|---|---|---|---|---|---|
| **A. Lock the default** | `locked: true` on the category pref in the yaml | Label becomes Strict; but `updateCBCategory` still skips (no user value), so the strict table is not applied beyond what we set | Not if a user value "standard" exists | Probably disabled [I: Settings disables locked prefs] | Partial; label can say Strict while some strict items are off |
| **B. Write the user value once** | At first run (and a one-time migration flag for old profiles), set `browser.contentblocking.category = "strict"` on the user branch | Yes: full strict table applied at every start | Only with a migration flag, otherwise the guard "no user value" skips them | Stays editable; a user who picks Standard stays on it | Needs JS in a startup script (code change); migration logic; must not re-apply after the user chose Standard |
| **C. Policy** | Add `"EnableTrackingProtection": {"Value": true, "Category": "strict"}` to `src/zen/distribution/policies.json` | Yes | Yes (applied every start) | Category "overrides all other settings except the exception lists and the user cannot change the category" [S: [policy page](https://firefox-admin-docs.mozilla.org/reference/policies/enabletrackingprotection/)]; exact radio rendering **[?]** | Radio locked; may show the "managed by your organization" banner unless our existing suppression covers it [R: commits ea6cc36, 155acea cover Aki's own policies, not checked for this key] |

`Category` exists since Firefox 141 / ESR 140.1 [S]; Aki's engine is 161.0.1 [R: surfer.json], so it is supported. I did not read `Policies.sys.mjs` to confirm how it applies the category.

## Recommendation
**C (policy), one JSON entry, no code.** It is the only option that fixes new and existing profiles and applies the full strict table, and it matches the product promise ("blocks trackers by default"). The price: users can't switch the radio to Standard. If the CEO wants that choice ("everything is one tap away"), use **B** instead, with a migration flag, and accept a small code change. Don't ship A alone: it changes the label without the protection.

## Verify in a build (10 minutes)
1. `about:config`: `browser.contentblocking.category` value and "user set" status; `privacy.query_stripping.enabled`, `privacy.bounceTrackingProtection.mode`, `network.cookie.cookieBehavior`.
2. Settings > Privacy: which radio is selected, and whether it is enabled.
3. `about:policies`: the policy is listed and active; check for the managed banner.
4. Repeat on a profile that already ran the old build (v1.2 profile copy).
5. Check the trackers-blocked count on a tracker-heavy test page, strict vs standard.
