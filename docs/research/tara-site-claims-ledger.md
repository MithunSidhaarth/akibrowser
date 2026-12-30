# Tara v4 site: claims ledger

Source: assembled site at `work/tara-site/site/index.html` (+ its JS). Status key:
**V** verified by reading code/Cargo · **W** written in code, never run · **U** unverified · **FIX** conflicts with the honesty rules.
No exe existed when this was written, so nothing is "run-verified".

| # | Claim (where) | Evidence | Status |
|---|---|---|---|
| 1 | "Your apps. Under your windows." (hero) | README + `configure_window`; not run | W |
| 2 | "Press Alt + Space" (hero, features) | `RegisterHotKey(MOD_ALT, VK_SPACE)` at `windows.rs:315`. Changeable hotkey not built | W |
| 3 | "type three letters" (hero) | Initials search in `search.rs` tests ("vsc"). Three is an example, not a guarantee | W. Say "a few letters" |
| 4 | "Pre-release · no download yet · for Windows" (nav, marker) | `gh release list` empty. No Windows version named | V. Repeated on the site; the copy deck says once (nav chip) |
| 5 | "Finds every app" (features) | Reads Start-menu shortcuts. Indic names, UWP and 150% DPI untested | U. Soften to "your Start-menu apps" |
| 6 | "Search by name, initials, letters in order, or what you want to do" (scene 01) | `search.rs`, `categorize.rs` | W |
| 7 | "what you want to do" is intent | Local rules table, not AI | V. Never write "AI" |
| 8 | "Apps you use often rank higher" | Ranking in `search.rs`; not run | W |
| 9 | "No web results" / "Matching runs on your PC" | No HTTP/socket/TLS crate in the 330-package Windows graph (audit at `b6fc684`) | V (static). Do not say "no network calls" until the runtime test passes |
| 10 | "Four layouts" (scene 02) | README/UI: Library, Shelves, Monolith, Ribbon | W |
| 11 | "Three icon styles" (scene 03) | README; glossy, glass, white | W |
| 12 | "Real icons from your Start menu" | Icon extraction in code; not run | W |
| 13 | "Eight widgets across two layouts" (scene 04) | Approved mockups; in-app status unknown | U. The captions already say "Sample data" |
| 14 | "Baked glass panes" | `ui/widgets.slint:7` uses baked panes, no `backdrop-blur` | V |
| 15 | "Sky follows your clock, not your city's sunrise" (scene 05) | `sky.rs` is clock-based | V. Two timers (60 s, 100 ms) exist, so avoid "no background activity" |
| 16 | "No browser engine / web results / account" (scene 06) | No webview crate in the graph; no login/account code found | V |
| 17 | "A native program, written in Rust" | Rust: V. "small" removed | **V (fixed 2026-12-31, Reviewer-checked)** |
| 18 | "The wallpaper is read once, at start-up" (replaced "nothing is blurred") | README; code-read, not measured | **W (fixed; Reviewer-checked)** |
| 19 | "No download yet; build it yourself: `cargo run --release`" | Repo builds per Dev 1; checksum placeholder says "shown when published" | V |
| 20 | "SmartScreen will probably warn about an unsigned app" | Plausible, never tested | U. Keep "probably" |
| 21 | Footer font credits: Bricolage Grotesque, Instrument Serif, Geist Mono (OFL) | **My error:** I compared against the app's fonts. The site loads exactly these three (v4 lines 190-193), so the footer is correct. Do not add Anton | **V (not a violation)** |
| 22 | Footer: "Licence: to be announced before release" | Honest placeholder. The Slint credit (About screen widget or site badge) depends on the CEO's A/B decision | Pending, correctly disclosed |
| 23 | Hero plate "Plate I · Shelves · illustration, not a capture"; "06:24 · dawn" | Demo state, labelled | V |

## Not claimed (keep it so)
No CPU/RAM/speed numbers. No Windows 10 claim. No "private/secure" absolute. No Download button. No "AI". No third-party URL beyond the GitHub repo (grep of index.html, css, js).

## Blocking the strongest privacy line
Runtime proof: `tara-network-test.ps1` needs a built exe. Until it passes, #9 stays "No web results", not "no network calls".
