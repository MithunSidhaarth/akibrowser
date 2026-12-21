# RC1 pre-flight: likeliest build breaks (Researcher 1, 2026-12-20)

Checked against Dev 1's branch `dev1/adblock-bundled-ubo` and the Firefox 161.0.1 tag. Nothing here was built. UNVERIFIED = only a CI run settles it.

## Windows installer (Dev 1 branch)
**Checked and OK (read, not built):**
- `package-manifest-in.patch` applies cleanly to `browser/installer/package-manifest.in` at FIREFOX_161_0_1_RELEASE (`git apply --check` passed). The stock file has `#if defined(BUILT_BY_MOZILLA)` / `@RESPATH@/distribution/*` at lines 473-474, and the patch widens it to `|| defined(XP_WIN)`.
- `FINAL_TARGET = "dist/bin"` is the same idiom as `browser/installer/windows/moz.build:12`.
- `extensions.installDistroAddons` defaults to true in code (`XPIProvider.sys.mjs:3371`), and `installDistributionAddons` reads `distribution/extensions` (`:3197-3210`).
- CI step order is sound: bundle step after `npm run build`, packaging check after Package.

**Likeliest breaks, in order:**
1. **`src/zen/distribution` not picked up.** Check `src/zen/moz.build` DIRS has `"distribution"` (it does) AND that Surfer copies the new folder with its `moz.build`, as it does for other `src/zen/*` dirs. Symptom: the CI step "policies.json was not built into dist/bin/distribution" fails. That is a good, loud failure.
2. **`dist/bin/distribution` exists but `mach package` drops it.** Only the `XP_WIN` widening in the patch prevents this. If the patch hunk is rejected on a Firefox bump, the packaging check (`7z l`) catches it. Fine.
3. **`engine/obj-*/dist/bin` glob matches 0 or 2 dirs** (a stale cache gives 2). The step errors on purpose.
4. **AMO download or hash.** The pin is `ublock_origin-1.77.4.xpi` from `addons.mozilla.org/firefox/downloads/file/5316374/`. If AMO re-signs or moves the file, sha256 fails and the build stops. That is correct behaviour, but it makes RC1 hostage to AMO being up. Cache it as a CI artifact if RC1 is time-critical.
5. **First-run behaviour (UNVERIFIED):**
   - Distro add-ons install once per profile, keyed by `extensions.installedDistroAddon.<id>` (`XPIProvider.sys.mjs:3253`).
   - They are enabled only if the app's autoDisableScopes and startupScanScopes allow it. Check `extensions.autoDisableScopes` in Zen's prefs, and look at the built prefs (`engine/obj-*/dist/bin/defaults/pref/*`) for an override that would leave uBO disabled.
   - Policy `force_installed` with no `install_url` relies on Firefox 153+ resolving the id from AMO. If it fails offline, the bundled copy is the only path.
6. **Policies never read (UNVERIFIED):** Gecko reads `distribution/policies.json` from the GRE dir next to `aki.exe`. Check the installed tree on a real install: `<install>\distribution\policies.json`. Then open `about:policies` and confirm `ExtensionSettings` is Active.
7. **Do not add `DisableDeveloperTools`** (kills Marionette and the CI smoke test).
8. **Removed modules.** Dev 1 removed the silent uBO install (C-19) and edited `ZenWelcome.mjs` and `aki-privacy.mjs`. Grep for dangling references: any import or call of the removed function, a deleted pref still read by `aki-privacy.mjs` (`aki-v2.yaml` lost 5 lines), and `jar.inc.mn` entries pointing at deleted files. Run `node --test tools/aki/tests/*.test.mjs` and the repo's jar/moz.build resolution script (147 entries resolved earlier on main).
9. **The 7z payload check** (`7z l "$inst"`) assumes `p7zip-full` can read Mozilla's SFX stub. If `7z l` fails on the installer, the step fails with a misleading "missing" error. Look at `/tmp/installer-files.txt` first.
10. **Size.** Bundled uBO is about 4 MB. It is irrelevant against an 88 MB installer, but the installer slim-check must still pass.

## Known pre-existing risks that bite RC1 regardless
- `xpinstall.signatures.required` is defined twice with opposite values (Web Store install flow vs. security). Settle it before RC1, or the Web Store flow and the signed uBO policy disagree.
- Update URL is a dead `.invalid` host by design, so RC1 users cannot update.
- Everything after sha `d628691` has never been through a CI build. Expect failures unrelated to ad blocking. Triage the first red step, not the last.

## Android (p0-1 / p0-2)
**Likeliest breaks (cannot compile here):**
1. **`PermissionPromptResponse(ok, ok, false)`** (three-argument constructor) must exist at the pinned GeckoView 146 and at the newest stable that CI may pass. See section H for the verified signature.
2. **`AdBlocker.ready()` ignores the `setAllowedInPrivateBrowsing` result** (Reviewer's Blocker). Compile-safe but behaviour-wrong. See section H for the correct call order.
3. **`maybeUpdate()`** assumes `update()` returns null when nothing is newer (Q1 in section H).
4. **p0-2 tip is `WIP: S5 single URL guard (unfinished, do not push)`.** Do not merge it into the RC1 branch unfinished. `Browser.open` now returns `Tab?`, so every caller must handle null. `grep -rn "browser.open(\|\.open(" android/app/src` and check each site (MainActivity, Root, Search, widgets, Handoff).
5. **`MainActivity.handle` still uses `startsWith("http")`** while `LinkRules.isLoadable` is deny-by-default. They must not disagree.
6. **Gradle / Play-bundle:** RC1 is a preview pre-release APK. Keep the "no APK splits" bundle fix from `f4cd962`. Do not change `compileSdk 37` / `targetSdk 36` for RC1.
7. **JVM tests:** run `AdBlockLogicTest` and `LinkRulesTest` (pure Kotlin, so they can run in CI without an emulator).

## What would make RC1 a real "pass"
- Windows: installer builds, `<install>\distribution\policies.json` and `...\extensions\uBlock0@raymondhill.net.xpi` present, `about:policies` shows ExtensionSettings, uBO visible in `about:addons`, badge counts on an ad-heavy page, still active in a private window.
- Android: emulator or device, uBO installed and enabled, an ad-heavy page shows blocked-request count above zero, private tab also filtered.
