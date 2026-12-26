# Release-notes v2.0 — claim verification (internal)

Every claim in `release-notes-v2.0.md` checked against the **real Windows build**
`31d60fa` (BuildID `20261222183656`, reported `Aki 2.0.0` / vendor `Aki`).

Method: headless launch, **throwaway profile** (the real `%APPDATA%\aki` was not
touched). Evidence = live pref reads (`tools/aki/qa` Marionette dump) + the
`smoke.mjs` pass (uBO state, filter count, ad-host probe, console, screenshots) +
the extracted `application.ini`. Legend: **✅ Verified** (observed in build) ·
**🟡 Built, unverified** (code present / gated by a verified pref, behaviour not
exercised) · **❌ False as written** · **📱/🖥 Device-only** (needs a headed box
or the Android app).

## What's new

| Claim | Verdict | Evidence |
|---|---|---|
| uBlock Origin bundled, on by default, allowed in private windows | ✅ | smoke `addons`: `uBlock0@raymondhill.net` 1.77.4 **active**; `privateAllowed: true`; 408,928 network + 44,516 cosmetic filters loaded |
| "Strict tracking protection stays on as a second layer" | ❌ | `browser.contentblocking.category = standard`; `trackingprotection.enabled = false` **and** `pbmode.enabled = false` → main tracker list is **off in all windows**. See finding below. |
| Blocks ads and trackers by default (no "zero ads" promise) | 🟡 | smoke ad probe blocked 3/4 (`adservice`, `pubmatic`, `fbpixel`) but **`doubleclick` REACHED**. Likely a top-level-navigation artifact, not confirmed. Honest "not zero ads" caveat is correct — keep it. |
| Appearance picker starts on Quiet; accent default violet; ~dozen dials w/ Reset; keyboard-reachable; high-contrast keeps scheme | 🟡 (Quiet ✅) | `aki.customize.preset = "quiet"` ✅; Settings opens, light/dark/reset pass. Dials/Reset/keyboard/high-contrast not clicked through. |
| Calmer sidebar + start page; single-line private banner | 🟡 | start page renders (newtab + all 4 themes pass, 0 console errors); look + banner text not pixel-graded. |
| No Mozilla/Firefox branding first-run; Aki mark for fox; FF bookmarks gone; managed banner hidden | 🟡 (mark ✅ earlier) | vendor `Aki`, window title `Settings — AkiBrowser`. Fox→Aki-mark swap was runner-verified in v1.2 (CLAUDE.md §4). Bookmarks/managed-banner not asserted here. |
| Start-page theme settings checked against a fixed schema | 🟡 | all 4 themes render clean; schema-reject path not exercised. |
| Android: tabs restore after restart, crash-loop guarded | 📱 | Android app; not in this Windows build. |
| Aki panel (toggles + Open rows); Volume boost, no speed booster | 🟡 | not opened in smoke; "no speed booster" matches RC1 removals. |
| Search fallback → DuckDuckGo when default engine unresolved | 🟡 | not exercised. |
| Removed Skip-silence, GitHub/weather widgets, dev-server port scan | 🟡 | RC1 removals; only the 4 kept themes present, consistent. |
| Identity: Aki 2.0.0, vendor "Aki", not affiliated with Mozilla | ✅ | `Services.appinfo` name `Aki`, version `2.0.0`, vendor `Aki`. |

## Not in 2.0 (Rewind, Page Watch, Capture studio, Ghost spaces, speed booster)

🟡 Consistent — none of these ship prefs/menus in the build; can't prove a negative in smoke. Matches the RC1 cut list (CLAUDE.md §4).

## What's off by default

| Claim | Verdict | Evidence |
|---|---|---|
| The Rail off (`aki.v2.rail`) | ✅ | `aki.v2.rail = false`; smoke facts `railOn: false`. |
| Start-theme MCP off (`aki.newtab.mcp.enabled`) | ✅ (pref) | `aki.newtab.mcp.enabled = false`. "No socket until on" not network-tested. |
| AI memory / Recall off | ✅ | `aki.ai.recall.enabled = false`. |
| **AI features off (W6)** | ✅ | `aki.ai.enabled = false`. **This was the draft's open worry** (true on the old tip `f5cf506`) — it is **false in the shipping build**. The AI bullet is now correct. |

