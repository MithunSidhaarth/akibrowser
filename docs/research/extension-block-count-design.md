# Design: lifetime "blocked by extensions" counter (includes uBlock Origin)

Docs only. Supersedes option C in `ubo-blocked-count.md`. Verified against the real build extracted at `/tmp/aki-build37/extracted/core` (omni.ja of an Aki build; a Gecko 161 tree). **[V]** = I read it there. **[I]** = inference, needs a run. Nothing here was executed.

## What is verified [V]
- When an extension cancels a request through `webRequest`, Gecko does exactly this (`modules/WebRequest.sys.mjs` ~1030-1035):
  `channel.cancel(Cr.NS_ERROR_ABORT, Ci.nsILoadInfo.BLOCKING_REASON_EXTENSION_WEBREQUEST)`.
  The second argument is stored as `channel.loadInfo.requestBlockingReason` (DevTools reads it this way: `NetworkObserver.sys.mjs` ~596, `"blockedOrFailed:" + channel.loadInfo.requestBlockingReason`).
- `declarativeNetRequest` blocks use the same constant (`modules/ExtensionDNR.sys.mjs` ~2116), so this also covers MV3-style blockers.
- `Ci.nsILoadInfo.BLOCKING_REASON_EXTENSION_WEBREQUEST` is a real constant in this build (used in `nsContextMenu.sys.mjs` and DevTools).
- Observer topics DevTools uses for the same channels: `http-on-stop-request`, `http-on-failed-opening-request` (`NetworkObserver.sys.mjs`).
- Storage helpers exist: `IOUtils.writeJSON` (e.g. `ClientID.sys.mjs`), `PathUtils.profileDir`, `privateBrowsingId` in origin attributes (`BrowserUtils.sys.mjs`).
- Existing Aki code reads the tracking DB with `Cc["@mozilla.org/tracking-db-service;1"].getService(Ci.nsITrackingDBService)` and `getEventsByDateRange` (`aki/aki-shield.mjs`, `AkiSleepSaver.mjs`). That stays a **separate line** ("tracker connections blocked by Aki's tracking protection").

## Not verified [I]
- Which topic fires first for an extension-cancelled channel: `http-on-stop-request`, `http-on-failed-opening-request`, or both. The design observes both and de-duplicates.
- That `requestBlockingReason` is still set when the stop notification arrives.
- Whether `privateBrowsingId` is reachable as `channel.loadInfo.originAttributes.privateBrowsingId` on these channels.
- uBO cancels with `{cancel: true}`, but some filters **redirect** to a neutered resource (`redirectUrl`) instead; those are not cancels and will not be counted. This is why the label must never say "ads blocked" or claim parity with uBO's popup.

## Design
Module: `src/aki/shield/AkiExtBlockCount.sys.mjs` (name is a suggestion), started from the existing window/startup hook only when `aki.stats.extBlockCount` is true (default true; off = observer removed, file left alone).

1. **Observe** `http-on-stop-request` and `http-on-failed-opening-request` with `Services.obs.addObserver`.
2. **Cheap filter first** (this runs for every request in the parent process): `subject instanceof Ci.nsIChannel`; read `subject.loadInfo?.requestBlockingReason`; return unless it equals `Ci.nsILoadInfo.BLOCKING_REASON_EXTENSION_WEBREQUEST`. No string work before that.
3. **Skip private windows**: return if `subject.loadInfo.originAttributes.privateBrowsingId !== 0` (matches the existing rule that private browsing is not recorded).
4. **De-dupe**: a module-level `WeakSet` of channels already counted.
5. **Count** into `days["YYYY-MM-DD"] += 1` using the **local date string**, not millisecond ranges (the same bug S1 already flags in the UTC reader).
6. **Persist**: `profile/aki-ext-blocks.json` via `IOUtils.writeJSON(PathUtils.join(PathUtils.profileDir, "aki-ext-blocks.json"), {v:1, since, days})`, debounced (e.g. every 30 s while counting, plus on `quit-application-granted`). `since` = date of first write, shown as "since <date>".
7. **Expose** to the start page through the existing stats bridge (same place `AkiStats.summary()` goes): `{ extBlocked: total, since, today }`. If the module is off or the file unreadable: field absent, UI says "not available", never 0 (S1 rule).
8. **UI strings (exact)**: "N requests blocked by your extensions since <date>". A second, separate line: "N tracker connections blocked by Aki's tracking protection" (the `nsITrackingDBService` number). Never summed, never labelled "uBlock Origin", never "ads".

## What it will and will not say
- Counts requests **any** extension cancelled (uBO plus others, including DNR blocks). Not only uBO.
- Does not count redirects, cosmetic filtering, scriptlets, or requests uBO never saw. Will usually differ from uBO's own popup number; say so in a tooltip.
- No domains, URLs or per-site data stored: only a per-day integer.

## Risks
| Risk | Mitigation |
|---|---|
| Observer on every request costs CPU | Reject on one property read first; measure with the Browser Toolbox profiler before enabling by default |
| Wrong topic or reason not set | The check below decides; if it fails, fall back to the badge-sum method in `ubo-blocked-count.md` option A |
| Privacy | Integers only, no URLs; skip private windows; file in profile; off switch pref |
| Counts disagree with users' expectations | Honest label + tooltip |

## Build check (30 min, one person)
1. Browser Toolbox console in an Aki window with uBO on: `Ci.nsILoadInfo.BLOCKING_REASON_EXTENSION_WEBREQUEST` prints a number.
2. Paste a throwaway observer for both topics logging `topic`, `channel.status`, `channel.loadInfo.requestBlockingReason`, `channel.loadInfo.originAttributes.privateBrowsingId`, `channel.URI.host`. Load a heavy ad page. Expect lines with the constant for uBO's blocks.
3. Note which topic(s) carry them and whether any are double-counted; set the de-dupe accordingly.
4. Repeat in a private window: expect id != 0 and zero counted.
5. Compare the total with uBO's popup on three sites; write the ratio in the doc.
6. Profile ten seconds of browsing with and without the observer.
