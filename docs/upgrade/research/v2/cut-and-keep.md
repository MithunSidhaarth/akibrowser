# Aki v2.0: cut and keep

Researcher 1, 2026-12-21. DRAFT for Manager review. Line counts are `wc -l` from a read-only audit; I re-checked the security lines marked ✔ against the files. **Nothing here has run in a build.** About 17k lines of Aki JS/CSS sit on top of Zen, and no Aki code has been through a CI build since sha `d628691`.

## Why cut

"Stunningly clean" and "privacy-first" are the pitch. Several shipped features contradict both, and each extra feature is a QA matrix a 2nd-year cannot maintain. Cutting roughly 9–10k lines leaves a product whose promises can all be tested.

## CUT (recommend)

| Feature | Why | Evidence |
|---|---|---|
| **Rewind** (R1) | 7 days of JPEG page thumbnails plus URLs in the profile: a browsing screenshot archive. | `src/aki/v2/aki-rewind.mjs:7-11,29,77` |
| **Page Watch** (R2) | Background fetch every 5 min with the user's cookies (`credentials:"include"`) to arbitrary URLs. ✔ | `src/aki/v2/aki-tools.mjs:216,234` |
| **Beam** (R4) | Plain-HTTP server on all interfaces, token in the URL, no TLS. Biggest attack surface in the repo. ✔ | `src/zen/aki-v2/AkiBeamServer.sys.mjs:259` (`init(-1, false, 8)`) |
| **Side apps** (F2) | Pre-listed third-party services in privileged panels; Zen already has Glance, little windows, split view. | `aki-tools.mjs:400-470` |
| **Typed-text rescue** (part of R3) | Stores what the user typed; Firefox session restore already restores form data. Keep tab undo. | `aki-spaces-plus.mjs:384-432` |
| **Dark everywhere** (F6) | Full-page invert filter; ideas.md C1 already replaces it. | `docs/upgrade/ideas.md` C1 |
| **Aki cursor** | Replaces the system cursor on every page; fights large-cursor accessibility. | `docs/aki-features.md` §8 |
| **Dev-port probe** | Chrome-privileged fetch to `localhost:<port>`: a port scan. | `src/aki/newtab/aki-newtab-bridge.js:406` |
| **GitHub / weather widgets** | Third-party requests from the start page; off-brand for "clean". | `aki-live.js:259,337,353` |
| **Start-page themes 4–17** | The CEO already called the first nine impractical. Keep Launchpad + one calm theme; move the rest out of the shipped tree. | `src/aki/newtab/themes/` |
| **Skip-silence, shelf, snapshots, UI sounds, favicon tint** | Each is a timer or a gimmick. | `AkiPageChild.sys.mjs:237`; `aki-spaces-plus.mjs:294` |

## HIDE BEHIND A FLAG (off by default)

| Feature | Why |
|---|---|
| **Launch animation** (992 lines) | Adds 1.75–4.5 s overlay to the first window against the "< 50 ms to first paint" budget. Keep a short mark fade if the Designer wants one. |
| **Dead-link rescue** | Sends the failing URL to archive.org automatically. Make it a per-click offer. `aki-privacy.mjs:320` |
| **Chrome Web Store installer** + `xpinstall.signatures.required=false` | Turns off add-on signature enforcement for the whole browser. ✔ (`prefs/zen/chrome-webstore.yaml:18`; the same pref appears with the opposite value in `prefs/firefox/extensions.yaml:5`, already flagged). If kept, gate behind an explicit opt-in and say so. |
| **Recall / Tidy / Compare / TL;DR** | Local index of ≤3000 pages' text; heuristic "AI" that is hard to verify. Keep user-initiated "Screenshot & ask" and "Ask selection". |

## SIMPLIFY

| Feature | Change |
|---|---|
| Sleep Saver | Replace the 5-min `setInterval` (`AkiSleepSaver.mjs:57` ✔) with events. It is the core "efficient" promise: keep. |
| Locked / Ghost spaces | Zen 1.26b already ships locked Spaces. Drop our lock; the 5-min relock timer is idle polling (`aki-spaces-plus.mjs:119` ✔). Defer Ghost until a build can verify it. |
| Welcome screen | 1,047 lines of WebGL ported from React Bits (MIT + Commons Clause, `docs/aki-features.md:255`). Check that licence before shipping; replace with a static dawn gradient. |
| Media | Keep the pill, cut the waveform (1 s timer while playing). |
| Looks + X1–X4 | One look. |
| Dawn tint | Keep the static accent; drop the time-of-day chrome tint and its timer. |
| Capture studio | Overlaps Firefox's built-in screenshots; keep region capture only if the Designer wants it. |
| Mac window controls | Low risk (CSS). Verify against native caption buttons early; the Designer owns the decision. |

## KEEP

Strict privacy prefs (S2/S6/S7: ETP strict, Quad9 DoH mode 2, ECH, HTTPS-only, cookie banners), expiring permissions (S5), safe downloads (S8; fix the Defender claim, `ideas.md`), password health (S9), Launchpad, spaces and clean sidebar, polish CSS, floating canvas and spring, volume booster and speed (S1, F7 speed only), the uBO bundling work (Dev 1), Zen's own split view, folders and command palette.

## Idle-polling to remove (quality-bar §3b)

`AkiSleepSaver.mjs:57`, `aki-live.js:201`, `aki-spaces-plus.mjs:119,294`, `aki-tools.mjs:234`, `AkiPageChild.sys.mjs:237`.

## Not yet checked

- `innerHTML` at `aki-live-widgets.js:69,161`: verify no data is interpolated.
- Remote Safe Browsing download lookups are off (`aki-v2.yaml:99`): privacy gain, protection loss. A decision, not a bug.
- The "Aki cursor" and Rewind code were not opened by me; their lines are from the audit agent.

## Decision needed from the CEO

Cutting shipped features is a product call. Recommended default: cut everything in the CUT table, flag the HIDE table, and run the first real CI build on the reduced set so there is something verified to ship.