## Known limits

| Claim | Verdict | Evidence |
|---|---|---|
| YouTube/server-side ads not verified | ✅ (accurate) | matches the ad probe (doubleclick reached). Keep. |
| URL-bar frost always on, picker only blurs sidebar | ✅ | `zen.theme.acrylic-urlbar = true`. |
| uBO can't be disabled (force-installed), pause per site | 🟡 | force-installed & active (`userDisabled:false`); disable-blocked not tested. |
| Not all of v2 run on a real device | ✅ (accurate) | honesty statement; true. |
| Auto-update off, update address a placeholder | ✅ | `application.ini` `[AppUpdate] URL = https://updates.akibrowser.invalid/...`; `app.update.auto` unset. |
| Android Ink differs slightly | 📱 | Android; not checked here. |

## Install / Upgrading

| Claim | Verdict | Evidence |
|---|---|---|
| Installer ≈ 100 MB | ✅ | 99,998,547 bytes ≈ 100.0 MB decimal (`site-facts.md` §5, CI run 51135997335). |
| Fresh profile starts on Quiet | ✅ | `aki.customize.preset = "quiet"`. |
| Profile carried over from 1.2 (`%APPDATA%\aki`) | 🖥 | I used a throwaway profile by rule; carryover is a real-device check. |
| Windows build code-signed? | ❌ (unsigned) | `Get-AuthenticodeSignature` on the built `aki.exe` → `Status: NotSigned`. Installer is from the same CI, so also unsigned → SmartScreen will warn. Public copy now says so. Signing switches on once SignPath secrets exist (`docs/code-signing.md`). |

## ⚠️ Finding to fix before publishing — ETP is not "strict"

On a fresh profile the build reads:

```
browser.contentblocking.category            = standard   (not "strict")
privacy.trackingprotection.enabled          = false      (main list off, normal windows)
privacy.trackingprotection.pbmode.enabled   = false      (main list off, private windows too)
privacy.trackingprotection.cryptomining     = true
privacy.trackingprotection.fingerprinting   = true
privacy.trackingprotection.socialtracking   = true
privacy.annotate_channels.strict_list       = true
network.cookie.cookieBehavior               = 5          (Total Cookie Protection ON)
```

So the "strict tracking protection" claim is **wrong as written**. What is
actually on as a second layer: **Total Cookie Protection**, plus **cryptominer,
fingerprinter and social-tracker** blocking. The **general tracker list is not
enforced** in either normal or private windows.

**Why it matters:** `prefs/zen/aki-features.yaml` is supposed to set ETP *strict*
+ `trackingprotection.enabled` on (CLAUDE.md "Strict privacy"). Those two prefs
are **not taking effect** in the build — same class of silent override as the
Sleep-Saver `unloadOnLowMemory` note. This is a real dev bug, not just doc
wording: either set `browser.contentblocking.category = "strict"` as a default
pref (it cascades the sub-prefs) or stop advertising "strict." The public copy
has been reworded to the truthful second layer; **if the CEO wants real strict
ETP, that's a code fix in `aki-features.yaml`, then re-verify.**

## Manual checks the CEO must do on a real device (headed build / phone)

1. **Ad blocking on real pages** — load a known ad test page
   (`https://dp-testpages.adblockplus.org/en/index` or the root of
   `canyoublockit.com`) and a **YouTube video with ads**; eyeball blocked vs
   rendered slots. The synthetic probe let `doubleclick` through — confirm whether
   that's a test artifact or a real gap. Record it in
   `docs/upgrade/review/adblock-test.md` before touching ad-block wording.
2. **ETP state** — open Settings → Privacy & Security and confirm what protection
   level actually shows, given the finding above.
3. **Installer wizard** — run the `.exe` on a clean Windows box: publisher name,
   whether SmartScreen warns (→ signing), install completes, app launches.
4. **Update over an existing profile** — install 2.0 over a real 1.2 `%APPDATA%\aki`;
   confirm tabs/spaces/settings carry over and nothing corrupts.
5. **Uninstall** — run the uninstaller; confirm it removes the app and leaves (or
   cleanly offers to remove) the profile.
