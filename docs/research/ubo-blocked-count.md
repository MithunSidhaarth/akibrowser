# Reading uBlock Origin's blocked-request count for the Aki start-page stat (S1 "Receipts")

Docs only, nothing run in a build. Tags: **[V]** read in source this session, **[I]** inference, **[?]** unverified. Context: `docs/upgrade/ideas.md` S1.

## Short answer
1. **Per-page count: read the toolbar badge** (event-driven, no uBO cooperation needed). Already specified in S1; still the best way to show "N blocked on this page".
2. **Lifetime count: not readable from outside uBO [V/I].** uBO keeps it in its own extension storage and exposes it only on its private popup channel.
3. **Alternative that needs no uBO at all [I, verify]:** count requests that **any extension** cancelled, in Aki's own chrome code. Gives a lifetime number Aki owns. Label it "blocked by extensions", not "by uBlock Origin".

## What uBO exposes [V, gorhill/uBlock master]
- `platform/firefox/manifest.json`: no `externally_connectable`; MV2 with a background page. No `runtime.onMessageExternal` or `onConnectExternal` in `background.js` or the read part of `messaging.js`. So no message API for other extensions.
- Counts live in `µb.requestStats` = `{ blockedCount, allowedCount }`, saved to uBO's own storage key `requestStats` unless the hidden setting `requestStatsDisabled` is true.
- Reachable only through the privileged `popupPanel` channel (`getPopupData` returns `globalBlockedRequestCount` and per-tab `pageCounts`). That is uBO's own popup talking to its background.
- Badge: `showIconBadge` defaults true; `formatCount` shows `>1k`, `12k`, `1M` style text, so the badge is lossy above 999. The `setBadgeText` call site and the tab-vs-global source were **not read** [?] (`vapi-background.js` is not at the path I tried). S1 already cites `platform/common/vapi-toolbar.js:124-126`.
- Not read: the rest of `messaging.js` and `storage.js` (about a third each), and whatever enforces who may use `vAPI.messaging.listen` channels.

## Options

| # | Method | Gives | Cost | Risk |
|---|---|---|---|---|
| A | `MutationObserver` on uBO's `browserAction` button `badge` attribute (S1) | Per-page, selected tab, "N blocked" | Small | Lossy >999; reset per navigation; breaks if uBO changes badge; cosmetic/scriptlet blocks not counted |
| B | Chrome code reads uBO storage (`WebExtensionPolicy.getByID(id).extension`, `ExtensionStorageIDB`) | Exact lifetime `requestStats` | Medium | **[?] unproven reachable**; reads another extension's private data; fragile across uBO versions; saves nothing if the user sets `requestStatsDisabled` |
| C | Aki observer on channels cancelled by `webRequest` (`loadInfo.requestBlockingReason`, I recall `BLOCKING_REASON_EXTENSION_WEBREQUEST`; verify the name in `nsILoadInfo.idl`) | Aki-owned lifetime count, all extensions, per request | Small-medium | **[?] constant and timing unverified**; counts every extension, not just uBO; must exclude private windows to match privacy rule |
| D | Ask uBO upstream for an API | n/a | n/a | Not realistic |

## Recommendation
- Ship **A** for the per-page line. Sum per-page badge values into "at least N this session", never claim exact (lossy, per S1).
- Prototype **C** for the lifetime line, behind a flag, and label "requests blocked by extensions since <date>". Do not label it uBlock Origin.
- **Drop B** unless C fails; it is the most fragile and touches another extension's data.
- Per S1: unreadable = "not available", never 0; no data/time saved; no ads-vs-trackers split.

## 30-minute verification, in a real build
1. Install uBO, open a page known to block (e.g. a news site); read badge text via `document.getElementById("ublock0_raymondhill_net-browser-action")` in the Browser Toolbox; confirm attribute name and value.
2. In Browser Toolbox: `Ci.nsILoadInfo.BLOCKING_REASON_EXTENSION_WEBREQUEST` exists? Value?
3. Add an `http-on-stop-request` observer logging `channel.status` and `channel.loadInfo.requestBlockingReason` for one blocked and one normal load. Does it fire for uBO blocks, with the reason set?
4. Compare C's count with uBO's popup count on the same page, three sites. Expect differences (uBO counts differently) and write them down.
5. Check private windows: C must skip them.

## Sources
- uBO source: https://github.com/gorhill/uBlock (files above, master)
- uBO badge meaning: https://github.com/uBlockOrigin/uBlock-issues/wiki/Quick-guide:-popup-user-interface
- Counts differ between blockers: https://github.com/uBlockOrigin/uBlock-issues/wiki/About-%22This-other-extension-reports-more-stuff-blocked!%22
- Gecko `ExtensionActions` / `ext-browserAction.js` refs: from S1 in `docs/upgrade/ideas.md`, not re-read.
