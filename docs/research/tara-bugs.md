# Tara — live bug list

Reviewer 1 owns this. Ranked, live. App = Slint build `dev1/tara-foundation`
(read-only, fetched). Site = assembled Almanac in `work\tara-site` (my own copy).
Status: OPEN / FIXED / WONTFIX / NEEDS-BUILD. Last updated 2027-01-01 (RC2 gate + V-1/V-2/H-1; v011-fit `0a29341`/`8c4563a`/`03a4ac1` + dev1 `c9636b0`; checksums `958187c0` + followups dup).

Severity: **Blocker** (ship-stopper) · **High** (must fix before done) ·
**Medium** (should fix) · **Low/nit**.

> Harness/method: static code read for the app; headless Chromium (the installed
> playwright) + axe for the site, served from my own copy. GUI render of the app
> and Slint theming are **NEEDS-BUILD** — not seen here.
>
> **Lesson (f79e939 Seg regression):** a source-only **PASS** on a *structural
> layout change* (re-wrapping an element in new layouts) can miss a real visual
> regression — f79e939's Seg re-wrap passed on source but widened every row and
> overflowed the 360px panel; only the build shot showed it. I **did** flag it
> NEEDS-BUILD and it was caught, but the takeaway is firm: for any change that
> alters element nesting / layout containers, treat "PASS (source)" as
> **provisional** and do not consider the row clear until a build shot confirms
> it. Close such rows on pixels (view the shot myself), not on source alone.

---

## NEEDS-BUILD — real-build hand-check list (for v0.1.1, compiled 2027-01-01)

Everything I gated is **source-only** unless a shot confirmed it. These must be checked on a real Windows build before v0.1.1 ships:

1. **Compile** the merged v011-fit tree (Rust + Slint): 9-kind reorder, merges, LookSeg, all the scroll clips. Not run here.
2. **Wheel-scroll propagation** (Library `2b14028`, Shelves `c057653`, Monolith `cca40b2`): confirm the mouse wheel reaches the background scroll TouchArea **while the pointer is over a tile's own click area** — unprovable from source.
3. **Library scroll** (`2b14028`/`8820fcc`): the 12 Library FAILs Dev 3 found are gone — rows scroll, none drop, at the failing heights/scales.
4. **Shelves fallback** (`4b6b5c02`, `sh` fix `cd91565`): below 936px Shelves renders with the Library rule cleanly (no column overlap), and the fallback search bar is 52px.
5. **Shelves scroll** (`c057653`): two columns scroll together, stride 122, open-folder origin correct.
6. **Monolith scroll** (`cca40b2`): **blocked on the label-cut HOLD fix + re-shoot** (see the HOLD row); then confirm both scrolls + category-switch reset.
7. **Geist Mono 700 matching** (`b2024c5`, `cb6a74d`): digits + hub numeral actually render at weight 700 (not a fallback) — spec §8/line 66.
8. **Look palettes** (`2163931`/`9e0206b`/`f79e939`/look-system drops): Ember/Terminal/Midnight/Forest glass, flap board, Month paper/ink, per-look digits render; **Dawn pixel-identical** to v0.1.0 in a real build.
9. **csage widget** (`c48d0394`): renders (kind 8 → CsageWidget), calm empty state (`cs-found=false`), and reorders; OFF widget dims both arrows.
10. **a11y tree** (`cd91565`): ArrowBtn `accessible-label`/`role`/`enabled` ("Move up"/"Move down") actually reach the screen reader.
11. **Version 0.1.1** (`df0d011`): About shows 0.1.1 (`CARGO_PKG_VERSION`).
12. **Hand network test** (optional, makes "sends nothing over the network" bulletproof; the runtime net capture was waived for 0.1.0): capture on a run — zero outbound connections.
13. **Installer** (release path): builds, unsigned SmartScreen warning as documented, published `SHA256SUMS.txt` matches the gated artifacts.

**Already confirmed on a shot (not pending):** Seg-overflow fix / Theme picker two-row + "Dawn Fixed" fit (`seg-fixed-1366x768.png`); Monolith category-list scroll (`mono-scroll-800x520.png`, minus the label-cut).

---

## CURRENT RC2 STATUS (2027-01-01) — app pre-release

**GO (v0.1.0 pre-release) — gated sha `ce391b48` (`dev2/tara-rc3-layout`).** Supersedes 544845a9 (V-2 clipped Quit). ce391b48 passes my **source + binary + health** re-gate: layout-only diff (README H-1 + app.slint ScrollView), hashes = SHA256SUMS, P-3/R-1 About text compiled in, 60s E2E clean (no panic/socket/idle-write).

**V-1/V-2 reachability — how it was verified (read this):** proven by **source + arithmetic**, which I verified independently from `ce391b48:ui/app.slint` (not a relay). The Look panel card is `height: min(712px, root.height-104px)` at `y=88` → bottom `= H-16`; the About card is `min(640px, root.height-60px)`, centered → `30 .. H-30`. The settings rows / About body sit in a `ScrollView { vertical-stretch: 1 }` (Slint min-height 0, absorbs overflow); **Back to desktop / Quit Tara (:1349-50) and Done (:1397) are siblings AFTER the ScrollView = pinned inside the card.** So at logical H=614/720/768 the action rows are inside the window by construction (614: panel 88..598, About 30..584 — both <614). Dev 3's independent arithmetic agrees.
**Disclosed residual (name it in the release notes):** there is **no empirical window-scoped pixel shot at short heights** — PrintWindow returns black on Slint's resized D3D surface and a screen-grab is unsafe (captures the CEO's other windows). Reachability therefore rests on verified source+arithmetic + a full-screen PrintWindow shot (`shots/real-rc2/panel-rc3-pinned.png`, Tara's own pixels), **not** a resized-window capture. **Require a window-scoped short-height capture (Dev 2 `TARA_WINDOW` QA build) before any STABLE (non-pre-release) promotion.** Acceptable for v0.1.0 pre-release on the same basis the CEO waived conditions (a)/(b).

Now cleared:

| ID | Sev | What | Surface | State |
|----|-----|------|---------|-------|
| **V-2** | ~~BLOCKER~~ **FIXED @ce391b48** | Look/TARA panel clipped Quit/Back (fixed 712px card, no ScrollView) — confirmed by Dev 3 on real RC2. **Fixed:** card now `min(712px, H-104px)`, settings in a ScrollView, Back/Quit pinned outside → reachable at 614/720/768 by construction. | app.slint (exe) | **FIXED** (source+arithmetic verified; resized-pixel shot is the disclosed residual above) |
| **V-1** | ~~Med~~ **FIXED @ce391b48** | About Done clipped under ~700 logical px (fixed 640px card). **Fixed:** card `min(640px, H-60px)`, body in a ScrollView, Done pinned → reachable at all three heights. | app.slint (exe) | **FIXED** (same basis as V-2) |
| **H-1** | ~~Med~~ **FIXED @ce391b48** | README claimed "Firefox-family browser runs search through its own engine" — unreachable in RC2 (no picker; always DuckDuckGo). | README (doc only) | **FIXED** — clause dropped → "a web search for your text on DuckDuckGo" |

**CEO/manual ship-time conditions (not code bugs):** (a) ~~used+blocked network run on the final exe~~ — **WAIVED for v0.1.0 by CEO (relayed via Manager 2027-01-01); state plainly in release notes (no hand-run network test)**; (b) ~~Win11 installer QA on TaraSetup.exe~~ — **WAIVED for v0.1.0 by CEO (relayed); state plainly (no clean-machine installer test)**; (c) **STILL REQUIRED** — the tag goes on `ce391b48` and the Releases page lists the exact **published SHA256SUMS**.

**Off the RC2 path:** **W-1** (Med) — **FIXED & CLOSED @ `dev2/csage-slot-labels 1ee0e7d`** (csage.rs-only, +4/-6): the email read is gone; `account()` labels by `alias` else `"account {number}"`; the `Account` struct has **no email field** (nothing downstream can show it); no organizationUuid/org/uuid read anywhere; a test asserts the fixture email is ignored. dev1/tara-foundation csage was already clean. Details + full gate log below.

---

## About v0.1.1 restructure GATE — `dev2/tara-about-v011 @ 4c402a6` (supersedes 69c059b) — **PASS** 2027-01-01

**`4c402a6` supersedes `69c059b`** — adds the Designer's 3 accepted fixes on top,
delta `69c059b..4c402a6` is **ui/app.slint-only (+25/-12)**, **no QA hooks**
(`TARA_WINDOW`/`TARA_OPEN` = 0; Dev 2 confirms they were throwaway capture edits,
reverted before push): (1) new `Bullet` component = hanging-indent bullets (dot in
a 14px gutter, text its own column) — the 8 reads/saves bullets moved from
`Text "•  …"` to `Bullet { text: "…" }`, **every privacy string byte-identical to
69c059b** (just the manual "•  " prefix folded into the component) → NO wording
change; (2) 14px scrollbar gutter (`visible-width - 14px`) so the bar never covers
text; (3) scroll-fade recoloured to the card colour (`#30435a`) and inset 14px.
All presentational; Done pill + ScrollView nesting untouched (**V-1 preserved**);
no new claims / banned words / PII. The gate below (content accuracy, P-3/R-1,
H-1, kit-B, D-1 clarification) carries over unchanged — same strings.

**Build note (Dev 2):** the branch built clean (release, exit 0) and a PrintWindow
shot shows all four sections rendering, so the strings compiled in on that local
build — partially discharges NEEDS-BUILD for this branch. **The authoritative grep
still belongs on the staged 0.1.1 release exe** (whoever cuts it), since that is the
binary users get. D-1 confirmed still N/A here (csage.rs/look.rs absent).

---

## About v0.1.1 restructure GATE — `69c059b` (superseded by 4c402a6) — PASS 2027-01-01

For a FUTURE 0.1.1 (descends from ce391b48; not in the published v0.1.0 binary).
Diff is **ui/app.slint-only** (64 lines); **no QA hooks** (`TARA_WINDOW`/`TARA_OPEN`
absent from src/ + ui/). Restructured About = **What Tara reads / saves / When Tara
reaches out / Licences**, body in a `ScrollView` with **Done pinned outside it**
(V-1 fix preserved — Done a sibling after the scroll container).

**Accurate to THIS build's config.rs + honest:**
- Reads (5 bullets) match code: Start-menu apps, wallpaper-once, usage (Windows
  records + Tara counts), Now-playing song/artist ("Tara still reads them" — honest),
  System battery/drives/space. ✓
- Saves: "settings file: layout and look choices, counts and last-opened times,
  groups/hidden/favourites, and what you type into widgets (countdown name/date)" =
  the P-3/R-1 set ✓; "start-up entry… if you turn on Start with Windows" ✓;
  **"Song/battery/drive/wallpaper stay in memory, not saved or sent"** — "memory
  only" correctly scoped to the READS (the P-3 fix). ✓
- Reaches out: "no networking code… DuckDuckGo search… your browser does the
  networking" — **H-1 held** (no Firefox own-engine claim), no banned words, no PII. ✓
- Licences: MIT + Slint royalty-free + `AboutSlint` badge + OFL fonts (kit B). ✓

**D-1 clarification (IMPORTANT — Manager's framing doesn't apply here):** this build
has **no csage and no look picker** (`src/csage.rs`, `src/look.rs` ABSENT; no
`csage_labels`/`look` config fields). The About correctly **does NOT name csage
labels**, and **must not** — naming them would disclose saves this build never
makes. The phrase "your layout and **look choices**" means the visual Look-panel
settings (icons/motion/background/focus/clock) that config.rs **does** persist, NOT
a theme picker. **D-1 (name typed csage labels + theme) stays a MERGE-TIME gate for
when dev1's csage+look land on a ship branch — not for this ship-path About.**

**Caveat:** NEEDS-BUILD — render + that the restructured strings compile into the
0.1.1 exe (grep the exe when staged), same as any About change. PASS on source.

---

## POLISH-SPEC GATE — `docs/upgrade/design/tara/v3/polish-spec.md` (docs/upgrade-notes) — **PASS (proposal) w/ 4 changes** 2027-01-01

Design proposal for v0.1.1/v0.2 (Dev 2 layout/type §2-5, Dev 1 looks §6). Honest:
"a proposal, nothing built or run, no screenshot of anyone's desktop." Privacy/claims
clean — **no new OS reads** beyond the wallpaper file's mtime (within the already-
disclosed wallpaper read), **explicit "no WM_DISPLAYCHANGE/WM_DPICHANGED, no timer,
no polling, no watcher"** (§5.2, §9), no network, no new persisted config beyond the
existing keys. Source facts spot-checked: **F9 (Dawn dynamic = #ffffff / #ffffffcc /
#ff3d12 / #59d0ff) matches my own independent `apply_look` read exactly**, and I
**recomputed every §2.4 contrast value independently — all match** (confirms the
method). 4 changes to attach:

1. **a11y — HARD CONDITION before anything derived ships.** Proposed **accent-small
   `#ff8a6a` = 4.38 on the estimated card-top `#30435a`, BELOW the 4.5 small-text AA
   floor** (passes 5.51 only at the darker bottom stop). If accent-small is used for
   small text/links, it must clear 4.5 at the **lightest** stop on **real pixels** —
   darken the card top or lighten accent-small. Proposed graphic accent `#ff4a2e`
   clears 3:1 by only **3.02** on the estimated top (razor-thin on an estimate) —
   verify on real pixels; lighten if it dips under 3. (Spec's own "open decision 1";
   I'm setting the bar: do not ship accent-small for small text until ≥4.5 on the real top.)
2. **Layout math — reconcile §4.6 1366×175% row:** the §4.2 formula
   `cols=clamp(floor((avail+gap)/(tile_min+gap)),2,4)` yields **3** for avail=539
   (floor(563/184)=3), but the text claims **2** ("3 would need 552"; 3 cols actually
   need 3·160+2·24=528). Reconcile formula vs worked example before building. Minor —
   spec flags all §4.6 as unverified hand-math targets.
3. **Disclosure accuracy (privacy):** §5.2/§5.3 re-measure + frost rebuild **on reveal**
   change the wallpaper read from "once, at start-up" to "re-checked when Tara comes to
   front." Still in-memory/local/not sent (no leak), but if built, the About/README
   "wallpaper read once at start-up" wording must update to stay accurate (P-3/R-1
   discipline). Reading the wallpaper mtime is within the already-disclosed wallpaper read.
4. **Dev 1/Dev 2 collision boundary:** `widgets.slint` is edited by **both** — Dev 2
   for type sizes (§2.3) and Dev 1 for accent tokens (§6.4, lines 865/1488/1689/1692/
   1764/1804); `app.slint` similarly (Dev 2 layout vs Dev 1 look hints). Sequence the two
   passes (one-commit-per-widget as §6.3c says) or they conflict. Otherwise the split is clean.

VERDICT: PASS as a proposal; build work must meet change 1 (a11y) and honour change 3
(disclosure) before shipping. §8 honestly lists what needs a real capture. No PII.

**REVISION `3b73baf` — all 4 changes RESOLVED, re-verified (PASS):**
1. a11y: accent-small `#ff8a6a`(4.38)→**`#ff9e7a`** — I recomputed **5.02 on card-top**
   (≥4.5 ✓, matches spec's 5.01) and 6.31 on bottom. Graphic `#ff4a2e` still 3.02
   (razor-thin on an estimate) but the spec now states it + gives fallback **`#ff5236`
   = 3.14** (I confirmed) with a real-pixel re-check required — acceptable.
2. §4.6 math: 1366×175% now "3, 164" and 150% "2, 188" — formula and worked examples
   agree (I checked: 175% avail 539→cols 3→card 164≥160; 150% avail 399→cols 2→card 188),
   with an explicit "corrected after review" note. ✓
3. Disclosure: new **§5.2b** gives exact replacement wording ("reads your wallpaper
   when it starts and again each time you open it… does not watch while hidden… does
   not send it anywhere") — accurate to 5.2/5.3. ✓
4. Collision: new **§10 build order** sequences the shared files (Dev 2 app.slint →
   Dev 1 widgets.slint colours per widget → Dev 2 widgets.slint type/spacing). ✓
Standing caveat (spec's own): verify the graphic accent on real pixels, use `#ff5236`
if 3.02 dips under 3. Still a proposal — §8 captures remain outstanding.

---

## v0.1.1-fit GATE — `dev2/tara-v011-fit @ 8820fcc` (auto-fit Library cols) — **PASS (source)** 2027-01-01

app.slint-only (+16/-6); no new reads/network/claims/QA-hooks. **Formula matches
polish-spec §4.2 line-by-line:** `lib-m=clamp(W*0.04,24,100)`, `avail=min(1080,
W-2m-rail)`, `cols=clamp(floor((avail+gap)/(tile_min+gap)),2,4)`, `tile_w=(avail-
gap*(cols-1))/cols`, `lib_x=m+(W-2m-rail-avail)/2`, grid loop steps by `lib-cols`
(was hardcoded 4). Spot-checked 1920×150% → 4 cols / 166 px (= spec table). Replaces
the old fixed-4 that collapsed tiles to ~17 px at 1366×768/175%.
**Deferrals (Dev 2-disclosed, correct for a staged pass):** §5.1 whole-px rounding
of m/tile-w/lib-x (Slint renders sub-pixel — noted, not fought); rail drop-to-S/hide
and scroll/Shelves fallback are later commits. **Caveat:** until the rail-drop commit
lands, at narrow widths beside a full rail (e.g. 1366×175%, avail 279 < 344) `cols`
clamps to 2 and tiles dip to ~127 px — below the 160 floor, but far better than 17 px.
Expected-incomplete; the spec's 252-px result there needs the deferred rail-drop.
NEEDS-BUILD visual. v0.1.1 track.

---

## v0.1.1-fit GATE — `dev2/tara-v011-fit @ f7f94ab` — **PASS (source)** 2027-01-01

Widget up/down reorder in Settings (v0.1.1 track; v0.1.0 already shipped). Diff =
config.rs + main.rs + app.slint + README only; **no QA hooks, no network**
(TcpStream/UdpSocket/std::net/reqwest = 0).
- **`Config::move_widget(kind, delta)`** — pure helper reordering the **existing**
  persisted `widgets_list` (NO new config field); no-op at the ends / unknown kind;
  unit test covers reorder + both clamps + unknown (4/4). `on_move_widget` →
  `widget_kind_name` → move → save-if-moved → rebuild. Clean.
- **Disclosure = net honesty GAIN, accurate vs config.rs:** About now reads "…your
  groups, hidden apps and favourites, **the order you arrange your widgets in**, and
  what you type into widgets…"; README adds "**which widgets are on, their sizes, and
  the order you arrange them in**". `widgets_list` persists kind+size+order → wording
  exact. (Branch carries the restructured about-v011 About — already PASSed.)
- Merge of main (958187c as 7a76c6c) clean; diff confined to the 4 files, **no
  layout-matrix drift** (62/30/36 untouched).
- **UX nuance (non-blocking):** the ↑/↓ reorder the on-screen stack but the Settings
  list stays kind-ordered → no in-panel feedback; acceptable for the smallest version
  (Manager's note), revisit with free-drag later. NEEDS-BUILD visual.

---

## CI BUILD GATE — v0.1.0 tag (ce391b48) — **GO (pre-release)** 2027-01-01

CI build job SUCCESS; release job FAILED before publishing (empty `SHA256SUMS.txt`
from `Get-ChildItem -File -Exclude` with no path → verify step failed; **nothing
published**). Tag `v0.1.0` intact. Dev 2 staged the CI-built files +
self-generated SHA256SUMS at `work\tara-artifacts\ci-v0.1.0\`. My post-CI gate on
the **CI-built** `tara.exe` (the user-facing binary — NOT my locally-staged
ce391b48, which is non-reproducibly different and expected to differ):

1. **Tag `v0.1.0` == `ce391b48`** — independent `git rev-parse v0.1.0^{commit}` =
   `ce391b4889c9…0bc5be`. ✓ (the integrity link)
2. **`sha256sum -c`** → tara.exe OK, TaraSetup.exe OK. ✓ (tara.exe
   `4ed4cf1d…39661c` 25,410,560 B; TaraSetup.exe `4e0628e0…b440f9` 10,703,520 B)
3. Sizes plausible (~25.4 MB exe / ~10.7 MB setup). ✓
4. **4 P-3/R-1 About phrases all present** in the CI exe (grep -a, 1 each). ✓
5. **No dev1 leak** — Ember/csage/"Claude usage" = 0; the one "Terminal" hit is
   benign ("Windows Terminal" icon-colour seed + a categorize keyword). ✓
6. **60 s E2E on the CI exe** (isolated config): alive = no panic, no sockets,
   nothing written on idle; CEO config untouched. ✓

**VERDICT: GO to publish `ci-v0.1.0\` on the existing tag as a pre-release.**
Conditions: release carries exactly this SHA256SUMS.txt on tag ce391b48; Dev 2
re-downloads the published assets and re-compares; release notes state the 3
disclosed-unverified items (no hand-run network test, no clean-machine installer
test, no resized-window pixel capture — STABLE-gate). The STABLE reachability
capture is assessed separately and does NOT block this pre-release.

**PUBLISHED & VERIFIED (2027-01-01T08:15Z) — `v0.1.0` pre-release is LIVE.** Public
release page read clean: `isPrerelease:true`, not draft, tag `v0.1.0`→`ce391b48`;
3 assets with GitHub-reported digests = my gated hashes (tara.exe `4ed4cf1d…`,
TaraSetup.exe `4e0628e0…`, SHA256SUMS.txt 155 B); Dev 2's re-download `sha256sum -c`
passes. Notes honest — 3 disclosed-unverified lines present; "no networking code";
DuckDuckGo-only (H-1 held); privacy reads match code; MB sizes accurate; no
overclaims. Licence section kit-B correct; THIRD-PARTY-LICENSES.txt at the released
commit clean (no stale CEO/pending banner); `origin/main` force-updated to
`ce391b48` so the public `/main/` licence link matches the release. **One
non-blocking note:** the notes' config.json line is a true *summary* ("Settings and
those counts"), not the full About enumeration — no falsehood, tighten later for
parity. (**Correction:** my earlier "force-push to main" flag was a FALSE ALARM from
a stale local `origin/main` tracking ref — verified `2332c2e` is an ancestor of
`ce391b48`, so main was a genuine **fast-forward** (API PATCH force=false, PR #4),
no history rewrite. main is now fast-forwarded again to `958187c` (the reviewed
checksums fix); tag `v0.1.0` stays on `ce391b48`. No standing-rule issue.)

**Checksums-fix review — `dev2/tara-release-checksums @ 958187c` — PASS:** correct
root cause (`-Exclude` with no `-Path`/`-Recurse` matched nothing → empty file),
`@(Get-ChildItem -File | Where-Object Name -ne 'SHA256SUMS.txt')` fix, and the
`if ($lines.Count -lt 2) { Write-Error; exit 1 }` fail-loud guard is exactly what
would have caught the empty SHA256SUMS. Actions still SHA-pinned; no regression.
Safe to merge so the next release run self-checks.

**Remaining (does NOT affect the live pre-release):** the STABLE-promotion gate —
a window-scoped reachability capture at 720/614 on the SHIP exe (Dev 2's QA-build
PrintWindow shots cover 1366×768 + 1440×900 on `dev2/tara-rc3-qa`, which is not on
the remote from here; app.slint-parity-to-ship not yet confirmed by me). Track for
a STABLE (non-pre-release) promotion, not for v0.1.0.

---

## V0.1.0 SHIP-SCOPE RECONCILIATION (gated sha `ce391b48`) — 2027-01-01

Sorted every open entry by whether it touches the shipped binary. Verified against
`ce391b48:` source directly.

**Gates v0.1.0 — all cleared:** V-1/V-2/H-1 FIXED; P-3/R-1 closed; hashes/source/
no-networking/health all PASS. Remaining hard gate = condition (c) (tag on
ce391b48 + published SHA256SUMS), verifiable once CI publishes. Dev 3 reachability
re-confirmed.

**POST-CI CHECK METHOD (corrected — the CI tag build is non-reproducible):** the
CI-built binary will **not** be byte-identical to my locally-staged `ce391b48`
artifacts (different machine/env), so a mismatch vs `50a2b95c…`/`fdf05743…` is
**expected, not a failure** (hash pins only the artifact it was computed on). The
real post-CI gate on the **CI-built** `tara.exe` (the one users get) is: (1) tag
`v0.1.0` commit **== `ce391b48`** (the gated sha — the critical integrity link);
(2) each published asset's hash **== the published `SHA256SUMS.txt`** (internal
consistency); (3) asset sizes plausible (~25 MB exe, ~10-11 MB setup); (4) re-run
the 60 s startup/socket/idle-write E2E on the CI exe; (5) `grep -a` the 4 P-3/R-1
About phrases in the CI exe. Do NOT run TaraSetup on the CEO machine (ARP rule).

**In the ship sha, NEEDS-BUILD (apply to the shipped Dawn default; non-blocking for
a pre-release, verify on the built exe):**
- A-1/A-2/A-3 — fixes **present in `ce391b48` source** (Most-used icons 36px+`clip:true`;
  `TimeRoll` single `{mm}:{ss}` in Geist Mono, widgets.slint:227/239; day-arc end-pin
  `i==0`/`i==4`, :726-727). Visual confirm rides Dev 3's shots.
- Light mode, 125%/150% scale render, Indic (Kannada/Devanagari/…) fallback (tofu),
  Bricolage family-name match — all NEEDS-BUILD on the Dawn default.

**OPEN but OUT OF SCOPE for v0.1.0 — confirmed ABSENT from `ce391b48`** (`src/look.rs`,
`src/csage.rs`, and all Ember/Terminal/`set-look`/Theme-picker markers in `app.slint`
grep empty):
- Looks picker / Ember / Terminal / 10-looks (S17 "not yet shot" looks), and the whole
  dev1 look-system queue below — **dev1/tara-foundation only, not shipping in v0.1.0.**
- csage widget + **W-1** (email local-part) + **D-1** (new-field disclosure) — csage is
  not in the ship sha.
- **A-4 / A-5** (Low cosmetic: S-widget left-pack, folder-icon centring) — the dev1 fix
  (`d187209`) is **not** an ancestor of `ce391b48`, so they persist as **known-Low** in
  v0.1.0. A-4 only shows if the user turns widgets on (host off by default, `config.rs`).
  Non-blocking for a pre-release; lands when dev1 merges.

**Site track (separate from the app pre-release; the app ships regardless):** SV-1…SV-10
(wide-viewport layout, **FAIL**, Dev 3/Designer), S-1 licence-copy, S-3 (no-JS loader),
S-5 (mobile LCP, watch). **L-1:** kit B decided; the **app** About (in `ce391b48`) carries
AboutSlint + MIT + Slint royalty-free (verified) — the residual is the **site/settings**
"to be announced" copy, which is a site-track item (and the site is FAIL pending the SV-*
fixes anyway). L-1 does **not** gate the app binary.

---

## DEV1 LOOK-SYSTEM QUEUE (off the RC2/RC3 ship path) — all source PASS

Checked `dev1/tara-foundation` (read-only, fetched). All renderer-unverified
(no GUI here — Ember/Terminal glass + text need Dev 3's harness); **Dawn stays
RC2 pixel-identical, verified at every link**, so none of this touches the shipped
v0.1.0 default.

| Commit | What | Verdict |
|--------|------|---------|
| `1f2a559` | csage per-slot label editor | **PASS** — email never read; slot-keyed; label trimmed + capped 40; empty clears; positive-slot guard (`main.rs` on_cs_set_label). |
| `1628da2` | Dawn/Ember/Terminal token module + AA proof (not wired) | **PASS** — I recomputed WCAG 2.x independently (own impl): all three looks pass text/text-2/dim ≥4.5 over g1 and in-cell, accent-small ≥4.5, accent-graphic ≥3, on-accent ≥4.5. `inactive` AA-exempt by design. |
| `0b294b3` | wire the Look picker | **PASS** — Dawn `!fixed`: `Theme.text→Look.text`=pure white, `Theme.muted→Look.text-2`=#ffffffcc (= RC2), FrostPane `!fixed` branch = RC2 material. New config field `look` (default "dawn"). |
| `ba0382f` | accents + panel radius follow the look | **PASS** — Dawn `!fixed`: Rust sets accent `#ff3d12`, focus `#59d0ff` (= RC2); panel-radius unused while dynamic. |
| `05d066b` | per-look cell radius | **PASS** — every cell radius gated `Look.fixed ? cell-radius : <RC2 value>`; Dawn keeps 19/12/8. |
| `0bf6773` | Geist Mono for all time/countdown digits (Designer ruling) | **PASS (source)** — `widgets.slint` only (+8/-5): `Digit` font-family `"Geist"→"Geist Mono"` (font **size unchanged** `ch*0.82`), day-arc cells `0.48→0.52·dch` (widen, don't shrink). No src/config/string change. Geist Mono is bundled + already used by TimeRoll → no tofu risk. NEEDS-BUILD: visual confirm 0.52·dch clears the Mono advance at 36/40px without clipping. Off the RC2 ship path. |
| `c20937a` | prepare Midnight + Forest (data-only) | **PASS (source)** — `look.rs` only (+62), data-only: added to `LOOKS` (3→5) so the AA test covers them, **NOT** in `by_name`/`name_of`/picker (not selectable → no config/About impact). **Values match `looks-data.js` verbatim** (every Midnight/Forest token checked: glass, rim/edge/bloom, text/text-2/dim/inactive, accent/accent-small/on-accent, radii, glow). **AA independently recomputed — both pass all pairs** (text/text-2/dim over g1 & in-cell ≥4.5, accent-small ≥4.5, accent-gfx ≥3, on-accent ≥4.5; Midnight acc-gfx 5.79 / Forest 6.62). No host-stack/claims/PII/QA-hooks. Paper (light) correctly deferred (light path is a stub). Off RC2 path. |
| `34279fd` | add "Dawn Fixed" look | **PASS (source)** — `look.rs`+`app.slint` only (no config.rs: `look` field already exists, `"dawn-fixed"` is a new value). `by_name("dawn-fixed")→(1,&DAWN,true)` = **Dawn's exact palette as flat glass, no new colours → Dawn's AA proof holds** (recomputed; `every_look_meets_aa` covers DAWN). New round-trip test asserts `name_of↔by_name` for all 4 slots + dawn-fixed fixed + shares DAWN + unknown→dynamic Dawn. Slint Seg `["Dawn","Dawn Fixed","Ember","Terminal"]` (0-3) == `name_of` mapping. No host-stack change, no claims/PII, no QA hooks. NEEDS-BUILD: flat-glass Dawn render. D-1 merge-note still applies (look choice disclosed via "look choices"). Off the RC2 ship path. |

**D-1 (merge-time requirement, not a bug in these commits):** dev1 adds two new
persisted config.json fields — `csage_labels` (your **typed** per-account labels)
and `look` (your chosen theme) — plus the `csage_hide_names` bool. When dev1
merges to a ship branch, the About "what Tara saves" list **must** name the typed
labels and the theme choice, or it reintroduces the R-1/P-3 under-disclosure class.
Flag to the merger (Dev 2/Manager). The dev1 branch's own About predates the R-1
final wording, so I don't fault the commits — it's a merge-gate.

---

## FINAL SITE VERDICT: **WITHDRAWN — FAIL pending wide-viewport fixes**

**My earlier PASS was wrong.** I gated only at 1440 + 390 with axe/console, which
cannot see layout defects, and I never tested ≥1920 px. On the CEO's ~2555 px
screen (screenshot `…/b9d1843a-…/images/7.png`) the site has visible layout
defects (SV-1…SV-7 below, incl. element overlaps). a11y/contrast/honesty findings
still hold, but the site is **NOT ship-ready** until the placement/layout is fixed
and I re-gate. **CEO order: "fix placement of every element"** — full placement
audit (acceptance S15) at 390/768/1280/1440/1920/2560/3440 at every scroll
position, gated against Dev 3's automated overlap/overflow report + my spot checks.

| # | Sev | Defect | Repro | Owner |
|---|-----|--------|-------|-------|
| SV-1 | High | **Empty right strip on wide screens** — the header spans full width but the body content caps at ~1960 px and is left-aligned, leaving ~600 px of dead cream on the right at 2555 px. No centering / max-width handling for wide viewports. | View at ≥1920 px | Dev 3 / Designer |
| SV-2 | High | **Scrollbars inside every widget iframe** — each demo widget shows a vertical scrollbar (iframe content overflows its frame; `overflow:auto`). Looks broken. | Any width; obvious at 2555 | Dev 3 / Designer |
| SV-3 | Medium | **Plate frame overflow** — widget iframes are taller than their frames inside the dark plate panel (the cause of SV-2). | ≥1920 px | Dev 3 / Designer |
| SV-4 | Medium | **Time-of-day mismatch** — the slider reads "12:48 · DAY" while the clock widget shows "06:24 DAWN" in the same view; the control doesn't drive the widgets consistently (or initial states disagree). | Load Features scene | Dev 3 / Designer |
| SV-5 | Medium | **Empty black block under the ticker** — a large dead black band below the marquee at the bottom of the Features scene. | ≥1920 px | Dev 3 / Designer |
| SV-6 | High | **Download "№ 0001 / RELEASE." cream ticket overlaps the Look panel of the desk demo** (CEO shot). Two elements collide. | Download section, wide screens | Dev 3 / Designer |
| SV-7 | Medium | **Look-panel segmented controls: the selected segment fills edge-to-edge and the "Mono" label is clipped.** | Look panel in the desk demo | Dev 3 / Designer |
| SV-8 | Medium (triage) | **Desk code-pane content 2261 px clamped to 1280** (every width) — `main.rs` code window wider than its frame. Designer to say: intended fixed-size art, or is code text cut? | Dev 3 audit | Designer |
| SV-9 | Low-Med | **Hero top-meta row overflows** — content 1498>1440 (at 1440), 1440>1280 (at 1280). The "Almanac № 0.1 · Windows … P.1" row is a hair wider than the viewport → horizontal overflow. | 1280/1440 | Designer |
| SV-10 | Low | **Mobile figure overflows** at 390/768 only: `sp-glass/sp-frost/sp-mono` (~740>719), `qticket` (395>379), `#widDesk` (760>354) overflow their parents. | 390/768 | Designer |

**Dev 3's automated layout audit** (`docs/upgrade/design/tara/shots/layout/`,
`layout-check.mjs`, 7 widths × 5 scroll steps) is **accepted as the S15 report
baseline.** Method sound; false-positive filtering (ancestor-clipped marquees,
off-canvas decor, GSAP pin-spacer 16k-px trailing gap) is defensible. It
**confirms SV-2/SV-3** (every widget iframe is **+8 px** content vs box → inner
scrollbar; one fixed chrome/padding offset, not per-widget) and surfaces SV-8–10.
**Auto-report blind spots (honest, noted by Dev 3 + confirmed by me):** the
overlap check is **in-flow only**, so **SV-6/SV-7 (positioned-element overlaps)
are NOT auto-detected** — must be confirmed manually on the fix; and check (e)
page-level `rightGap` reads 0 because the full-width ticker spans the viewport, so
**SV-1's dead strip (inside the plate band) isn't auto-caught** either. My own
spot check of `full-2560.png` confirms SV-1 and **SV-5 is severe** (large dead
black voids below the "Press/Type" and "Wallpaper" sections, not a single band).
**Site still FAILS S15** — this report is the baseline to re-gate against, not a pass.

Previously-logged site items still open: S-3 (no-JS loader, Low), S-5 (mobile LCP
~2.7 s, Low). S-1/S-2 (a11y/perf) remain FIXED — SV-* are separate layout bugs.

**L-1 | Medium (licence consistency / honesty) | OPEN — reconcile before ship.**
The repo `LICENSE` is **MIT** ("MIT License, Copyright (c) 2026 Mithun Sidhaarth
A M") and the installer presents an **MIT licence page** (`tara.iss`
`LicenseFile=..\LICENSE`), but the **site footer and `settings.html` both say
"Licence to be announced before release."** These contradict — you can't ship an
MIT `LICENSE` + MIT installer page while telling users the licence is undecided.
Reconcile: (a) if the own-code licence IS MIT, update the site + settings copy to
say so; and if the choice is kit B (MIT + Slint royalty-free), point the
installer `LicenseFile` at the **combined** `installer-licence-page.txt` (which
includes the Slint royalty-free notice), not bare `LICENSE`, and meet Slint §2
(AboutSlint widget + download badge). (b) if truly undecided, the installer
should not present a definitive MIT page yet. Verified on `dev2/tara-integration
@ 6b46502`. Not a merge blocker; a pre-ship gate. **Owner/plan:** Dev 2 has
escalated the licence choice to the CEO/Manager and will wire the chosen kit AND
reconcile the site/settings copy + `Cargo.toml` `license` field in one pass once
the CEO answers (kits A=GPL-3.0, B=MIT+Slint royalty-free staged on
`feat/tara-installer-spike`). Reviewer caveat: the default `LicenseFile=..\LICENSE`
means the installer **currently presents a fixed MIT page**, so no pre-decision
build should reach a release channel until the kit is wired (or `LicenseFile` is
nulled until decided). **STATUS 2026-12-31: kit B — CEO-confirmed (relayed via Manager).** The Manager
relays that the **CEO confirmed licence option B directly** (MIT for Tara's own code
+ Slint Royalty-free with the AboutSlint screen + "Made with Slint" credit); the
site/settings "to be announced" copy is replaced with that; Dev 2 wires it and
removes the stale `THIRD-PARTY-LICENSES` "CEO DECISION" banner (audit #9).
**Provenance note (honesty):** this confirmation reached me through the Manager
relay, not in the CEO's own channel to this session; recorded as the decision of
record, with the chain noted. Supersedes the earlier "Manager-directed /
may switch to A" status — B is now decided. Wiring under kit B (acceptance S20): **Dev 2** does the
installer (combined MIT+Slint page, `LicenseFile` off bare `LICENSE`), `Cargo.toml`
`license`, AND the in-app `AboutSlint` (Dev 1 silent); **Dev 3** adds the "Made with
Slint" badge on the download page (`data-slint-badge` on). **Mandatory because RC1
is a PUBLIC release.** **Release HOLD:** no public release until (1) my RC1 verdict
[DONE — PASS], (2) the AboutSlint screen + badge + combined licence page are wired
and I re-gate them against S20, and (3) the networking-claim wording is in. **Pre-
release networking wording (Manager-directed):** only "Tara has no networking code"
— backed by the CI source denylist (`std::net`/`TcpStream`/`UdpSocket`/net crates
rejected) + my code review + the idle socket watch; the used+blocked run claim is
NOT made until the CEO's hand-run is done. Honest, with the standing caveat that the
denylist is a tripwire (raw ws2_32 FFI stays a code-review matter), not a formal
audit.

## Site — issue table

| # | Sev | Area | Defect | Repro | Owner | Status |
|---|-----|------|--------|-------|-------|--------|
| S-1 | Medium | a11y | **Heading-order violation** — `#fdesk` Look-panel `<h4>` stayed in the heading tree because `scenes.js` mounted it bypassing the `desk.js:43` `role="presentation"` neutralizer. | — | Designer | **FIXED & VERIFIED.** Designer added the `role="presentation"` neutralizer to the `#fdesk` mount in `scenes.js` (after the `tabIndex=-1` line). My independent axe re-run (bypassCSP, full-scroll so both desks mount) = **0 violations at 1440 AND 390**. Dev 3 confirms Lighthouse a11y = 100, heading-order + label-content-name-mismatch both gone. |
| S-2 | Medium | perf / bytes | **`three-hero.min.js` + `anime.min.js` were loaded in static `<script>` tags but UNUSED.** CEO wants both kept, so lazy-load, don't delete. | — | Dev 3 / Designer | **FIXED** (v4). Static tags gone (v4 `index.html` line 108 loads only gsap/ScrollTrigger/lenis + site scripts). anime loads async from `hero.js`; three loads after `load`, **only when WebGL present and not reduced-motion**; PNG fallback stays. Dev 3 verified on the assembled site: **TBT 450 ms (was 2,480)**, perf 84 (nogl 87), best-practices 100. I confirmed 0 failed requests + three.js only inits when the hero is visible. |
| S-3 | Low | a11y | **No-JS keeps `<html class="is-loading">`** (JS never removes it). Content still shows (nav + h1 visible), so not a hard fail — but confirm the loader CSS never hard-hides content when JS is off/slow. | Load with JS disabled | Dev 3 | OPEN (verify) |
| S-5 | Low | perf | **Mobile LCP 2.9 s** (Dev 3 Lighthouse; nogl 1.6 s). Acceptable for a hero-heavy marketing page, but watch it — the hero image/3D is the LCP element. | Lighthouse mobile | Dev 3 | OPEN (watch) — not a blocker |

**S-4 (color-contrast) = PASS.** Independent axe run with `bypassCSP` at 1440 and
390: **0 color-contrast violations** (and 0 for image-alt, link-name, button-name,
label, landmark). Dev 3's earlier "open contrast" does not reproduce on the
assembled site. The only axe violation left is S-1.

**Researcher site-claims ledger cross-check** (`tara-site-claims-ledger.md`,
`research/tara-release`; Researcher flagged 4 honesty conflicts — I checked each
against v4 `index.html` + the assembled site):
- **#17 "small" (One small native program)** — **RESOLVED.** Both v4 and the
  assembled site now read "Tara is a native program, written in Rust" — no "small",
  no unmeasured size claim. Not a bug.
- **#18 "Nothing is blurred while Tara runs"** — **RESOLVED.** Replaced with "The
  wallpaper is read once, at start-up." The honest "a tiny blurred copy is kept"
  line is retained (accurate: the glass IS baked frost). Not a bug. (Nit: "at
  start-up" now appears twice in one sentence — cosmetic, Designer's call.)
- **#21 footer font list (Bricolage / Instrument Serif / Geist Mono)** — **NOT a
  violation.** The site `@font-face`-loads exactly those three (v4 lines 190–193);
  the footer credits exactly what ships. The Researcher compared against the **app**
  trio (Geist / Bricolage Condensed / Geist Mono) — different artifact. **Anton is
  NOT loaded by the site, so it must NOT be credited.** Footer is correct as-is.
- **#22 Slint badge / licence** — **PENDING, correctly disclosed.** Footer says
  "Licence: to be announced before release" (honest placeholder). Slint's
  royalty-free attribution ("Made with Slint") is an **app-distribution**
  requirement tied to the pending CEO licence decision — not a current *site*
  honesty violation. **PRE-SHIP gate:** if the app ships under Slint royalty-free,
  the built app's About/credits must carry the Slint attribution. Tracked, not open.

**Site — verified CLEAN / PASS (not bugs, logged so they're not re-checked):**
0 third-party requests (CSP `connect-src 'none'`, offline reload works); 0 page
console errors (the one seen is my *own* axe injection correctly blocked by the
strict CSP — good); nav visible on first paint and with JS off; reduced-motion
doesn't stick the loader; honesty rules hold (no Download button, "no download
yet · build it yourself", no Win10 claim, no CPU/RAM, "Illustration… Sample
data" labels, fonts OFL, vendor licence files present for GSAP/Lenis/anime/three).
**Hero anti-slop = PASS** (all X1–X7 clear: real product shown + labelled,
asymmetric, concrete copy "Alt+Space, type, Enter", Tara's own icons, print-almanac
texture; restrained warm accent on-brand with the dawn palette).

## OPEN — App (Slint), from the af9a8fc build render pass

Static review was clean; the first real-build shots (Dev 3 `work\tara-site\qa\real\`,
Designer `real-vs-mock.md`, Dawn only, 2560×1600) surface these **render** bugs.
Owner: Dev 1. Numeric fixes from the Designer.

| # | Sev | Widget | Defect | Fix |
|---|-----|--------|--------|-----|
| A-1 | Medium | Most used (S) | **Bottom icon row overflowed the pane** — 52 px icons in a 132 px pane spilled over the rim. | **FIXED (code-verified, `c1fdde2`/`59e7ee2`):** icons 44→36 px, `clip:true` on the container, `x:18+col*42` / `y:38+row*42` → 6 px gaps, bottom row ends 116 ≤ 118 inner. Visual pending Dev 3's new shots. |
| A-2 | Medium | Now playing / Countdown | **Elapsed time had no colon + a stray `:` glyph on the rim** ("00 00"). | **FIXED (code-verified, `c1fdde2`):** `TimeRoll` is now a single `Text "{mm}:{ss}"` in Geist Mono (zero-padded, `max(0,sec)` clamp kept); applies to both Now playing and Countdown. Visual pending shots. |
| A-3 | Low-Med | Day arc (M) | **"05" start label hung outside the pane's left; "21" pushed off the right.** | **FIXED (code-verified, `149766e`):** `for a[i]` → `i==0` pins x:0, `i==4` pins `width−self.width`, middle ticks keep arc-fraction. Visual pending shots. |
| F-1 | Medium | fonts (licence) | Geist + Geist Mono shipped without their OFL in `ui/fonts`. | Dev 2 | **FIXED & VERIFIED (`a987b5d`):** `ui/fonts` now has `OFL-Geist.txt`, `OFL-GeistMono.txt`, `OFL-bricolagegrotesque.txt` — one per shipped family (Geist 400/500/600, GeistMono-600, Bricolage Condensed), canonical headers, all named `OFL-*.txt` so the installer `..\ui\fonts\OFL-*.txt` copy catches all three. |

**`dev2/tara-bugfix-a @ a987b5d` = MERGE-READY** on code + licence: A-1/A-2/A-3
fixes code-verified, Outfit→Geist clean, no new panics/`unsafe`, F-1 resolved.
Caveat: **visual before/after of A-1/A-2/A-3 still rides on Dev 3's next real-build
shots** (I can't render the GUI here) — a verify item, not a merge-block.
| A-4 | Low | S widgets | Focus/Countdown/Most-used (132 px) are **centred** in the 392 column, so left edges don't align. | Left-pack: x = column left; two S widgets fit side by side (132+12+132=276). |
| A-5 | Low | Folders | Icon grid **left-aligned** → 1/3-icon folders look lopsided (Creative, Games, Utilities). | Centre the icon block in the folder. |

A-6 (frost "little life") is **WONTFIX** — the Designer confirms the recipe is
working as specified (0.5 patch + .56 scrim is what holds AA on a white wallpaper);
the only safe lever if the CEO wants more sky is top-light .10→.14, not the scrim.

**Not yet shot (open):** Light mode, Ember, Terminal, 125%/150% scale, the TARA
picker, hotkey + chooser screens, Indic names.

## App — static review (still holds)

Static review of `dev1/tara-foundation @ 47c367c`:

- **Launch is injection-safe** — `ShellExecuteW("open", "shell:AppsFolder\{id}")`
  uses a system-enumerated AppUserModelID as a path arg (no shell string, no flag
  injection); `restart()` spawns `current_exe()` only. No user free-text reaches a
  command line. (Browser-open / typed-URL path is NOT in this build yet — brief
  item C; I'll gate it against the security bar when it lands.)
- **No reachable panic on user input** — countdown date: `let Ok(target) =
  NaiveDate::parse_from_str(&s,"%Y-%m-%d") else { fallback; return }`; clock offset
  returns `Option`; month-grid `.unwrap()`s all operate on a valid `NaiveDate`'s own
  `year()/month()`; config corruption → `config.bad.json` + defaults.
- Already PASS (reviews 1–3): atomic config save, idempotent widget migration,
  `IN_FRONT` rest rule (both timers), privacy (no titles logged/persisted), a11y
  roles, Windows compile-out, `contrast.rs` guard (now incl. light-pane, `02e0ec7`).

**E2E — first real build run (af9a8fc, debug `tara.exe`, 2026-12-31):** launched
with a scratch `TARA_CONFIG_DIR`; **runs the full window session with no panic / no
crash** (exit was my 8 s kill, not a Rust panic). stderr showed **graceful
degradation**: "Tara: Alt+Space is taken by another app; hotkey disabled." (clean
hotkey-taken handling — also settles the settings.html "taken vs other failure"
question: it detects taken and disables with a clear message). Observation (not a
bug): no `config.json` on an idle launch — consistent with the reviewed
write-on-change design; config round-trip to be confirmed by driving a setting
change. Positive real-source note: `platform/mod.rs` `BAD_EXT`/`BAD_WORDS` filter
keeps `.url`/`.html`/uninstaller entries out of the launcher list. **No browser /
URL-open code exists in af9a8fc source** (grep): the only `ShellExecuteW`/`spawn`
are the app launcher (injection-safe) and `restart()`.

**P-1 | Medium (privacy, design-contract) | RESOLVED → option (a) (mock verified).**
Manager chose (a); Designer applied it to `v3/ember.html` + `v3/terminal.html`. I
re-checked the wording and the sample data: toggle is "Hide my labels" (default
ON → "account N"; Off → a user-typed label from Tara's config); the sample `accs`
are neutral labels + plan tags only (`['Work','pro',…]`, `['Personal','pro',…]`) —
**no email or organizationUuid anywhere**; table copy and "csage not found" state
both say Tara never shows an email. (a) exposes no PII, so it needs no CEO
sign-off; CEO may still confirm. **Build-time rule still stands** (see csage
build-condition): `email`/`organizationUuid` must never reach render/log/config,
even with hide=off. Original gap below for the record:

The csage
mock's "hide account names → Off shows real names" promises a behavior the data
**cannot honor safely**: `usage.json` stores no display name — the only identity
fields are `email` and `organizationUuid` (both PII, both on my never-show list).
So "Off" would expose the **raw email** unless a name comes from a csage file Dev 1
must not open. **Security verdict:** the toggle must never surface the email.
Options for the CEO (my ranking): **(a) "Off" shows a user-typed label stored in
Tara's own config, never the email — RECOMMENDED** (Researcher concurs; zero PII,
no credential-adjacent reads); (b) show the email's local part — **reject unless
the CEO explicitly OKs**, it's a PII downgrade; (c) drop the toggle, slot number
only — safe fallback. Gating note: whatever is chosen, `email`/`organizationUuid`
must never reach render/log/config even with hide=off. Researcher is raising this
with the Manager.

Low/theoretical: `month_update` computes `today + Duration::days(month_off)`; an
absurd `month_off` (billions of next/prev clicks) could overflow `NaiveDate` and
panic. Not reachable in practice. **Low, WONTFIX unless the step is unbounded.**

## NEEDS-BUILD (cannot verify without the running app / a Slint build)

- Widget GUI render vs mocks (W1), overlap/clip at S/M/L in Library/Shelves (W2),
  Shelves <1264px hide (W3), CPU-hidden≈0 over 60 s (W5), OS reduced-motion freeze
  (W6) — all on the QA-1 checklist for the CEO's run.
- CEO screenshot bugs from the brief (navy-slab widgets vs frosted folders; Day-arc
  "02 00" no colon + low arc; Most-used empty lower half; moon sprite over the
  Social label; widgets overlapping) — these are what **Dev 1's material drop (A)**
  must fix; re-check on the build screenshots.
- Ember/Terminal/Dawn as rendered in Slint (specs gated on mocks — see gate log).
- csage privacy (drop 4): when Dev 1 builds the csage widget, review against the
  Researcher's store notes (`tara-csage-store.md`). Grep Tara's source to confirm:
  1. Opens **only** `<cache_dir>/usage.json`, **read-only** — no write, never takes
     `.usage.lock`, never spawns/calls csage.
  2. **No** path to `credentials.py`/`oauth.py`/token/keychain files; **no HTTP
     client** (reqwest/hyper/ureq/curl/isahc/…); no `std::net`.
  3. `email` and `organizationUuid` are **never shown, logged or saved** — slot
     number only. Do not read `authDeadStrikes`/`struckFingerprint`/
     `rejectedFingerprint`/`claimId` (credential-related).
  4. `schemaVersion != 2` → empty calm state; bad JSON / bad UTF-8 / `Infinity`
     literal / wrong types → empty, **no panic**; cap file size (~1 MB) and row
     count; accept `int`/`float` only.
  5. Every number is shown **with its age** (dim past 300 s; "unknown" past
     3600 s, or 7200 s when `lastError`=`http-429`). Never show a figure as current
     without its age.
  (`cache_dir` location + exact `lastGood` shape are open questions for the CEO/
  Dev 1 — not a review blocker.)
- **B-1 | browser hand-off security — RESOLVED (code-verified PASS @ `dev2/tara-features
  1c2aca3`).** The typed-URL/search hand-off now exists in Rust (`src/handoff.rs`,
  362 lines, 13 unit tests). Gated against this checklist + `tara-handoff-api-notes.md`
  — every item met:
  - (a) scheme allowlist ✓ — `safe_http_url()` opens only `http`/`https`; `decide()`
    refuses every other URI (`javascript:`/`data:`/`file:`/`about:`/`chrome:`/`ms-*`/
    `view-source:`/`vbscript:`), drive paths, UNC paths, and bare `*.exe`/`.bat`/`.lnk`.
  - (b) one argument, no shell ✓ — `Command::new(exe).arg("-new-tab").arg(url)` /
    `.arg("-search").arg(term)`; no `cmd`/`start`/`powershell`, no `format!` command
    line, no `raw_arg`.
  - (c) nothing typed persisted/logged ✓ — `config.rs` stores only `browser:
    Option<String>` (the chosen `.exe` path); `main.rs on_handoff` passes the query
    straight to `perform()` and clears the box; no log/store anywhere.
  - (d) verified exe ✓ — `verified_exe()` `canonicalize()`s, requires `is_file()` +
    `.exe` (case-insensitive), so `.bat`/`.cmd`/`.lnk` can never launch (CVE-2024-24576).
  - flag-injection ✓ — URL kept unchanged so it still starts with `h`; `-search` term
    has leading `-` stripped (`trim_start_matches('-')`), so no argv can begin with `-`.
    Tests prove `-new-window https://…` → `Search("new-window …")`, embedded
    `" -new-window "` → `Refuse`, `user:pass@`/`host@evil` → `Refuse`, oversize/control/
    NUL/CRLF → `Refuse`.
  - fallback ✓ — `platform::open_url_default` (`ShellExecuteW "open"`, null params/cwd)
    is reached only with an already-validated https URL or the always-https DuckDuckGo
    `search_url()`; its doc contract states the caller must pre-validate.
  **Residual (not a blocker, needs a build):** the 22 hostile cases
  (`tara-aki-handoff-tests.md`) against a **real `aki.exe`** — can't run headless here.
  The 13 Rust tests prove Tara never *emits* a flaggable or second-URL argv (the part
  within Tara's control); the live run confirms Gecko's own parser agrees. Carry to the
  RC1/CEO manual-run follow-up. Original spec-stage checklist kept below for reference.

  (Original NEEDS-BUILD checklist:) When Dev 1 builds it, grep the Rust to confirm: (a) scheme allowlist
  opens only `http`/`https` and rejects `file:`/`javascript:`/UNC/bare paths; (b)
  the address is passed to a URL-open API as **one argument**, never built into a
  shell command string; (c) typed text is **never persisted or logged**; (d) no
  self-preference for Aki (listed only if installed; only the system default
  pre-ticked). The mock documents all of this correctly and demos refusing
  `cmd.exe` — but it's design intent until built and run.
  **Compare Dev 1's code against `tara-handoff-api-notes.md`** (Researcher's tested
  baseline). Concrete review checklist when the hand-off lands:
  - `std::process::Command` with an **absolute, canonicalized, verified `.exe`**
    (`is_file()` + `.exe`), **one `.arg()` per argument**. NO bare name (PATH
    search), NO `.bat`/`.cmd` (CVE-2024-24576), NO `.raw_arg()`.
  - `ShellExecuteW` only for the OS-default browser, params + dir null, **only
    after** the scheme check (else it runs `file:`/`ms-msdt:`/`.exe` handlers).
  - NO `cmd`/`start`/`powershell`/`sh`; NO `format!` building a command line.
  - Scheme check runs **before** both `Command` and `ShellExecuteW`, and the **same
    check guards bookmarks on add AND on open**.
  - URL: `http`/`https` only, must have a host, no `user:pass@`, length cap (~2048),
    pass `url.as_str()` (not raw input); a `-search` term must not start with `-`
    (prefer building an `https://` search URL and sending `-new-tab <url>`).
  - Typed text never logged/persisted.
  - Run the 22 hostile cases (`tara-aki-handoff-tests.md`) against the real **Aki**
    exe — cases 3, 4, 5, 21 matter most (Gecko parses the command line itself).

---

## Gate log (PASS/FAIL per drop, against `tara-acceptance.md`)

| Drop | What | Verdict | Notes |
|------|------|---------|-------|
| `662e85f3` + shot `53e50bfc` (tara `dev2/tara-classic-open`, off main `ae5207b`) | App: restore the classic "mercury-drop" opening (from `e4aa480`) on every Alt+Space summon | **PASS** (source + 1 shot; live replay NEEDS-BUILD) | CEO-decision opt-in visual; I gate quality/honesty/security. **Faithful port:** extracted Bead+Mercury from `e4aa480:ui/app.slint` and this branch, normalized the accent token and stripped comments/blanks → **diff IDENTICAL** → verbatim except `T.accent`→`Look.accent` (accent now on the `Look` global), as claimed. **Purely additive:** `git diff` = **+298 / 0 deletions**, only `ui/app.slint` → the 4 layouts / 6 looks / widgets are **byte-unchanged**. **Replay each summon:** `open-timer` (16ms, `running: Theme.front && ready && !drawer-go`) self-stops by setting `drawer-go` (which falsifies its own `running`); `front-mirror: Theme.front` + `changed front-mirror => if(!front-mirror) drawer-go=false` resets on recede → next summon re-arms → `op` animates 0→1 again. `opening = front && ready && drawer-go`; close snaps `op→0` (else-branch 0ms, no reverse play). **Reduced-motion:** `animate op { duration: opening ? (Theme.motion==2 ? 0ms : motion==1 ? 600ms : 900ms) : 0ms }` — `motion==2` (OS reduce-motion mirror) = **0ms**, so `op` jumps 0→1 and the `if op>0 && op<1` mount never fires → no mercury, instant drawer. **Costs nothing at rest:** Mercury mounted only while `0<op<1`; at rest `op=0`, fully open `op=1` → not instantiated. **Compile-safe:** `Theme.motion` (int, l.70) and `Theme.front` (bool, l.75) pre-exist in the Theme global; no Rust/`Cargo.*` change. **Security:** no network, no new deps, no file reads — pure Slint Path/gradient/`sin` math; CI source-grep guard has nothing new. **Shot verified (I viewed `mercury-mid-1366x768.png`, op~0.32):** Tara window only — sky wallpaper + the live drawer (search bar, tiles, "Most used", TARA badge) visible beneath the accent liquid; **no other windows / taskbar / CEO screen leaked** → consistent with PrintWindow-only. **Known gap (by design):** the liquid **overlays** the drawer rather than masking it — visible in the shot, acknowledged. **NEEDS-BUILD:** live replay on repeated Alt+Space, the 16ms trigger edge, and reduced-motion=instant can only be fully confirmed interactively; the single shot confirms it renders + overlays. |
| `0c013dd` (tara-site `site/mobile-fixes`, from akibrowser `f594489`) | Site: mobile — strike each wrapped line in the "kept simple" (`.nos .no`) headings instead of the single 52% `::after` bar | **PASS** (source) | CSS-only, 12 insertions, identical 6-line block in both `scenes.css` and the inlined `index.html` copy — **no other files, no HTML/JS, no CSP change**. Root cause correct: base `.nos .no::after` (scenes.css:61) is a single bar at `top:52%` (scroll-animated via `transform: scaleX(var(--s))`); when the heading **wraps** on narrow screens that one bar lands in the gap between lines. Fix, scoped entirely inside `@media (max-width:860px)` (line 124): `text-decoration: line-through` in `var(--signal)` per line + `.nos .no::after{display:none}` so the two don't double up. **Desktop ≥861px unchanged** — the animated `::after` bar is untouched outside the query. **Reduced-motion: improved, not regressed** — the mobile strike is **static** (no transform/transition/`--s`), replacing the animated bar on narrow screens; no new motion added. **Contrast:** strike is the same `--signal` as the accepted desktop bar (decorative graphic; heading text color unchanged → no text-contrast change). `text-decoration-skip-ink:none` gives the continuous-bar look; degrades to a default-thickness line-through on old browsers (still correct). 0 QA hooks. **Optional:** Dev 3 mobile shot of the `.nos` section (<860px) confirming one strike per wrapped line. |
| `515b93e` (tara-site `site/resync-v4-011`, from akibrowser dev3 `2b044ab`) | Site: v4 re-sync with the 0.1.1 download button — **supersedes `3f46e97`** | **PASS** (source + live verify) — nit from `3f46e97` now fixed | Re-gated full checklist: **(1) hashes vs LIVE release** — both page hashes (`6073594…ec54 TaraSetup.exe`, `094fb84…ebe0 tara.exe`) match the published `SHA256SUMS.txt` (pulled via `gh`) exactly; the `data-copy` attrs equal the displayed spans, so Copy copies the correct hash. **(2) hash-case note FIXED** — "compare the printed hash with the value above — capital or small letters do not matter" closes my `3f46e97` Low nit. **(3) CSP intact** — `script-src 'self'`; no inline script (copy is `data-copy` + a delegated listener in external `scenes.js`, clipboard needs no `connect-src`). **(4) scenes.css/scenes.js** — copy handler generalized to `.cp[data-copy]` (each copies its own value, old `#cp` orphan gone); mobile tap-target selector broadened `pre .cp`→`.cp` so the relocated hash-copy buttons keep the 44px target; `.dl` 48px min-height target; `.chk span` `break-all` for the 64-char hash. **(5) no stale copy** — whole-file scan for "not ready"/"coming soon"/"soon"/"0.1.0"/"when it is"/"will appear" = 0; footer `Tara 0.1`→`0.1.1` caught; meta/OG/nav/menu/hero/ticket all updated. **Contrast AA** — `.dl`/`.cp` signal/ink **5.45** (14px/700 & 11px/600 = normal, ≥4.5); focus-visible outlines on `.dl`/`.cp`/nav `.state a`. **Links** all `v0.1.1` / correct repo (`Just tara.exe`, `Release notes`→tag, `All releases`, `Source`). **Single source of truth** — `site.js` sets every `[data-dl]` href from one `DL` const; the `<a>` hrefs are already correct so it works with JS off (can't drift). **Trivial note:** hero `.dl-fine` has no dedicated rule → inherits default anchor styling in `.fine` small print (visible, not a regression). **Optional:** Dev 3 mobile render/axe of `#getsec`. |
| `3f46e97` (tara-site `site/download-button`) — **SUPERSEDED by `515b93e`** (do not ship) | Site: installer download button for 0.1.1 — release links, hardcoded checksums, SmartScreen note | **PASS** (source + live verify) — 1 Low nit (now fixed in `515b93e`) | **Checksums verified against the LIVE release:** I pulled the published `SHA256SUMS.txt` from the v0.1.1 release with `gh release download -R MithunSidhaarth/tara` — both hashes are **byte-identical** to the two hardcoded on the page (`094fb84…ebe0  tara.exe`, `6073594…ec54  TaraSetup.exe`). So the page's "run `Get-FileHash` and compare" instruction gives a true match, not a false mismatch. **Download URLs correct:** repo `MithunSidhaarth/tara`, tag `v0.1.1`, assets `TaraSetup.exe`/`tara.exe` (exist — gh pulled from the same release); `download` attr present; release-notes link to `/releases/tag/v0.1.1`. **Contrast all AA** (computed from `--ink #0f0e0c`/`--bone #ece5d4`/`--signal #ff3d12`): `.dl` bone/ink **15.37**, `.dl:hover` signal/ink **5.45** (≥4.5, 13px/600 normal text — the one risk, clears), `.dl2` bone/ink **15.37**; focus-visible 2px signal outlines added for `.dl`/`.dl2`/nav `.state a`. **Honesty ✓:** "installer needs no admin rights" matches the non-elevated installer (`PrivilegesRequired=lowest`); "Both downloads are unsigned, so Windows may warn… More info → Run anyway" = honest SmartScreen guidance; "Early version 0.1.1" accurate; meta/OG description updated from "not ready to download yet" → accurate; no banned never/free/safe/light/small/fast. **CSP unbroken:** links are top-level `<a>` navigations to github.com (not fetch/XHR), so `connect-src 'none'` doesn't block them; cross-origin `download` is ignored by browsers but GitHub serves `content-disposition` anyway. **Nit (Low):** `Get-FileHash` outputs **UPPERCASE** hex; the page shows lowercase — match is case-insensitive, so tell users that (or `.ToLower()`), else a careful user may think it mismatches. **Optional follow-up:** Dev 3 render/axe shot of the `#getsec` section at mobile width to re-confirm the `.dlrow` flex-wrap + nav link layout (contrast already computed from real vars, not essential). |
| `958187c0` (dev2/tara-release-checksums) | CI fix — empty `SHA256SUMS.txt` + fail-under-2-entries guard | **PASS** (source) — **release-integrity, raises the bar** | **Correction (2027-01-01, Manager empirical check):** the published v0.1.1 pre-release was **verified to have a fully-populated `SHA256SUMS.txt`** — Manager downloaded the assets into a fresh folder and both hashes matched. So the `-Exclude` path did **not** actually emit empty output for this release; my "shipped empty" below was a source-level prediction from the known PowerShell `-Exclude` gotcha, **not** an observed failure. This reclassifies `958187c0` as a **robustness/guard hardening** commit (prevents a *possible* empty/short file), not a fix for an observed-empty release. The fix still stands on its merits. Landing on `main` with the 0.1.2 batch (Manager); **tag not moved**, no action for me. Root cause as written: PowerShell `Get-ChildItem -File -Exclude SHA256SUMS.txt` with no `-Path`/`-Recurse` is an unreliable filter (a no-op in some conditions) → the checksum file *could* ship **empty**. Fix filters by name (`Where-Object Name -ne 'SHA256SUMS.txt'`) — correct and robust. `@(...)` array-wrap makes `.Count` reliable for the single-file case. **New integrity guard**: `if ($lines.Count -lt 2){ Write-Error; exit 1 }` fails the release rather than ship an empty/short SHA256SUMS (expects `tara.exe` + `TaraSetup.exe`). Hash format = lowercase SHA256 + two-space + name = standard `sha256sum -c` compatible; ASCII/NoNewline fine. **I welcome this** — it closes a silent-empty-checksums hole, exactly the security bar I won't lower. **Note (non-blocking):** the `<2` floor assumes both artifacts; since the installer copy is conditional (`if (Test-Path … TaraSetup.exe)`), the guard also doubles as a "did the installer actually build" check — desirable, but a future deliberately-installer-less release would trip it. NEEDS-BUILD: CI run producing the file (verify 2 lines, correct hashes). |
| `5c8222a` + `468d00d` + `ae5207b` (dev2/v011-followups) | Duplicate of the three v011-fit commits below, re-landed under new shas | **PASS** (inherited) | **Patch-identical** (confirmed by `git patch-id --stable`): `5c8222a`==`0a29341`, `468d00d`==`8c4563a`, `ae5207b`==`03a4ac1`. Same content already gated in the three rows below — no separate review needed. (Branch also carries the already-gated `c9636b0` release notes.) |
| `0a29341` (v011-fit) | Font dedup — remove lowercase-colliding `OFL-bricolagegrotesque.txt` | **PASS** (source) | Deletes only the lowercase dup (93 lines); keeps the correct-case `OFL-BricolageGrotesque.txt` (I confirmed both files' first line was identical `Copyright 2022 The Bricolage Grotesque Project Authors...` → no licence text lost). THIRD-PARTY-LICENSES + installer reference the `OFL-*.txt` glob, which still matches the kept file → no packaging break. **Removes a case-collision hazard** on case-insensitive Windows/macOS filesystems (two files differing only in case). 0 QA hooks. |
| `8c4563a` (v011-fit) | Monolith clamp scroll offset on **read** | **PASS** (source) | Cat-list/app-grid row offsets change from `- fs.mono-*-scroll` to `- min(fs.mono-*-scroll, fs.mono-*-scroll-max)`. Defensive: if content shrinks (category switch / resize) so a stored offset exceeds the new max, the render clamps instead of over-scrolling into blank space — input handlers already clamped on write, this closes the stale-offset-on-read gap. Strides/geometry unchanged; pixel-identical when nothing is over-scrolled. 0 QA hooks. NEEDS-BUILD: compile. |
| `03a4ac1` (v011-fit) | Ignore PageUp/PageDown during an active search | **PASS** (source) | Adds `if (root.query != "" && (PageDown\|\|PageUp)) return reject;` **before** the per-layout scroll-key handlers. Grids are hidden during search (shown gated on `query==""`), so this stops a Page key from scrolling an off-screen grid; `reject` lets the key take its default. Correct for all layouts (short-circuits ahead of the `eff-layout==0/1/2` arms). 0 QA hooks. |
| `c9636b0` (dev1) | v0.1.1 release-notes — Monolith scroll + Alt+Space hint entries | **PASS** (source) — claims/honesty gate | Banned-claim scan clean (no never/free/safe/light/small/fast, no figures). Entries accurate: "scrolls category list and app grid independently… long names elide on the right"; hint "on the first three launches… stops showing after that" (matches `note_altspace_hint()` <3). **Honesty ✓** — explicitly states Library/Shelves/Monolith scrolling is "checked from the source and from screenshots, **not yet in a running build**, so the wheel and Page Up/Down behaviour is unverified here"; installer entry accurately describes the per-user `Run` key + close-on-install. |
| Designer 1 | material spec (`v3/material.html`) | **PASS** (mock) | recipe one-material; fg2 .80 worst **4.89:1** (white/dawn), light **7.13:1**, old folder **3.79:1** sub-AA (the thing fixed) — all reproduced in python. Slint render NEEDS-BUILD. |
| Designer 2 | Ember look (`v3/themes.html`) | **PASS** (mock) | text 16.7 / text-2 9.05 / accent 5.32 / on-accent 5.45, edge 2.56 decorative — all exact; no scan/blink confirmed. |
| Designer 3 | Terminal look (same page) | **PASS** (mock) | text 16.0 / text-2 10.7 / accent 15.3, edge 3.03 (AA-large); mono-everywhere, bracketed headers, static scanlines, reduced-motion no-blink, reduce-texture toggle — all confirmed. |
| Designer 4 | Ember v2 + csage/screen-time/favorites (`v3/ember.html`) | **PASS** (mock) | contrast all exact on lightest glass #47160f: text 13.24 / text-2 7.83 / dim 5.25 / accent-graphics #ff4a2e 4.51 (≥3) / accent-small #ff6a4d 5.34 / on-accent #1a0706 5.50 on #ff3d12; rejected pairs (3.10 light-on-red, 4.51 small #ff4a2e) confirmed. Privacy "hide account names" default ON, "csage not found" calm state, sample data + placeholder-icon label all present. **BUILD-CONDITION (Dev 1):** csage reads only its local usage cache/store — grep that NO credential/OAuth-token/keychain path is opened, no network. |
| Designer 5 | type system (`v3/type.html`) | **PASS** (spec) | trio Geist / Bricolage Condensed ExtraBold (52.9 KB) / Geist Mono; fixed-digit-cell rule for changing numbers is sound; Anton is explicitly "not chosen, fallback only, not shipped" (OK, disclosed); payload <1.5 MB. **PRE-SHIP:** (1) add the **Geist Mono TTF** to the build fonts — only `v2/fonts/geistmono.woff2` exists, and Slint needs TTF; (2) Indic (Kannada/Devanagari/Tamil/Telugu) fallback UNVERIFIED — NEEDS-BUILD tofu test (Nirmala UI → Noto Sans Indic); (3) Bricolage reserved-font-name licence check before release. |
| Dev 3 | site assembly (v4 Almanac) | **PASS w/ fixes** | Open: S-1 (heading-order, Look-panel h4s) + S-2 (drop unused three/anime script tags, lazy-load later) + S-3 (no-JS loader verify). Contrast S-4 = PASS (0 axe violations). Honesty/CSP/external/console all clean. Identity: v4 **is** the v2 Almanac look (bone paper, almanac framing, same type) — not concept A. Hero anti-slop = PASS. |
| Designer v4 hero | hero fixes (`v4/index.html`, `hero.js`, `desk.js`, `scenes.js`, `site.css`, `scenes.css`) | **PASS w/ 1 open** | **S-2 FIXED** (static three/anime tags gone; lazy + visible-only + reduced-motion PNG fallback; TBT 450 ms). Copy honesty fixes landed (#17 "small" dropped, #18 blur line replaced, licence TBA, pre-release mentions trimmed) — all re-verified. **S-1 still OPEN**: `#fdesk` h4 via `scenes.js:70` (one-line fix above); `aria-level=2` insufficient. Icons overlap: Designer measured clear by 36 px at 1280/1366/1440/1920 (not < 720 px height — low risk, not gating). 0 failed requests, 0 real console errors (only headless-GPU ReadPixels perf warnings — harness artifact, not a site defect). |
| Designer Terminal | `v3/terminal.html` + Terminal widget variants (csage S/M/L/XL + not-found, screen-time, favorites) | **PASS** (mock) | Contrast recomputed independently on worst glass stop #0d1c12: text #c8f5cf **14.61**, text-2 #8fcf9d **9.72**, dim #7bb88a **7.61**, accent #7dff9a **13.96**, pill on-accent #050b07 on #7dff9a **15.74**, table header **15.37** — all ≥AA. Only `--off` #4f8a5f **4.31** (other-month/inactive days — WCAG-exempt, ≥3). csage hide-names default ON confirmed in code; source terms match approved line; names masked to "account N"; "csage not found" calm state present. Clipping guarded (nowrap+ellipsis, fixed boxes); pixel render NEEDS-BUILD. |
| Dev 2 release v2 | `dev2/tara-release @ cf6b4dd` (Inno pin, networking guard, sha256 gate) | **PASS w/ note** | Inno pinned 6.7.3 ✓. SHA256 gate verifies every published binary (tara.exe + TaraSetup.exe) via `sha256sum -c` before `gh release create` ✓. Actions SHA-pinned, least-privilege perms, tag-gated prerelease, github.token, honest notes ✓. **Honest caveat:** the networking guard is a denylist tripwire, **not bypass-proof** — misses `std::net` (stdlib) and unlisted HTTP crates (curl/isahc/attohttpc/surf/…); Cargo.toml WinSock grep is root-only. Real guarantee = code review + `panic=abort`. Low: `sha256sum -c` doesn't flag an extra unlisted file in `out/` (only producer is hashed `dist/`, low risk). |
| Dev 2 release v3 | `dev2/tara-release @ efbac58` (hardened) | **PASS** | Both my caveats fixed: banned list + curl/isahc/attohttpc/surf/async-std/smol; Cargo.toml feature check recurses every workspace member; **new source grep rejects `TcpStream`/`UdpSocket`/`std::net::`**; publish job rejects any file in `out/` not in the manifest. Strong tripwire now. Optional: add `TcpListener` to the socket pattern; raw ws2_32 FFI stays a code-review matter. **RESOLVED @ `111a76d`** (in the `6b46502` integration tree): pattern now `TcpStream\|TcpListener\|UdpSocket\|std::net::` — verified the diff, no regression. Only raw ws2_32 FFI remains a code-review matter. |
| Dev 2 installer | `feat/tara-installer-spike @ d252949` (licence kits A/B, not wired) | **PASS** | Texts canonical (GPL-3.0, Slint Royalty-free 2.0/SixtyFPS, SIL OFL). Kit B attribution legally correct and well-owned: Slint §2(a) via `AboutSlint{}` → Dev 1; §2(b) badge → Dev 3; MIT for Tara's own code, no misrepresentation. Resolves #22/P-1. Honest "not wired." Pre-ship: obligations bind only if Dev 1 places the widget AND Dev 3 adds the badge. Type pre-ship still OPEN: Geist Mono + Bricolage-Condensed TTF binaries not in this branch's `ui/fonts` (only Geist sans + the OFL texts) — confirm on the build. |
| Designer claims re-audit #2 | v4 site copy + ember/terminal vs `tara-claims-reaudit-2.md` | **PASS** | Every "still open" site claim fixed: hero "Your apps. Under your windows."; ticker "Finds your Start menu apps"; icons "from your Start menu"; widgets "These are page demos"; Sky dial labelled a page demo (dropped unverifiable sun/moon/stars); no csage/screen-time claims on the site. Nit: Rust para says "at start-up" twice. Mock csage/screen-time "nothing recorded" lines stay **U** — must not reach README/site until built + run (they don't). |
| Dev 2 integration | `dev2/tara-integration @ 6b46502` (merge + built artifacts) | **PASS w/ L-1** | **Hashes verified** by recompute: `tara.exe` 4aa8e257…4d88 (25,383,936 B), `TaraSetup.exe` 55aa35e2…ad31 (10,691,926 B) — match Dev 2's claim + sidecars. Merge clean: hardened `release.yml` (TcpListener + out/ manifest check) + `installer/tara.iss` both present; kits staged, APPLY not run. OFL + THIRD-PARTY install to `{app}\licenses`. Non-reproducible build (hash pins THIS artifact only). **Finding L-1:** repo LICENSE/installer say MIT while site/settings say "to be announced" — reconcile before ship. |
| Designer audience | `v5-audience/first-screen.html` + `first-run.html` (S16) | **PASS w/ minor notes** | 5-s test ✓ both directions (A "Your apps, right on your desktop" + plain "press the Alt key and the Space bar together, type a few letters, press Enter"; B "A calmer Windows desktop" + 3 benefit chips). **No jargon** (scan clean). Honesty ✓: **no "Windows 11"** (dropped as instructed), no `[HOLD]`, "not ready to download yet"/"pre-release, no download yet", picture labelled. **Notes (non-blocking):** (1) the image is `v4/real/lib-dawn.webp` — a REAL capture — but alt says "A drawing of how Tara looks"; relabel accurately ("a preview"), and if a real shot is used on the hero it must come from a build with **A-1/A-2/A-3 fixed** (af9a8fc has those bugs). (2) "Terminal" look-name is mild jargon but OK as a proper noun. Both directions pass; A is slightly clearer on what-it-is for a first-timer. |
| main-audit items 1-8 (Researcher) | `tara-main-audit.md` — stale `main` README vs RC2 | **CHECKLIST CONFIRMED — all 8 valid, fixed by merging RC2 README (8d16117)** | 1 tagline "always on display" (Med, true — it hides) → RC2 "app drawer… behind your windows", **confirm final tagline**; 2 "no network access"/"nothing runs" (High — false once handoff ships + contradicts clouds/clock) → RC2 "no networking code of its own" + "Little runs while idle"; 3 "one small native program" (Low, unmeasured) → "small" dropped; 4 "a few MB" (Med, unmeasured) → removed; 5 "zero idle" (Med, unmeasured) → "Slint only redraws when something changes"; 6 group names "Study…" (Low) → **confirm RC2 names match the build's categorize output**; 7 no Privacy/Licence/Slint section (High) → RC2 README has both; 8 "shortcut in shell:startup" (Low) → RC2 in-app setting. **One action — replace `main`'s README with the RC2 README — resolves 1-5,7,8** (verify tagline #1 + group names #6 against the actual build). **Also High, include in the same merge (outside 1-8):** #9 stale "CEO DECISION BEFORE DISTRIBUTING / [CONFIRM] pending" banner in `THIRD-PARTY-LICENSES.txt` (public readers see an internal TODO; kit B is decided — replace with "Slint used under Slint Royalty-free 2.0; MIT for Tara", keep licence texts), and #12 (= my M-1, two startup mechanisms / uninstall leaves the app's Run entry). Secrets scan clean (only the owner's own name in LICENSE/Cargo.toml/tara.iss; no email/keys). |
| RC2 public text (Researcher) | `research/tara-release` — tara-rc2-public-text.md / -faq.md / -hand-run-packet.md | **PASS (honest) + 1 Low wording + 1 tie to M-1** | No out-of-scope feature **claims** (the only "look/hotkey/widget" hits are the author's own "Not in RC2"/"Keep out" guardrails + a "sample data" label). Every claim checks against the code: desktop-behind-windows, Alt+Space, Start-menu list + wallpaper-once + UserAssist(HKCU) counts in config.json, "no networking code / makes no connections itself", hand-off opens the browser with the text, "only http and https opened", unsigned/SmartScreen/Smart App Control, startup off by default, per-user. Honesty is strong: FAQ "Is it safe? We can't promise that", "don't type anything private into the search box", no "free/safe/never/no network calls", no speed/memory figures, Windows 10 not claimed. Networking wording correctly "no networking code" (not "no network calls"); used+blocked run deferred to the CEO/Reviewer on the RC2 exe. **Low (DuckDuckGo wording undersells):** copy says DDG is used only "with no browser Tara can use"; per `handoff.rs` DDG is also the search for **non-Firefox-family** browsers (Chrome/Edge/Brave → DDG URL; only Firefox-family uses `-search`/own engine). Suggested wording: "A search opens on DuckDuckGo, unless you use a Firefox-family browser, which runs it through its own engine." **Tie to M-1:** the FAQ's own `[CONFIRM: does the uninstaller remove the start-up entry?]` is exactly M-1 — uninstaller does NOT remove the in-app HKCU Run value today; the FAQ can't claim clean uninstall until M-1 lands. **Researcher's `[CONFIRM]` list is correct**; binary-pending items (clear on the RC2 exe): About+AboutSlint in the tagged build, per-user install, used/blocked runs, hash=release hash, uninstall cleanup (after M-1), and the "main screen only on a second monitor" limitation. |
| CI/installer pre-gate | `release.yml` + `tara.iss` (on rc1/release branches) + `build.yml` (features) | **release.yml PASS; tara.iss PASS w/ 1 Med + 2 Low; structural flag** | **release.yml — PASS (strong):** all actions SHA-pinned (checkout/rust-toolchain/rust-cache/upload+download-artifact); least-privilege (`contents: read`, write only on publish job); networking guard (banned crates + Cargo.toml Networking/WinSock + `TcpStream/TcpListener/UdpSocket/std::net::`); `--prerelease` only (never Latest); SHA256SUMS built on Windows runner + `sha256sum -c` verified + **rejects unlisted files**; no signing step (unsigned disclosed); secrets = `github.token` only, none echoed; no tag-injection risk. **tara.iss — PASS (per-user ✓ no-admin ✓ startup OFF by default ✓ graceful Restart-Manager close ✓ OFL+THIRD-PARTY → {app}\licenses ✓) with findings:** **M-1 (startup mechanism mismatch / uninstall cleanup):** installer autostart = Startup-folder `{userstartup}\Tara.lnk`; the in-app S19 toggle = **HKCU Run value "Tara"**. Different stores. **Uninstall removes only the .lnk, NOT the HKCU Run value** → if the user enabled autostart in-app then uninstalls, an orphaned Run entry points at a deleted tara.exe (fires every logon); both mechanisms can also double-autostart. **Fix:** unify the installer on the HKCU Run value (`[Registry] … ValueName:"Tara"; ValueData:"""{app}\tara.exe"""; Tasks: startup; Flags: uninsdeletevalue`) and drop the `.lnk`, OR add an uninstall-time delete of the HKCU Run "Tara" value. **L (installer version):** `release.yml` runs ISCC without `/DAppVersion`, so TaraSetup.exe is hardcoded `0.1.0` regardless of the tag — pass `/DAppVersion=${ver}`. **L (kit B licence text):** `LicenseFile=..\LICENSE` is bare MIT; confirm the **Slint royalty-free licence text ships** (in THIRD-PARTY-LICENSES.txt or {app}\licenses) — in-app AboutSlint covers §2(a) but the text must travel with the product. **build.yml (everyday CI on features): actions NOT SHA-pinned** (@v4/@stable/@v2) — minor (artifact-only), pin for parity. **STRUCTURAL:** release.yml + tara.iss are on rc1/release, **NOT on dev2/tara-features** — must merge into the RC2 branch before the RC2 tag run. |
| **RC2 GATE** | `dev2/tara-rc2 @ fc225cf` + staged binaries (tara.exe `6ac08bdb…2413` 25,547,264 B; TaraSetup.exe `261dfb12…d78f` 10,740,841 B) | **PASS pending socket-watch** | **Phase 1 hashes:** recompute = claim = sidecars, both ✓. **Source gate (fc225cf):** handoff.rs + startup.rs + tara.iss + release.yml all PRESENT (structural merge done). **#9 RESOLVED:** THIRD-PARTY-LICENSES = "OPTION B (MIT + Slint Royalty-free 2.0)", no "CEO DECISION/pending" banner (the GPL mentions correctly explain Tara takes the royalty-free option, not GPL). **S20 About PASS (real Slint, not mock):** `app.slint` imports AND instantiates `AboutSlint {}` (native Made-with-Slint badge + slint.dev = §2a/§2b), version from `CARGO_PKG_VERSION`, privacy text accurate to handoff.rs (no networking code; UserAssist+config counts don't leave PC; DuckDuckGo handoff disclosed; browser does networking), licences = MIT + Slint royalty-free + fonts OFL. **M-1 FIXED (source-verified per CEO's source-only choice):** tara.iss now ONE mechanism — `[Registry]` HKCU Run "Tara" (quoted `{app}\tara.exe`, `Tasks: startup`, `uninsdeletevalue`), legacy `.lnk` cleanup via `[InstallDelete]`, and `[Code]` `usUninstall` → unconditional `RegDeleteValue` of the Run value; Dev 2's recorded throwaway test confirms install writes it / uninstall removes it. **Fonts:** 3 OFL (Geist/GeistMono/bricolagegrotesque), no Outfit. **Doc-scope sweep (README):** clean of OUT features (no hotkey setting / looks picker / 10 looks / deferred widgets / "always on display" / "no network calls" / "free"); tagline fixed (#1 "Your apps, right on your desktop"); group names match `categorize.rs` (#6 ok; the hero shot showed only the CEO's non-empty groups). **Phase 2 installer live test: SKIPPED per CEO (source-only) + Dev 2's throwaway test** (fixed-AppId risk; CEO's ARP key was broken then restored by Dev 2). **Phase 3 socket watch + E2E: PASS** — no external TCP/UDP sockets owned by tara.exe in ~60s idle; ran the full 60s (no panic = startup E2E ok); no config.json on idle launch (write-on-change, isolated config untouched). **HOLD — new finding P-2 (media-session disclosure, Researcher):** Tara reads the Windows media session (`src/media.rs`, `GlobalSystemMediaTransportControlsSession` → Title/Artist for the Now-playing widget) and this is NOT disclosed in About or README Privacy. **Code pre-verified clean (I read media.rs):** in-memory only — NO disk write / log / network / serialize (grep clean, only comments); cover art is a title-hashed palette, not the real thumbnail; nothing logged/stored/sent; only stored pref is the `np_hide_titles` bool; "Hide titles" toggle blanks it on a shared screen. So it is a **disclosure gap, not a data-handling bug.** Dev 2 is adding a line to About + README → **new RC2 exe/hashes expected; final RC2 verdict HELD** until that build: re-hash, confirm the new disclosure matches media.rs (reads media session for Now-playing; in-memory only; hide-titles option; nothing stored but the toggle; nothing sent). **Everything above (hashes, source, #9, About, M-1, fonts, doc-scope, socket watch) PASSES on fc225cf; only P-2 disclosure + the new build remain.** **Pending for ship:** P-2 disclosure, used+blocked network run on the RC2 exe (CEO hand-run), Win11 installer QA, release-page hash = SHA256SUMS. |
| **RC2 GATE — cd9b274 (media + system disclosure)** | `dev2/tara-rc2 @ cd9b274` (PR #3, unmerged); build in progress → hashes land in `work\tara-artifacts\cd9b274\` | **SOURCE PASS; binary items HELD for the build** | **Diff fc225cf..cd9b274 is disclosure-only, NO code change:** README +7, `ui/app.slint` +1/-1 (About Privacy text), plus 2 new honest docs (CHANGELOG.md, CONTRIBUTING.md). `media.rs` and `sysinfo.rs` **unchanged** since fc225cf. **P-2 (media) now disclosed** — README "What's playing" bullet + About line match `media.rs`: title/artist from the Windows media session, in-memory only, not saved/sent, Hide-titles option, Now-playing off until turned on. ✓ **New read surface audited — `sysinfo.rs` (System widget) is privacy-clean:** reads battery (`GetSystemPowerStatus`) + **fixed** drives only (letter, volume label, free/total via `GetLogicalDrives`/`GetDriveTypeW`/`GetDiskFreeSpaceExW`/`GetVolumeInformationW`), **once on open, no polling/timers**, returned as an in-memory `SysInfo` struct — **no disk write / log / network / serialize** in the file; deliberately skips network/removable drives. README "System details" wording matches exactly (battery, fixed drives letters+labels+free/total, once, in-memory). **Wallpaper read audited (pre-existing, now disclosed):** `wallpaper_path()` = `SPI_GETDESKWALLPAPER` path; `backdrop.rs` decodes in-memory for the frost — grep shows **no write/net/serialize**; README (lines 129-131/170) + About both say "read once at start-up… nothing leaves". **Installed-app list read** = the launcher's core Start-menu scan, disclosed in README (11/17) + About. **README ↔ About agree** on all four reads (media, system, wallpaper, app-list). **Widgets OFF by default** — `config.rs:75-76` "widget host… Off by default — a clean install shows no widgets until the user turns them on"; so Now-playing + System are off on a clean install (disclosure's "both off until you turn them on" is accurate, in fact the whole host is). **About wording improvement:** drops the overreaching "no network calls"/"never" and keeps the honest "no networking code of its own" + "your browser does the networking, not Tara". **New docs honest:** CHANGELOG "pre-release, unsigned", "Windows 10 untested", "has no networking code", "Check the SHA-256"; CONTRIBUTING enforces the no-networking CI gate, the honest-wording rule (no safe/free/fast/never unless proven), the `handoff.rs` typed-data/http-https rule, and "never push to main / never force-push". **HONESTY NOTE — my fc225cf PASS missed `sysinfo.rs` + wallpaper as undisclosed reads** (both present since 73fa58d, before fc225cf); caught here before ship, now disclosed. **HELD (need the built artifact, not yet in `work\tara-artifacts\cd9b274\`):** (1) hash recompute = claim = SHA256SUMS; (2) 60-s idle socket watch on the new exe; (3) startup E2E (no panic, isolated config); (4) About render shows the new Privacy text + AboutSlint. **Still CEO/binary-pending for ship:** used+blocked network run on the exe (CEO hand-run; wording stays "no networking code"), Win11 installer QA (tara.iss unchanged since fc225cf → M-1 fix still holds), Phase 2 installer live test needs CEO's direct OK or a VM (NOT on the CEO's machine — AppId abort-guard would fire). |
| **W-1 csage widget — reads/shows email (partial)** | `widgets-installer @ FETCH_HEAD` — `src/csage.rs` (Claude Code usage widget); **NOT on RC2 ship path** (cd9b274 has no csage) | **2 of 3 PASS; email read is a Med against the stated rule** | Manager's rule: *csage must never read/show/log email or organizationUuid.* **organizationUuid: never read/shown/logged** (grep clean — no `organiz`/`uuid`/`org` anywhere in csage.rs). ✓ **Email never logged or written to disk** — no `println`/`eprintln`/`dbg`/`log`/`writeln`/`File::`/`fs::write` in the file; the account widget keeps only a derived `name`, not the raw email; `config.rs` stores only the `csage: bool` toggle (off by default, `csage: false`). ✓ **BUT it READS email and SHOWS a derived form:** `account()` (csage.rs:77) does `let email = text("email")`, then the display `name` = `alias` if set, **else `email.split('@').next()` — the local-part** (e.g. "alumni.connect" from the CEO's account), else `account {number}`. So when a csage account has no alias, the widget renders the email's local-part on screen. Local-part is still PII derivable from the address → **partial violation of "never read/show email".** **Fix (lazy + complete):** delete the email read; `name` = `alias` if non-empty else `format!("account {number}")`. One-line change, fully satisfies the rule. **Scope:** widget runs the external `csage` binary (`github.com/MithunSidhaarth/csage`) as a subprocess with a timeout, parses its JSON; csage does any Anthropic networking (like the browser hand-off — Tara itself still has no networking code). Off until switched on. **Does NOT block RC2** (not built into cd9b274). The named branch `dev1/tara-widgets` does **not exist** on the remote; reviewed `widgets-installer` as the only widgets branch — flag if a different branch is the intended one. |
| Designer site strip (RC2) | `docs/upgrade-notes @ d61460d` — `docs/upgrade/design/tara/` v4/index.html, v4/site.js, v4/README.md, v4/real/lib-{dawn,day,dusk,night}.webp, release/releases-header + readme-banner | **PASS + 1 Low** | **External requests: none at runtime** — all CSS/JS are local (`vendor/gsap|ScrollTrigger|lenis.min.js` bundled, not a CDN; local `tara.css`/`site.css`/`scenes.css`/`*.js`); no fonts.google/gstatic/analytics/gtag/fetch/xmlhttp. The only `https://` are two **click-links** (public repo `github.com/MithunSidhaarth/tara` + the required `slint.dev` "Built with Slint" credit) and a documented relative-og:image note. **Banned/overclaim words: none in visible text** — the only hits are inside a dev authoring COMMENT listing what to keep out ("no network calls"/"free"/"safe"/"never"/Windows 10/speed+memory figures/"always on display"). **Claims vs RC2: accurate** — visible "No web browser inside / No web results of its own / No account" all true; **hand-off/DuckDuckGo copy correctly HELD** in an HTML comment ("HELD until the Reviewer confirms hand-off on the RC2 exe", cites Researcher's tara-rc2-public-text.md §3), and the held text uses "Tara has no networking code" (NOT "no network calls"); footer "Windows is a trademark of Microsoft… not affiliated" present; licence line honest ("to be announced before release" — but kit B is now decided; can update). **Images (viewed): no hard PII** — dawn/day(re-encoded)/dusk/night + releases-header + readme-banner show the Tara desktop with generic category groups (Development/Social/…), Now-playing **titles hidden**, no email/username/file-path/taskbar anywhere. **Honesty of captions is correct** (earlier S17-S20 "real capture called a drawing" note is FIXED): the WebGL **canvas** hero is tagged "A drawing of how Tara looks"; the **real** `lib-dawn.webp` is tagged "Screenshot of the early version · example information"; mid-page illustration is "Illustration, not a capture of the app · example information". The dev's own "Semester ends · Apr 2027" countdown + Most-used appear but are disclosed as "example information" (no PII, acceptable; could swap to neutral sample data). **LOW (publish hygiene):** the published page ships internal authoring HTML comments (keep-out list, the held DuckDuckGo/hand-off wording, "Do not name Aki or any browser") — viewable in page source; strip HTML comments at publish/minify. **Scope:** reviewed the files Manager named; v5-audience first-run/first-screen were not in this ask. **RC2 note:** when hand-off is confirmed on the cd9b274 exe, the held §06 copy can be un-commented (handoff.rs IS in RC2) — ping me to re-gate the un-held wording + the DuckDuckGo disclosure line. |
| **RC2 GATE — 95b3b933 (final candidate)** | `dev2/tara-rc2 @ 95b3b933` (head, PR #3) + staged binaries (tara.exe `c9531fd5…22a0` 25,547,776 B; TaraSetup.exe `13f20f4a…06e7` 10,741,599 B) | **Runtime PASS; HELD — carries P-3 (Med honesty), not the ship sha** | **Phase 1 hashes:** recompute = SHA256SUMS = .sha256 sidecars, both files ✓. **95b3b933 IS the rc2 head.** **Diff cd9b274..95b3b933 = CHANGELOG (1) + README (14) only; `app.slint` + `src/` UNCHANGED** → the exe's About text = cd9b274's (already source-verified accurate to media.rs/sysinfo.rs). README/CHANGELOG wording fixes are all honesty improvements: "never web results"→"no web results" (drops banned "never"); "Settings →"→"TARA button →" ×2 + removed the non-existent browser-picker clause (UI accuracy); "How it stays light"→"Idle behaviour"; "Small widgets"→"Optional widgets". **Phase 3 runtime (I ran tara.exe, NOT the installer, isolated TARA_CONFIG_DIR):** launched (pid 35520), **alive through full 60s = no panic** (`panic=abort` would exit); **no sockets owned by tara.exe** (no external TCP/UDP, no listeners); **nothing written to config on idle launch** (write-on-change); **render confirmed** by screenshot (8 groups + search on the sky bg); CEO config untouched. Installer stays source-only per CEO (M-1 holds, tara.iss identical since fc225cf). **HELD — P-3 (Researcher, Med honesty; I CONFIRMED against config.rs):** About "kept in memory only" + README's config.json list under-disclose what is written to disk. The full `Config` struct (all serde, nothing skipped) persists to `%APPDATA%\Tara\config.json`: **app names** moved (`overrides`), hidden (`hidden`), **starred** (`favorites`); `usage` = app name → **(launch count, last-launch unix timestamp)** — so **last-launch TIMES** are on disk; **typed text** `countdown_name`/`countdown_date` + `clock_name`; custom group names (`custom_groups`/`renames`/`group_order`); chosen `browser` .exe path. README named only "launch counts" and omits favorites, last-launch times, typed countdown/clock text, custom group names, browser path. **Scope of P-3:** it is a LOCAL disclosure-completeness gap — everything stays on the PC, **nothing is transmitted** (Tara has no networking); not a data-handling/exfil bug. **Final verdict HELD for Dev 2's fix sha:** when it lands, confirm (1) hashes, (2) the corrected About+README sentence truthfully enumerates the persisted set vs config.rs, (3) the diff is text-only (no code/ui change beyond the About string), then the runtime PASS above carries over. **Still CEO/binary-pending for ship:** used+blocked network run on the final exe (CEO hand-run; wording "no networking code"), Win11 installer QA, release-page hash = SHA256SUMS. |
| Designer About v0.1.1 mock (P-3 wording) | `docs/upgrade-notes @ ee83d7b` — `v3/settings-about-v011.html` ("Later version, not in RC2"; from Researcher's tara-about-text-check.md) | **PASS vs config.rs — resolves P-3; adopt for the RC2 fix + 2 minor notes** | Re-checked the mock's privacy wording against the full `Config` struct. **"What Tara saves" is now accurate and fixes P-3:** names "your counts and **last-opened times**" (= `usage` (count, last-launch unix)), "the groups, hidden apps and favourites you set" (= `custom_groups`/`renames`/`group_order` + `hidden` + `favorites`), "**what you type into widgets, such as a countdown's name and date**" (= `countdown_name`/`countdown_date` + `clock_name`), and "a **start-up entry for your account** if Start with Windows is on" (= the HKCU Run `startup` entry — good, discloses the registry entry, not just config.json). **"memory only" correctly scoped to the READS only** — "Song, battery, drive and wallpaper details are kept in memory only, not saved or sent" — which is exactly true per media.rs/sysinfo.rs/backdrop.rs. Good structure: split into **What Tara reads / What Tara saves / When Tara reaches out**; media disclosure moved up next to the other reads; "no networking code" + DuckDuckGo hand-off accurate; version "0.1.0"; guardrail note "No paths, registry names or UserAssist on screen; 'available', not 'free'". **This is the wording Dev 2 should port to `app.slint` + README for the P-3 fix sha.** **2 minor completeness notes (non-blocking):** (1) the stored `browser` chosen-`.exe` path is not named in "What Tara saves" (low sensitivity — the user's own app choice, not behavioral data); (2) moved-app `overrides` (app name → category) is only loosely covered by "the groups you set" — fine as a summary. **When the RC2 fix sha lands I gate the actual app.slint/README text against this, not the mock.** |
| **RC2 GATE — bc6c1255 (P-3 fix, source)** | `dev2/tara-rc2 @ bc6c1255` — "privacy: correct the About claim about what config.json saves" | **Source text-only ✓; core P-3 FIXED; HELD on residual R-1 (typed-widget-text omission) + binaries not staged** | **Diff 95b3b933..bc6c1255 = README (7) + ui/app.slint (2, the About Privacy string) ONLY; NO `src/` change** → runtime behaviour identical to 95b3b933 (my hashes/no-panic/no-socket/render PASS carries over to the rebuilt exe once staged). **Core P-3 FIXED:** the About no longer blankets "kept in memory only" — it now reads "**The song, battery, drive and wallpaper details are kept in memory only, not saved or sent anywhere**" (scoped to the READS, true per media.rs/sysinfo.rs/backdrop.rs), and adds "**what Tara saves is in config.json: your counts and last-opened times, and the groups, hidden apps and favourites you set**"; README adds "**and last-opened times**" and switches "free"→"available". The false "memory only" claim is resolved. **RESIDUAL R-1 (Low–Med honesty, incomplete enumeration — recommend one more one-line edit before final ship):** the About's "what Tara saves" list still OMITS the **typed widget text** that config.rs persists — `countdown_name`, `countdown_date`, `clock_name` (user-typed strings, e.g. a countdown's name). The Researcher's finding explicitly listed "typed countdown/clock text", and the approved v0.1.1 mock (ee83d7b) had the exact clause — "**and what you type into widgets, such as a countdown's name and date**" — which got dropped in the port. Also: **README omits favourites** (the About names them → inconsistent) and the typed-widget text; and both omit the saved `browser` .exe path (low-sensitivity, noted before). Fix is trivial (copy the mock's clause into the About list + add favourites/typed-text to README). It is now an *incomplete* list, not a *false* statement — milder than the original P-3 — but given the CEO's "no bugs" bar and that the exact wording already exists in the approved mock, recommend landing it. **VERDICT: source PASS on the P-3 falsehood fix; final RC2 verdict HELD pending (a) R-1 clause added OR CEO's explicit OK to ship with R-1 as a known Low, AND (b) the bc6c1255 binaries staged** (not yet in `work\tara-artifacts\` — gate hashes + confirm the About string compiled in when they land). |
| **RC2 GATE — 544845a9 — code PASS, HELD on 2 UI-layout bugs** | `mgr/tara-rc2-final @ 544845a9` = bc6c1255 + R-1 clause; binaries `work\tara-artifacts\544845a9\` (tara.exe 25,548,288 B `2a0e8e1c…1015`; TaraSetup.exe 10,740,731 B `f063bb26…be48`, `/DAppVersion=0.1.0`) | **Hashes/source/privacy/no-network/startup PASS; P-3 + R-1 CLOSED. HELD on V-1 + V-2 (Designer UI-layout bugs) — these change app.slint, so fixing needs a NEW build + re-gate. NOT an unconditional GO.** | **Diff bc6c1255..544845a9 = README (7) + ui/app.slint (2, the About string) ONLY; NO `src/` change** → runtime identical to 95b3b933 (my hashes/no-panic/no-socket/render PASS carries over to the rebuilt exe). **R-1 RESOLVED — verified vs config.rs:** the About "what Tara saves" now reads "…your counts and last-opened times, the groups, hidden apps and favourites you set, **and what you type into widgets, such as a countdown's name and date. If you turn on Start with Windows, Tara also adds a start-up entry for your account.**" → covers `usage` (count+last-launch), `custom_groups`/`renames`/`group_order`+`overrides`, `hidden`, `favorites`, **`countdown_name`/`countdown_date`/`clock_name`** (typed widget text), AND the HKCU Run `startup` entry. README adds "**your favourites**" + "**what you type into widgets (such as a countdown's name and date)**" to BOTH config.json lists. "Kept in memory only" remains correctly scoped to the READS (song/battery/drive/wallpaper) — true per media.rs/sysinfo.rs/backdrop.rs. **The full personal/behavioral + typed + startup set is now disclosed; P-3 and R-1 both closed.** **Remaining Low (non-blocking, non-personal):** the stored `browser` chosen-`.exe` path is still not named in "what Tara saves" — but it is the user's own explicit app choice (a path to an executable), not behavioral/personal data, and was consciously outside the agreed R-1 scope; covered by "Tara's settings". No other config field of consequence is undisclosed. **VERDICT: source CLEAN.** Final RC2 verdict pending ONLY: (1) 544845a9 binaries staged → recompute hashes = SHA256SUMS = sidecars; (2) quick re-run E2E (no panic / no socket) on the new exe; (3) render confirms the corrected About text compiled in. **Process note:** the gated sha is `544845a9` on `mgr/tara-rc2-final` — that exact sha must be what gets tagged/released (merge to the release branch), not an un-gated rebuild. **BINARY GATE RESULTS (544845a9):** **(1) Hashes PASS** — recompute = SHA256SUMS.txt = sidecars, both files (tara.exe `2a0e8e1c…1015`, TaraSetup.exe `f063bb26…be48`). **(2) Corrected About text compiled into THIS exe** — `grep -a` of tara.exe FOUND all four distinctive phrases: "what you type into widgets, such as a countdown['s name and date]", "start-up entry for your account", "kept in memory only, not saved or sent", "and favourites you set" → the P-3/R-1 fix is in the shipped binary, not just source. **(3) Startup E2E + 60s socket watch PASS** (ran tara.exe only, isolated TARA_CONFIG_DIR): launched (pid 40736), **alive full 60s = no panic**, **no sockets owned** (no external TCP/UDP, no listeners), **nothing written to config on idle**, CEO config untouched. **(4) Render:** process healthy; the screenshot caught the CEO's foreground browser because Tara runs in **desktop mode** (sits under other windows) — so About text is confirmed by the exe-embed grep (2) rather than a visual About-navigation (honest: I did not click through to the About pane). **Carries over (text-only diff, no src change):** all 95b3b933 runtime results; fonts 3 OFL no Outfit; M-1 fix (tara.iss unchanged since fc225cf); S20 AboutSlint; release.yml hardening; no-networking (CI guard + idle watch). **V-1 + V-2 (Designer UI-layout bugs, found after the binary gate — code-assessed, I could not view the shots: network/DNS down):** **V-1 (About dialog overflow, Med cosmetic, NOT a hard blocker):** the About `Frost` card is fixed height `min(640px, root.height-60px)` with its body in a plain `VerticalLayout` and **no `ScrollView`** (app.slint ~1355-1384); the now-long privacy paragraph + Licences + "Done" exceed the card, so Licences/Done render past the card's bottom at common sizes (in fact at ALL sizes, since the text exceeds ~588px usable even at the 640px cap). **User is NOT trapped** — the backdrop scrim has `TouchArea { clicked => about-open=false }` (line 1350-1353), so tapping outside closes About regardless of where "Done" renders. Still looks broken on the legal/licences surface → recommend fix. **V-2 (Look/TARA panel overflow, Med–HIGH, potentially functional):** the Look panel is fixed `height: 712px` (line 1240) with segs + 8 widget rows + the Pills including **"Quit Tara"** and "Back to desktop" (1336-1342), again **no ScrollView**; Designer observed rows Countdown..Quit rendering outside the frosted card at 2560×1600. Because this panel holds the **Quit control**, overflow is worse than V-1: if those Pills render outside the card and the panel Frost clips them, the in-app Quit affordance is compromised (mitigations: global click-away closes the panel = not a trap; OS window-close still quits — but in desktop mode Tara has no chrome, so the Quit pill is the primary quit). **Quit clickability UNCONFIRMED** (couldn't run the panel navigation / view the shot). **Both are the same root cause: fixed-height container + no ScrollView; V-1 got worse because the honesty fixes lengthened the About text. Fix = wrap each body in a ScrollView (Done/Quit pinned, content scrolls) — a small app.slint change, but it CHANGES THE EXE → new build + full re-gate.** **✅ VERDICT (revised): `544845a9` PASSES hashes/source/privacy/no-networking/startup and P-3+R-1 are closed — but it carries V-1 (cosmetic, dismissible) and V-2 (potentially hides Quit). This is NOT an unconditional GO.** Reviewer recommendation (CEO's call): **fix V-1+V-2 with a ScrollView and re-gate the new build** (matches the "no bugs" bar; the About/Look screens are the two most-seen surfaces and V-2 touches a control). If the CEO chooses to ship `544845a9` now and patch in 0.1.1, that is defensible ONLY once V-2's Quit is confirmed reachable (backdrop-close + a working quit path in desktop mode); V-1 alone would not block. **3 CEO/manual ship-time conditions (NOT code bugs — operational):** (a) used+blocked network run on the final exe (CEO hand-run; keep wording "Tara has no networking code", never "no network calls"/"never"); (b) Win11 **installer** QA on TaraSetup.exe (NOT run here per CEO source-only — needs a VM or the CEO's OK; M-1 verified in source only); (c) the Releases page must list these exact SHA256SUMS, and the **tagged/released commit must be `544845a9`** (the gated sha), not an un-gated rebuild. **Remaining Low (non-blocking, non-personal):** the stored `browser` chosen-`.exe` path is still not named in the About "what Tara saves" (user's own app choice, not behavioral data; covered by "Tara's settings"). |
| cc31512c README-only check + H-1 | `mgr/tara-rc2-final @ cc31512c` (README-only on top of 544845a9) | **README-ONLY CONFIRMED ✓; found H-1 (Med honesty, README-only)** | **README-only CONFIRMED:** diff 544845a9..cc31512c = `README.md` only (1 file, 7/-7), NO other file → the 544845a9 exe/binary verdict is unaffected. The wording changes are honest: "built and **tested**"→"built and **run**" on Win11 (drops unproven "tested"), drops "from anywhere" on Alt+Space, relabels menu "Look"→"**TARA**" ×5 to match the real button. **NEW — H-1 (Med honesty, README-only, verified vs code not Dev 2's claim):** cc31512c README (lines 111-112) STILL says "…a web search for your text (**DuckDuckGo** by default; a **Firefox-family browser runs it through its own search engine**)". But **`cfg.browser` is never set anywhere in RC2** — grep of all `src/` at cc31512c shows only the field declaration (config.rs:101) + handoff reads/comments; **no browser-chooser is wired** (no `.browser =`/`set_browser`/chooser callback in app.slint). So `cfg.browser` is always `None` → `handoff.rs` always falls back to the OS default browser and builds a **DuckDuckGo URL** for searches; the Gecko `-search` (own-engine) branch is **UNREACHABLE** in RC2. The clause describes a browser-picker behavior RC2 does not have → a Firefox/Zen user is misled (they'd expect their own engine; they always get DuckDuckGo). Dev 2 reported dropping this clause — it **did not land** in cc31512c. **Fix (README-only, no rebuild):** drop the Firefox-family clause → "…a web search for your text on DuckDuckGo." **The exe's About text is CORRECT** (it only says "a DuckDuckGo search", no own-engine claim) → H-1 has NO exe impact; fold the README fix into Dev 2's rc3-layout branch (or any README commit) before the Releases page/README publish. |
| dev1 csage re-check (W-1 scope) | `dev1/tara-foundation @ 1f2a559` — `src/csage.rs` (fa05436 + label editor 1f2a559); NOT on RC2 path | **PASS — Dev 1's claim VERIFIED vs code; W-1 does NOT apply here** | Verified against code, not the claim. The dev1 csage.rs reads **no email / organizationUuid**: `accounts` is a JSON object keyed by **slot number** (`account(key,row)` does `key.parse::<i32>()`), and the only keys read are `schemaVersion`, `accounts`, per-row `lastGood.five_hour`/`seven_day` → `pct`/`resets_at`. The `Account` struct is `{slot, five_hour, week, problem}` — **no email field, no email-derived label** (W-1's widgets-installer csage used `let email=text("email")` + `email.split('@').next()` for the label; this one labels by SLOT NUMBER "Account 1" + an optional **user-typed** per-slot label from 1f2a559). `problem` deliberately does NOT echo the raw csage `lastError` (avoids leaking internal strings) — uses generic "No reading yet". `email`/`organizationUuid` are present in the input row but never touched; unit test `never_exposes_email_or_org()` corroborates. **So W-1 is confined to the widgets-installer/dev2 csage.rs; dev1/tara-foundation csage is clean.** Not on the RC2 path. **W-1 FIXED & CLOSED @ `dev2/csage-slot-labels 1ee0e7d` (2027-01-01):** csage.rs-only diff (+4/-6); the `text("email")` read and the `email.split('@').next()` local-part label are both removed; `account()` now sets `name = alias if non-empty else format!("account {number}")`; the `Account` struct has **no email field**, so no surface can display it; grep finds no email/organizationUuid/org/uuid read anywhere on the branch; test `account 2` (fixture has an email, no alias) asserts `name == "account 2"` — email ignored. Rule "never read/show/log email or organizationUuid" now fully met. **Forward note (if this widget ever ships):** the per-slot label is user-typed text persisted to config — disclose it alongside the other typed-widget text (same class as countdown name), but it is the user's own label, not PII-from-email. |
| **RC3-LAYOUT re-gate — ce391b48 (source)** | `dev2/tara-rc3-layout @ ce391b48` = cc31512c + f0a737a0 (app.slint ScrollView) + ce391b48 (README H-1); binaries staging | **SOURCE PASS — V-1/V-2/H-1 all fixed, layout-only; binary half pending** | **Diff cc31512c..ce391b48 = README.md (7) + ui/app.slint (23) ONLY; NO `src/` logic change** → privacy/handoff/startup logic unchanged from the gated 544845a9 code. **V-2 FIXED (structural):** Look panel card height `712px` → `min(712px, root.height - 104px)` (now fits the screen at 768/720/614), settings rows wrapped in a `ScrollView { vertical-stretch: 1 }`, and the **`Back to desktop` / `Quit Tara` row is OUTSIDE the ScrollView → PINNED** at the card bottom, always visible → Quit reachable at all heights. **V-1 FIXED (structural):** About body (tagline→AboutSlint→Privacy→Licences) wrapped in a `ScrollView { vertical-stretch: 1 }` with the **`Done` Pill pinned OUTSIDE it**; card stays `min(640px, root.height-60px)`. **P-3/R-1 intact:** all 4 corrected-About phrases still present in source (the wrap moved the Text nodes, did not edit them). **H-1 FIXED:** README drops the dead "Firefox-family runs its own search engine" clause → "…a web search for your text on **DuckDuckGo**." (accurate — RC2 never sets cfg.browser). `ScrollView` imported from std-widgets. No Claude trailers (Manager checked). **BINARY HALF:** staged `work\tara-artifacts\ce391b48\` (tara.exe 25,661,952 B `50a2b95c…b926e3`; TaraSetup.exe 10,763,782 B `fdf05743…ef897f`). (1) Hashes: recompute = SHA256SUMS, both ✓. (2) P-3/R-1 About text: all 4 phrases found in the exe via `grep -a` ✓; H-1 is README-only (the exe About never carried the Firefox clause). (3) Health E2E (tara.exe only, isolated config): alive full 60s = no panic (ScrollView compiled + runs), no sockets, nothing written on idle, CEO config untouched. (4) Reachability at 768/720/614: NOT independently confirmed by me — in desktop mode Tara renders under other windows, so a full-screen capture shows only the CEO's foreground apps (private), not Tara; I removed that step rather than capture the CEO's screen. **Reachability is therefore NOT yet empirically verified by me at those heights — it rests on (a) the source logic (action row outside the ScrollView + card `min(712|640, screen−104|60)` keeps Back/Quit/Done pinned within a screen-fitting card) and (b) Dev 3's window-scoped harness `panel-reachability.png`, which is the DEFINITIVE re-test and has NOT yet re-confirmed the fix.** Carry-over (no src/installer change): `/DAppVersion`, M-1 (tara.iss unchanged), fonts, AboutSlint, no-networking. **STATE: my source + binary + health checks PASS; this is NOT a ship GO — it remains HELD until Dev 3's harness re-confirms Quit/Done reachable at 768/720/614, plus the 3 CEO/manual ship-time conditions. If confirmed, the gated ship sha is `ce391b48` (must be the tagged commit).** |
| **RC2 (PENDING — public build)** | rebuilt from `dev2/tara-features` (commit TBD) | **superseded by RC2 GATE row above** | Manager decision 2026-12-31: `f2298313` can't ship (no About/AboutSlint for kit B), so the **public build is RC2**. **Scope IN:** RC1 + startup option (incl. my S19 LOW fix) + Gecko-aware handoff + in-app privacy string + About/Licences screen + Slint credit. **Scope OUT (must NOT appear in site/README/Releases):** hotkey setting, looks picker / 10 looks, deferred widgets. **My RC2 gate = RC1 gate + handoff re-gate + S20 About + doc-scope check:** (1) recompute hashes vs sidecars; (2) gate the branch source + confirm handoff.rs is IN; (3) E2E (no panic, isolated config, hotkey-taken fallback); (4) automated idle socket watch; (5) re-gate `handoff.rs` (B-1 checklist + the new Gecko-flag/`is_gecko_family` fix); (6) S20 AboutSlint wired (in-app screen + slint.dev link via safe handoff + combined licence page + "Made with Slint" badge on download page); (7) **doc-scope honesty:** README/site/Releases must not mention the hotkey setting, looks picker/10 looks, or deferred widgets. **Already-spotted doc-scope fix:** `first-run.html` "Change the keys" state implies a hotkey setting RC2 lacks — **must be removed/gated** before RC2 docs publish; also sweep README/v4/settings for looks-picker + extra-widget mentions. Networking wording stays "Tara has no networking code"; used+blocked run waits for CEO hand-run. |
| **RC1** | `dev2/tara-rc1 @ f2298313` + staged binaries (tara.exe `ed32ff0b…043e` 25,415,680 B; TaraSetup.exe `c83a7684…b3ed` 10,715,639 B) | **PASS (code + artifact) — 2 CEO blockers** | **Hashes:** recompute = claim = `.sha256` sidecars, both files ✓ (non-reproducible; pins this build). **Source:** only delta vs gated integration (`b181adf`) is the fonts tidy (`f2298313`) — drops orphan `OFL-Outfit.txt` + lowercase case-dup `OFL-bricolagegrotesque.txt`; `ui/fonts` = exactly 3 OFL (BricolageGrotesque/Geist/GeistMono, canonical headers) + 5 TTF, **all imported AND used** (Bricolage titles, Geist default/body, Geist Mono digits); installer ships `OFL-*.txt` + `THIRD-PARTY-LICENSES.txt` → `{app}\licenses` (4 files; fonts embedded in exe so only licences ship — OFL-compliant). Clears the old type pre-ship (mono+Bricolage TTFs now present). **bugfix-a A-1/A-2/A-3 all present** in the shipping tree (36px icons+clip; `max(0,root.sec)` + `"Geist Mono"` countdown; day-arc geometry) — **and visually confirmed by Dev 3 on this exact exe** (hash-matched `ed32ff0b…`): A-2 "02:02" real colon in Geist Mono (stray dot gone), A-1 Most-used 2×2 clamped off the bottom edge, A-3 day-arc "05"/"21" end labels both inside the pane. **E2E:** built exe ran 8s, no panic, graceful hotkey fallback, isolated `TARA_CONFIG_DIR` (CEO config untouched), no stray writes. **Network:** automated ~60s idle watch → no external TCP/UDP sockets owned by tara.exe (first signal only). **Note:** `handoff.rs` ABSENT → the browser hand-off (B-1) is NOT in RC1; browser feature not shipping. **RELEASE GATES (not code):** (1) L-1 — Manager-directed **kit B** (recorded Manager-directed, not CEO-confirmed); wire AboutSlint + "Made with Slint" badge + combined licence page, then I re-gate vs S20. (2) Networking — pre-release wording is only "Tara has no networking code" (CI denylist + review + idle watch); the used+blocked run claim waits for the CEO's hand-run. **NEEDS-BUILD visual confirm:** Bricolage family-name match vs TTF name table, config round-trip (write-on-change), start-page/looks render. |
| S18 perf (Dev 3) | perf/lag harness on RC1 exe `ed32ff0b…` | **PASS (measurable thresholds) + notes** | idle CPU **0.01%** <1% ✓; memory growth **0.2%** over 20 open/close cycles <5% ✓ (no leak); open **52 ms** median <150 ms ✓ **but a minimize→restore proxy** (QA build has Alt+Space off) — real global-hotkey open latency is NEEDS-BUILD. **Informational, no CEO threshold:** idle working set **~294 MB** (high for a launcher — Slint + embedded fonts + icon bitmaps), cold start→window-visible **2536 ms** incl. the Windows AppsFolder scan (user-noticeable; recommend a loading state or async first-paint). Per-frame p95 while animating **not externally measurable** without an in-app frame counter — flagged, honest, not faked. 30-min `TARA_HOUR` soak (per-phase mem/CPU) running — gate when it lands. |
| Designer S17-S20 | `docs/upgrade-notes @ afb39a5` — v3/looks.html + looks-data.js (10 looks), settings-looks, v5-audience/first-run, slint-tokens.md, v4 mobile/claims | **PASS (spec) w/ 1 BLOCKER + 1 Low** | **S17 looks contrast: PASS** — independently recomputed all **10 looks** (dawn/ember/terminal/midnight/paper/forest/harbor/sunset/graphite/high-contrast) via WCAG sRGB math on looks-data.js: every text pair (text/text-2/dim/accent-small) ≥4.5 and accent-graphics ≥3 at the worst bare glass stop; **0 failures**; tightest paper acc-gfx **3.98** (≥3, and `paper` is marked `later:1` — **confirm 10 vs 9 ship**). Ember/Terminal match my prior gate. Light-text looks: bare lightest glass is the true worst point (chip only darkens → helps); chip-on-top worst-point otherwise is the Designer tool's domain, my bare-glass pass corroborates with headroom. **slint-tokens.md** honest ("nothing built/seen in Slint"). **first-run.html** (S16): clean — state 1 is just Alt+Space, "Change the keys" offered, no web/privacy claims to contradict. **NEEDS-BUILD:** Slint render + placement/clips on real shots (S17) per look — only Dawn shot so far. **C-1 (copy vs shipped build / honesty) — CLOSED via option (b).** Was: v4 §06 copy "When you type a web address or a search and press Enter, Tara hands it to your browser…" described the hand-off (`handoff.rs`), ABSENT from RC1 (`f2298313`). **Verified closed** on the current v4/index.html (main clone): those sentences are now in an HTML comment ("PUT BACK WHEN BROWSER HAND-OFF SHIPS (handoff.rs, not in RC1)… Needs Reviewer confirmation first"); visible chips ("No web browser inside / No web results of its own / No account") are all true for RC1. The comment correctly routes the restore back to me. **Low C-2 (DuckDuckGo disclosure):** once handoff ships, the copy never names DuckDuckGo as the fallback search engine when no browser is configured (only the no-browser path; a configured browser uses its own engine). Not false — "your browser does the connecting" ✓ and "Tara does not keep what you type" ✓ both match `handoff.rs` — but for a privacy-first product, recommend one line disclosing the DuckDuckGo fallback. "No web browser inside" / "No web results of its own" are defensible (Tara renders none). |
| README #7 (Dev 2) | `dev2/tara-features @ 5289aca` — honest claims + Privacy section | **PASS (accurate to features-branch code) + scope caveat** | Privacy section states only what the code does: "How often you open each app" = Windows UserAssist keys under HKCU + Tara's own config.json tally (matches `usage_counts()` in windows.rs + config counts); settings list matches config.rs; "no networking code / opens no connections" true; the one outward action (Enter, no local match → default/chosen browser on the URL or a **DuckDuckGo** search; "your browser does the networking, Tara only hands it the text") matches `handoff.rs`. Known-limits restored (unsigned/SmartScreen, Alt+Space global + only hotkey); **"zero idle work" overclaim dropped** (good). `startup` added to config list. **Scope caveat (same family as C-1):** this README describes the hand-off + the 9/10 looks, which are on the **features branch, NOT in the RC1 binary (`f2298313`)**. The README shipped at the RC1 tag must match the RC1 binary — **confirm the public build is rebuilt from the features branch (handoff + looks in), else gate the hand-off/looks copy out of the RC1 README.** Not a false-statement finding about the code; a build-vs-docs consistency gate the CEO/Manager must resolve. **UPDATE `@ dda2ef1` (re-audit-4) — supersedes 5289aca, PASS:** no-network claim correctly **scoped to "Tara itself"** (line 87/105); unmeasured **"few MB" dropped**; **DuckDuckGo disclosed** ("DuckDuckGo by default; a Firefox-family browser runs it through its own engine") → **C-2 resolved for the README**; Licence section = MIT + Slint royalty-free + fonts OFL 1.1, consistent with the About screen + installer. "Little runs while idle" replaces the dropped "zero idle work". Same build-vs-docs scope caveat stands until the public build is confirmed = features branch. |
| Releases/About (Designer) | `docs/upgrade-notes @ 48f5cdf` — releases-header.html/.png + re-shot settings-about.png | **PASS (spec)** | **Releases header:** 5 lines all true in RC1 ("shows apps behind your windows", "Alt+Space type Enter", "finds apps by name or initials", "apps you open most come first" = usage ranking, "no account") — none mention the hand-off, so no C-1 issue; caption "Screenshot of the early version" honest; **no personal names** (generic folder labels, app icons only). **Hero provenance:** the header's right panel = the real RC1 capture `shots/real-rc1/hero-lib-dawn.png`, which visibly shows all three RC1 fixes (Now playing **02:02** real colon=A-2, day-arc **05→21** labels inside=A-3, Most-used 2×2 clamped=A-1), matching Dev 3's hash-verified (`ed32ff0b…`) capture — consistent (a PNG can't be cryptographically bound to an exe, but it shows exactly the RC1 fixes). **About/Licences re-shot:** kit B in-app wiring correct — "About Tara" v0.1, MIT for Tara, **"Built with Slint" row + slint.dev link (§2(a) AboutSlint)**, Slint royalty-free entry, fonts OFL 1.1 (3 families); honest captions ("text comes from files in the build… cannot drift"); no PII (GitHub URL is the public repo). **NEEDS-BUILD** (these are mock renders). **Pre-ship flags the mock itself raises:** Bricolage reserved-font-name check, exact Slint credit wording, and confirm the About version string (0.1) matches the shipped build. |
| S19 startup (Dev 2) | `dev2/tara-features @ 296658f` — start-with-Windows + start-hidden | **PASS (code-verified) + 1 Low** | All S19 criteria met: **off by default** (`config.startup=false`; "fresh install never adds itself until the user asks"); **per-user HKCU** `…\CurrentVersion\Run`, `KEY_SET_VALUE`, **no admin/elevation**; stored value = **quoted absolute path** from `std::env::current_exe()`, `run_value()` wraps in quotes, **no args appended** (quote-injection impossible — `"` illegal in Win paths); **toggle-off → `RegDeleteValueW`** (ERROR_FILE_NOT_FOUND = success, idempotent); value name `"Tara"` shared with installer/uninstaller; **nothing stored beyond the toggle** (start-hidden reuses existing `config.mode`). 3 Rust quoting tests (spaces/no-spaces/no-flags), 33 total green (Dev-2-claimed). **Low (not a blocker):** `main.rs on_set_startup` discards `set_enabled()`'s bool and always persists `cfg.startup=v` — if the registry write fails or `current_exe()` errors, the toggle reads "on" with no Run entry (silent drift). Surface the bool (revert toggle / show error). **Installer checkbox + uninstall removal land on the installer branch — gate there.** |
| B-1 re-gate (Gecko) | `dev2/tara-features @ 8d16117` — Mozilla CLI flags only for Firefox-family | **PASS (code-verified)** | `is_gecko_family(exe)` (file-stem vs 9 Gecko names: aki/firefox/librewolf/waterfox/floorp/zen/palemoon/basilisk/icecat) now branches the spawn — every branch still passes **one validated arg that never starts with `-`**: Gecko URL `-new-tab <url>`; **non-Gecko URL bare `<url>`** (validated, starts with `h`); Gecko search `-search <term>` (dash-stripped); **non-Gecko search bare `<https://duckduckgo.com/?q=…>`** (the fix — Chrome/Edge have no `-search`); no-browser fallback = `open_url_default` with validated https. No shell/`format!`/`raw_arg`; nothing typed stored. Mis-detection is at worst a functionality issue (wrong engine/flag), never injection. `gecko_family_detection` test covers Gecko + Chrome/Edge/Brave. 14 handoff tests. **B-1 holds under the Gecko change.** |
| S19 LOW — FIXED | `dev2/tara-features @ 8d16117` — `on_set_startup` + `startup::resolved_state` | **FIXED & code-verified** | My S19 LOW (silent config/registry drift) is fixed: `on_set_startup` captures `previous`, computes `ok` from `current_exe()` + `set_enabled()`, warns on failure, and `resolved_state(previous, requested, ok)` persists the requested value only when `ok` (else keeps previous). 4-case unit test `resolved_state_keeps_previous_on_failure`. |
| Dev 2 handoff (B-1) | `dev2/tara-features @ 1c2aca3` — `src/handoff.rs` browser hand-off | **PASS (code-verified)** | Gated against B-1 + `tara-handoff-api-notes.md`: pure `decide()` → `OpenUrl`\|`Search`\|`Refuse`; http/https only, every other scheme + drive/UNC path + bare `*.exe` refused; one `.arg()` each (no shell/`format!`/`raw_arg`); `verified_exe()` canonicalizes + requires `.exe` (blocks `.bat`/`.cmd`/`.lnk`, CVE-2024-24576); leading `-` stripped so no argv starts with a flag; URL needs host, rejects `user:pass@`, length-capped, control/quote/space/backslash rejected; fallback `ShellExecuteW "open"` reached only with pre-validated https. `config.rs` stores only the browser path; **nothing typed logged or stored** (`main.rs on_handoff` → `perform()` → clear). 13 unit tests read, assertions correct (all hostile blockers 3/4/5/7/9/10/11/12 covered). **Residual (non-block, needs build):** 22-case live run vs real `aki.exe` → RC1/CEO manual follow-up; `cargo test` green is Dev-2-claimed (not re-run here — tests verified by read). |
| Designer settings | `v3/settings.html` (About+Slint, Licence, hotkey, browser chooser, 3 looks) | **PASS** (spec) | Honesty strong — everything unbuilt labelled ("nothing built in Slint"; hotkey/chooser "unverified"). Chooser security design correct: http/https allowlist, rejects file:/javascript:/UNC/bare paths, address passed as **one argument** (no shell string), nothing typed persisted, no self-preference, demos refusing cmd.exe. Hotkey: "Needs a modifier" (bare-key reject) + "Reserved by Windows" (Win+L) states present. Contrast inherits verified tokens (buttons dark-on-accent, worst 5.50:1). **Security is a spec → build-condition B-1** (no browser code in af9a8fc). |

## DEV1 LOOK-SYSTEM QUEUE (cont.) — widget re-theme drops

Base `32fbfd6` (f7f94ab merge). Both GUI-unverified here (Dev 3 shoots under each look); source gate only.

| Commit | Scope | Verdict | Notes |
|---|---|---|---|
| `2163931` | Countdown flap board re-themes via Look tokens (§6.3c r4) | **PASS** (source) | Dawn gated `Look.fixed ? token : original` → dynamic Dawn (fixed=false) falls to the exact v0.1.0 literals (`#2f2c29`/`#24211e` gradients, `#ece5d4` digits, `#0000008c` hinge all still present). Decorative `bloom`/`track`/`chip` added to Look global; defaults = Dawn values + `lk`=DAWN for dynamic Dawn → reproduces exact values. `Digit.fg`/`FlapDigit.fg` widened `color`→`brush` (defaults unchanged). No new reads/claims; **0 QA hooks**. Rim stays universal black edge. NEEDS-BUILD for fixed-look render. |
| Ship branch `bed80d31` batch — merge `994ac2a2`, installer `ebdf8ab`, hint `30e6c4c`+`f347aa86`+`0efb79d` | v0.1.1 ship-branch assembly | **PASS** (all) | **Merge `994ac2a2`** (dev1 15d6c20+9efb130 into v011-fit): clean, no conflict markers, **0 Claude trailers**, 9-kind csage arrays intact (`WIDGET_KINDS[9]`, `[-1i32;9]`, guards `0..9`), no commit dropped, brings in the already-gated release-notes + README/About. **Installer `ebdf8ab`** (Pascal `KillRunningTara`): correct `Exec` sig, `{sys}\taskkill.exe` (no PATH hijack), `/IM tara.exe /F` with **no `/T`** and no other process names, `ResultCode` 128 (nothing running) does **not** abort, `Sleep(500)` to release handles, **non-elevated → this user's processes only**, correct `PrepareToInstall`/`CurUninstallStepChanged`. **`/F` does NOT risk unsaved settings** — Tara `cfg.save()`s on **every** change (~18 on-change handlers). **CI-compiled green** (run 53134069960); runtime install/uninstall-over-running-Tara still NEEDS-BUILD. **Hint `30e6c4c`**: no new file read / network (config field + no-TouchArea Rectangle); **migration-safe** — `#[serde(default)]` is container-level on `Config`, so an old config.json without `altspace_hint_count` → 0; `note_altspace_hint()` <3 then never, **increment is `save()`d** so it persists, unit-tested; shown on launch-recede, cleared in `toggle_front`/go_back. **Hint anchor `f347aa86`/`0efb79d`**: per-layout placement — I viewed `hint-monolith-1366x768.png` (pill "Alt + Space brings Tara back" fits, clear of the panel top-right); Manager viewed all 4 layouts clear. |
| `cca40b2` + **fix `726ba12`** (v011-fit) | Monolith two-axis scroll + label-cut fix | **FIXED (pixel-confirmed)** — I viewed the re-shoot `964c6e65` | **HOLD RESOLVED.** Fix `726ba12`: Caption gets `overflow: elide` on both the shadow copies and the main text (Caption width is already fixed → **no geometry change anywhere**, just right-truncation, safe for all 6 Caption call sites incl. Shelves group names); Monolith app-grid tiles inset **+6px** inside the clip so the centred label box (AppIcon label x:−22, width size+44 = 10px wider than the 100px tile) clears the clip's left edge. **I viewed `mono-scroll-800x520.png` (964c6e65):** "Visual Studio Code" **full on the left** (no "/isual"), "Windows PowerS…" **right-elided with ellipsis** — no left-cut. **Ribbon checked** (shares Caption, uses AppIcon label:true): no clip around its tiles, so the elide only prevents overflow/overlap — safe, benefits. 0 QA hooks. NEEDS-BUILD: wheel propagation + compile (same as the other scrolls). Original HOLD was: scroll logic correct but the new app-grid `clip:true` left-cut "Visual Studio Code" → "/isual Studio Code" (shot-caught). | **Scroll logic is correct**: two independent clip+offset+clamp scrolls, strides unchanged (cat 44 / grid 116, icons 66px → no shrink §4.5), both clamped, **category switch resets `mono-app-scroll=0`** (grid can't be left scrolled out of view), no open-folder so no origin to thread, pixel-identical when content fits, no conflict markers, 0 QA hooks. **BUT** — per the shot-review rule I viewed `mono-scroll-800x520.png`: the new app-grid `clip: true` **horizontally clips the app labels at the grid edges** — "Visual Studio Code" is cut on the **left** ("/isual Studio Code"), right tiles show "Windows PowerShe…". A **left-cut** label rules out pre-existing right-elide; the new grid clip is slicing a centered label that overflows its 100px tile. **Regression from this commit.** **Fix before PASS:** inset the tiles within the clip or pad the clip horizontally so centred labels aren't cut (or elide labels consistently from the right, never the left), then re-shoot. The category list itself scrolls correctly ("More" half-visible at the bottom = expected). |
| `df0d011` + `9efb130` + `15d6c20` | v0.1.1 **release text** — version bump, README + About wording, release-notes draft | **PASS** (source) — honesty/claims gate | **`df0d011`**: version 0.1.0→0.1.1 in Cargo.toml + Cargo.lock (tara entry) + installer `AppVersion`; **AppId unchanged**; About reads `CARGO_PKG_VERSION` so it follows. **csage privacy text verified against code:** csage.rs reads **one file** (`%USERPROFILE%\.csage-backup\cache\usage.json`, matches README), the `Account` struct has only `slot`/`five_hour`/`week`/`problem` — **no `email`/`organizationUuid` fields** (serde can't expose them), with a `never_exposes_email_or_org()` test whose fixtures include email/org. So "slot number + your label, never email/org, figures in memory, labels in config.json" is accurate. **Reveal-vs-startup wording correct:** docs say "when Tara **starts**" for the wallpaper (backdrop.rs reads **once at startup**, not on the reveal edge — confirmed) and "when Tara **opens**" for csage/System (which DO re-read on reveal, no polling — main.rs:362/1070) — a deliberate, honest distinction. **Release notes (`15d6c20`):** banned-claim scan clean (no never/free/safe/light/small/fast/figures); Win11 "built and run", Win10 "not verified" ✓; unsigned + SmartScreen + SHA256SUMS honest ✓; wallpaper-startup limit accurate ✓. Two "free"s (Dev 1 flagged) — benign, my call OK: "middle free" (spatial, pre-existing context), "royalty-free" (Slint licence proper name). **Note (non-blocking):** the absolute "sends nothing over the network" rests on static review (source-grep tripwire + no net crates + `panic=abort`), not a runtime capture (hand network test waived for 0.1.0) — consistent with the shipped 0.1.0 posture; a hand network test before 0.1.1 ship would make it bulletproof. |
| `f16a6059` (= `c057653` + merge of `96e0f57`) | Shelves vertical scroll §4.3 + **merge brings the Seg fix onto v011-fit** (closes the routing gap I flagged) | **PASS** (source) | **Merge clean:** no conflict markers; Seg stays reverted (no `swatch` prop, no `Seg` passes `swatch:`), LookSeg + look-swatch-fills + eff-layout + lib-clip all present, **no leftover 8-array / `(0..8)` widget loop**. The Seg-overflow fix now lives on the shipping branch — **routing gap closed.** **`c057653` Shelves scroll:** same clip+offset+clamp pattern as the gated Library scroll — `sh-rows=max(left,right)`, both columns in one `shelf-clip` offset by `sh-scroll` (scroll together), stride 122 + icons 56px unchanged (**no shrink §4.5**), wheel + PageUp/Dn gated on `eff-layout==1` (no fallback-key conflict), scroll-max arithmetic internally consistent, **open-folder origin threaded with `sh-scroll`** so the folder-open animation starts at the card's real on-screen position. No Dawn/fit regression (scroll engages only when rows overflow). 0 QA hooks. NEEDS-BUILD: wheel propagation through the background TouchArea (same unverifiable-from-source caveat as Library scroll) + compile; Dev 2 shot `shelves-scroll-1100x700.png`. |
| `6064c37` + `96e0f57` | **FIX for the Seg-overflow High** — revert Seg to v0.1.0 + dedicated Theme-only `LookSeg` | **FIXED (pixel-confirmed)** — I viewed `seg-fixed-1366x768.png` | **`6064c37`** reverts the `Seg` component **byte-exact to v0.1.0**: swatch props (`swatch`/`swatch-fill`/`swatch-rim`) and the `HorizontalLayout→VerticalLayout` wrapper removed, body back to the bare `Text`. Verified **no `Seg` instance passes `swatch:` anywhere** → every non-Theme row (Layout/Icons/Background/Mode/size-segments) returns to original width (criterion 1 ✓); the ~42px inset loses its cause (criterion 2 ✓, pixel confirm = re-shoot). **`96e0f57`** adds a Theme-only `LookSeg`: two rows of 3 (row1 Dawn/DawnFixed/Ember `[i]`, row2 Terminal/Midnight/Forest `[j+3]` — matches `name_of`), **stretch-to-equal** (Rectangle children split the row width, can't overflow → criterion 3 ✓), swatch from look.rs models preserved + an **overlaid** 2px `Look.accent` selection ring (absolute-positioned, adds no layout width → criterion 4 ✓). No new reads; 0 QA hooks. **Residual for Dev 2 re-shoot (NEEDS-BUILD):** (a) ~42px inset gone + no Seg row clips; (b) longest label **"Dawn Fixed"** has no `elide`/`wrap` — confirm it doesn't clip in its ~100px stretched third. |
| `cd91565` + `c48d0394` | v011-fit nit-fixes then **merge of dev1/tara-foundation** into Dev 2's line + **9-kind reorder** (csage = kind 8) | **PASS** (source) | **`cd91565` closes all three items I flagged:** (1) `sh` now reads `eff-layout` (Shelves-fallback bar → 52px, was 50px); (2) down arrow `dimmed: pos < 0 \|\| pos >= on_count-1` → an OFF widget dims **both** arrows; (3) a11y — `ArrowBtn` gets `accessible-role:button`, `accessible-label`, `accessible-enabled:!dimmed`, guarded `accessible-action-default`, instances labelled "Move up"/"Move down". **`c48d0394` merge clean:** no conflict markers; both lines' features coexist (eff-layout, `lib-clip` scroll, `look-swatch-fills/rims`, Midnight/Forest picker, a11y ArrowBtn). **9-kind correctness:** `WIDGET_KINDS[9]` with `claude_usage` at index 8; `kind_size`/`kind_pos` = `[-1i32;9]`, guards `(0..9)`, UI arrays `[-1×9]`. **csage renders** (`if tile.kind==8: CsageWidget`, line 653) and **reorders** (covered by the 9-array + guard; OFF csage → pos −1 → both arrows dim). No residual 8-array or Rust `0..8` loop (remaining "0..8" are inclusive-range comments = 9 kinds). Re-confirms the dev1 commits I gated individually (b2024c5/f79e939/cb6a74d/eb1a08a/3713339) present post-merge. 0 QA hooks. NEEDS-BUILD: compile (merge + 9-kind) + Dev 3 shots (csage reorder, a11y tree, fallback `sh` at <936px). |
| `3713339` (dev1) | Welcome wordmark `font-weight` 300→400 — dev1 copy of `0975cb3` | **PASS** (source) | Byte-identical change to the already-gated `0975cb3` (same literal + comment, line 1815 on dev1 vs 1742 on v011-fit). No Geist-300 import/residual at this sha → v0.1.0 already fell back to 400, so no visible change. Same F6-residual close landing on dev1/tara-foundation too. 0 QA hooks. |
| `4b6b5c02` | Shelves fallback to Library rule below 936px (polish-spec §4.4, app.slint only) | **PASS** (source, w/ Low finding) | `eff-layout = (layout==1 && width<936px) ? 0 : layout` — only narrow Shelves falls back; Monolith/Ribbon pass through; **saved `layout` unchanged** (session-only). **No v0.1.0 regression**: eff==layout for default Library (0) and for Shelves ≥936px; only the previously-overlapping narrow-Shelves case changes (the bug §4.4 fixes). Correctly re-keyed: `sx`/`sy`/`sw`, PageUp/Dn scroll, `lib-clip` visible + tiles shown, both Shelves grids (`eff-layout==1`, so they hide in fallback — no double-render), Shelves widget stack, Library right rail. No new reads; 0 QA hooks. **Finding (Low) — incomplete thread-through:** `sh` (search-bar height) still keyed on `layout`, not `eff-layout`, so the fallback bar is 50px (Shelves) instead of Library's 52px — 2px cosmetic mismatch; thread `sh` through `eff-layout` too. NEEDS-BUILD: Dev 3 shot at <936px (clean fallback, no column overlap, scroll works). |
| `0975cb3` | Welcome wordmark `font-weight` 300→400 (spec §2.1 / F6 residual, one literal) | **PASS** (source) | Closes the **wordmark half of F6** (digit half was `b2024c5`+`cb6a74d`). Confirmed at this sha: **no Geist-300 import, no Geist-300 ttf, no other `weight:300` left.** So v0.1.0 requested 300 with only 400/500/600 imported → already fell back to the nearest real face (**400**); making the request explicit 400 produces the **same render** — Slint picks the nearest real face and does not synthesize a lighter weight. **Not a visible change; no Designer sign-off needed** (the relayed "changes the stroke slightly" is not borne out — that would require a synthetic-300, which the renderer doesn't do). One literal, no new reads, 0 QA hooks. NEEDS-BUILD: optional before/after wordmark shot to confirm the nearest-face fallback (Dev 3). **F6 now fully closed.** |
| `eb1a08a` | Theme swatch fills/rims built in Rust from look.rs (`by_name`/`name_of`), app.slint reads them — no hardcoded hex | **PASS** (source) | **Closes my `f79e939` swatch-drift nit.** fill = `lk.g2`, rim = `lk.rim.0` + alpha `round(lk.rim.1·255)`. **Verified all 6 byte-identical to the old hardcoded swatches**: g2 — Dawn `2b2434`, Ember `2a0c09`, Terminal `08130c`, Midnight `151f38`, Forest `132a1d` (all exact); rim alpha — Dawn `.42→0x6b`, Ember `.55→0x8c`, Terminal `.45→0x73`, Midnight `.40→0x66`, Forest `.38→0x61` (all match old `6b/8c/73/66/61`). So zero visible change; single source now (look.rs), can't drift. No new reads/claims; 0 QA hooks. NEEDS-BUILD: `model()` compiles with color/brush models + picker renders (Dev 3). |
| `202938b` | Reorder-arrow polish: `ArrowBtn` 32px hit / ~16px glyph, dimmed+non-interactive at list ends; Rust publishes `widget-kind-pos` + `widget-on-count` (v011-fit) | **PASS** (source) | Dimming logic correct: up `pos<=0`, down `pos>=on_count-1`; **mid-list widget → neither dimmed** (the "both-active" row Manager flagged is right by logic; the manual check is visual only). `ArrowBtn` meets Designer spec — 32px hit square, 16px glyph, `opacity:0.3` + `TouchArea.enabled:!dimmed` + default cursor = dim AND non-interactive. **No v0.1.0 Dawn regression** — reorder arrows are v0.1.1-new (`f7f94ab`), not in the ship build; `kind_pos`/`on_count` derived from the existing saved `list` (no new reads, no OS/network), `widget_kind_index` bounds-guarded `(0..8)`. 0 QA hooks. **Nits (Low):** (a) an OFF widget (pos −1) dims ↑ but leaves ↓ active — click is a harmless `move_widget` no-op; cleaner to dim both when off; (b) `ArrowBtn` has no `accessible-label` ("Move up"/"Move down") — old `Seg` was also unlabeled (not a regression), but this is the moment to add it. NEEDS-BUILD: Dev 3 shot `reorder-dim-1366x768.png` + the mid-list both-active manual check. |
| `cb6a74d` | FocusDial hub numeral → Geist Mono 700 (was Geist @800 fallback) | **PASS** (source) | 1-line fix; **closes the `widgets.slint:968` hub-n residual I flagged on `b2024c5`**: was `font-weight:800` on default Geist (800 unimported → fallback to 600), now `font-family:"Geist Mono"; font-weight:700`. Within spec (num-s line 83 = "Display or Mono"; 700 is the specced Mono digit weight). Visible Dawn change (fallback-600 → Mono-700) consistent with `b2024c5`/F6 — honestly in the commit title. 0 QA hooks. NEEDS-BUILD: Slint weight-700 matching. |
| `f79e939` | Wire Midnight/Forest into picker (`by_name`/`name_of` slots 4/5) + 6-entry Theme Seg row w/ §6.5 swatch dots | **PASS** (source) | **Dawn unchanged**: `by_name` default arm `_ => (0,&DAWN,false)` untouched; Midnight/Forest palettes byte-for-byte unchanged (only comments + two match arms added). Round-trip test extended `0..6`, asserts both new looks fixed + own palettes. **AA**: Midnight/Forest already AA-proven (`every_look_meets_aa` + Month ink/paper recomputed 15.13/15.20); swatch dots are decorative graphics (3:1 guideline, not 4.5 text). **About wording still matches** (Manager check): line 1548 says "your layout and **look choices**" — generic, no count/name list, so 6 looks doesn't stale it. Swatch opt-in (`swatch:false`, dot 0px + spacing 0px when off). Dawn/Dawn-Fixed dots share `#2b2434`/`#ffd6c46b`. **Caveat 1 → FIXED (pixel-confirmed) @ `6064c37`+`96e0f57`.** See the dedicated fix row below. **I viewed the re-shoot myself** (`seg-fixed-1366x768.png`, PrintWindow, 1366×768, f16a6059): Layout "Ribbon" full, Icons "Mono" full, Background "Live desktop" full, left inset normal, panel within width, Theme picker two rows of 3 with all six names + dots and "Dawn Fixed" full, accent ring on selected Dawn. **High CLOSED.** Was a CONFIRMED High regression: My NEEDS-BUILD flag was borne out: Dev 2's before/after build shots show the Seg `Text` re-wrap (bare-child → `HorizontalLayout→VerticalLayout`) **widened every Seg row**, so the 360px Settings panel now **overflows** — Layout row clips ("Ribbon"→"Ribb"), Icons row cut ("Mono…"), and the 6-look Theme row overflows. Root cause: the centered `HorizontalLayout` sizes to its content's preferred width rather than staying within the old bare-`Text` footprint, widening each Seg. Build shots: `docs/upgrade-notes @ f34c8f8`. Scope is wider than first reported — AFTER also clips **Background** ("Live deskto…") and the whole panel content is **inset ~42px further right** than BEFORE (the re-wrap adds leading space / shifts the centered content, not just widening). **Gate criteria for Dev 1's fix (all required):** (1) every Seg row returns to its v0.1.0 width — Layout/Icons/Theme/Background and any other Seg, none clipped; (2) the panel content's left inset matches v0.1.0 (no ~42px rightward shift); (3) the panel stays within 360px; (4) the §6.5 swatch still shows on the 6 Theme rows. Gate on arrival. **Caveat 2 (nit):** swatch fills hardcoded in app.slint, not read from the `Look` global — will drift if a look's g2 changes. |
| `2b14028` | Library grid wheel/PageUp-Dn scroll instead of row-clip (polish-spec v3 §4.3) | **PASS** (source) | `app.slint` only (+33/-5). At `lib-scroll=0` tile positions are **identical to v0.1.0** (clip top 140 + 10px inset → grid top 150; `row-step`/`tile-w`/`lib-cols` unchanged) → Dawn pixel-identical when the grid fits; scroll replaces the bottom-row-drop bug (Dev 3's 12 Library FAILs). scroll-max arithmetic internally consistent (36px bottom margin). `visible: root.layout==0` → Shelves/Monolith/Ribbon untouched. No new reads/claims; **0 QA hooks** (`TARA_HOUR` pre-existing in `main.rs`, not touched by this drop). Deferrals honestly disclosed (bottom fade, arrow-key scroll, min-window msg, other-layout scroll). **NEEDS-BUILD:** wheel propagation through the background TouchArea under the tiles' click areas, and compile, can't be proven from source (Dev 3 shot `libscroll-900x460.png` shows static layout, not wheel). |
| `b2024c5` | Ship Geist Mono 400/600/700; every Mono digit explicit weight 700 (closes F6) | **PASS** (source, within spec) | **This is the polish-spec's prescribed F6 fix, not a free design change.** Spec line 61 "add GeistMono-700 for digits", line 66 "request weight 700 with a real 700 file. Weight 800 on a 600 file is a guess", line 45 action list, line 31 logs F6, line 310 guard "no weight 800 on a file that is not imported". v0.1.0 requested **800** but shipped only **600** → silent fallback to 600 (the F6 bug). This ships 400/700 (700 digits, 400 for Terminal) and sets every `Digit`/`TimeRoll` site to 700, removing all 800 digit requests. **700 is the Designer's specced weight → no sign-off needed.** Honesty: this IS a visible change to shipped Dawn digits (600→700) — commit says so plainly; correctly NOT called pixel-identical. New TTFs 150/148 KB (plausible real faces; binary contents trust the build). **NEEDS-BUILD:** confirm Slint matches weight 700 (spec §8/line 66/296). **Residual F6 (pre-existing, NOT this drop, flag to Designer/Dev 1):** `app.slint:1754` `font-weight:300` (Geist-300 unimported → falls back to 400 = spec default, nit); `widgets.slint:968` hub-n `font-weight:800` on default Geist (800 unimported → fallback) — needs a font-family or 700. |
| `9e0206b` | Month ticket paper/ink per look (Designer ruling) | **PASS** (source) | Dawn + Dawn Fixed paper/ink = exact `#ece5d4`/`#14161b` (pixel-identical). `ink2 = Look.ink.with-alpha(0.659)` = `#14161ba8` in Dawn (0.659×255=168=0xA8, exact). Today ring gated `Look.fixed ? Look.accent : root.fg` → dynamic Dawn keeps v0.1.0 white ring. AA test added (`ratio(ink,paper) >= 4.5`). **Independently recomputed every pair**: Dawn 14.41, Ember 13.93, Terminal 13.96, Midnight 15.13, Forest 15.20 — all AA✓; ink2-over-paper 5.24–6.70 all AA✓ too (secondary text safe). No new reads/claims; **0 QA hooks**. NEEDS-BUILD. |

> Theme-mock caveat: `themes.html` Dawn uses `backdrop-filter:blur(20px)` — **mock
> only**; the shipped Dawn must use the baked material from `material.html` (no live
> blur), per the v1 "baked frost" rule. Don't port the blur to Slint.
