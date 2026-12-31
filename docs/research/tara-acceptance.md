# Tara acceptance — the quality gate

Reviewer 1 owns this gate. Nothing ships as "done" until it PASSes here. Every
line is measurable: a number, a yes/no, or a named tool. I review each drop
against this and return **PASS / FAIL + ranked fixes** to the owner (Designer /
Dev 3 for the site, Dev 1 for the widgets), cc Manager.

## SITE (marketing page)

| # | Criterion | Pass bar | How measured |
|---|-----------|----------|--------------|
| S1 | Hero hierarchy | One dominant element (the headline); no second object competes at headline weight | Rubric below, ≥ 4/5 |
| S2 | One promise | Hero states a single clear claim in ≤ 1 line, visible before scroll | Read it at 1366×768, no scroll |
| S3 | 5-second test | A first-timer can say what Tara is + how to open it within 5 s | Rubric below |
| S4 | Depth / craft | Hero shows the **product** (a real Tara frame), not only packaging | Yes/No |
| S5 | Top menu, frame 1 | Nav visible on first paint (not JS-revealed, not hidden by loader) | Disable JS → nav present |
| S6 | Contrast | All body/label text ≥ **4.5:1**, large text ≥ 3:1 | DevTools or axe, worst value recorded |
| S7 | Console | **0** errors, 0 uncaught rejections | DevTools console on full scroll |
| S8 | No external requests | **0** network requests to any third-party origin (fonts, GSAP, Lenis all local) | DevTools Network, offline reload works |
| S9 | Keyboard | Every link/button reachable by Tab with a visible focus ring; no trap | Tab through the page |
| S10 | Reduced motion | `prefers-reduced-motion` → no scroll-jacking, no autoplay motion | OS flag on, reload |
| S11 | Scroll scenes | ≥ **60 fps** (no long-task jank) on the pinned scenes | DevTools Performance, 1 pass |
| S12 | Honesty | **No** Download button (pre-release); **no** "Windows 10/11" support claim; **no** CPU/RAM/MB figures; sample data labelled "illustration"; licences listed (fonts **OFL**, GSAP "no charge", Lenis **MIT**) | Read page + footer |
| S13 | Wide viewport | Layout holds at **1920 / 2560 / 3440** px: content centred or max-width-capped (no dead empty strip beside it), no element overflows its frame/panel, no stray empty block | Screenshot at each width + eyeball (axe can't see this) |
| S14 | No demo scrollbars | **No visible scrollbars** inside any widget/demo iframe at any width (content fits its frame; no `overflow:auto` showing) | Screenshot at 1366 and 2560 |
| S15 | Placement audit (CEO: "fix placement of every element") | **No unintended overlap, overflow, clipping, empty strips or inner scrollbars** for ANY element, at **390 / 768 / 1280 / 1440 / 1920 / 2560 / 3440** px, at **every scroll position** | Gate against Dev 3's automated overlap/overflow report **plus** my own screenshot spot checks at each width; also check the **Tara app's real-window shots** for element placement |
| S16 | General audience (CEO: "make it look like it could be used by general people too") | A **non-developer** gets what Tara is + what to do within **5 s** of the first screen; **no jargon** on the first screen or in default app strings (no "AppUserModelID", "schemaVersion", "cargo", raw shell prompts, etc.); **defaults friendly** (Dawn look default, no developer-oriented widgets on by default); **claims still honest** | Read first screen + default strings as a first-timer; check the app's default config/widget set; applies to the site hero AND the app defaults |
| S17 | Looks (CEO: "widgets sexy, no placement errors, 10+ themes") | **Every** look (target **10+**) passes text/graphics **contrast ≥ 4.5:1** (large/graphics ≥ 3:1), and **no widget clips or overlaps** at **S/M/L** in any look | Recompute contrast per look; check widget placement at S/M/L on **real-window shots** for each look |
| S18 | Performance / no lag (CEO: "no bugs or lags") | Meets Dev 3's lag-harness thresholds: **idle CPU < 1%**, **open < 150 ms**, **no memory growth > 5%** over 20 open/close cycles | Gate against Dev 3's lag-harness report on the real build |
| S19 | Startup option (CEO: "add a startup option") | **Off by default**; **per-user only** (no all-users/admin); the registered command **path is quoted**; **clean removal** on toggle-off AND on uninstall (no orphan Run key / Startup entry) | Code + registry/Startup review when built; confirm toggle-off and uninstall both remove it |
| S20 | Licence wiring — **provisional kit B** (Manager's default for public RC1; CEO has NOT chosen A or B — may switch to A) | **AboutSlint** acknowledgement shown in-app (reachable from the top-level menu); **"Made with Slint" badge** on the public download page (`data-slint-badge`); installer shows the **combined MIT + Slint licence page** (not bare MIT); `Cargo.toml` `license` matches. Owners: **Dev 2** (installer, Cargo.toml, in-app AboutSlint — Dev 1 silent), **Dev 3** (site badge) | Verify in the built app + live download page + installer; required because RC1 is a **public** release. If CEO picks A (GPL-3.0), swap to kit A instead. |

**Hero rubric (S1/S3), score each 0–1, need ≥ 4/5:** (a) headline is the first
thing the eye lands on; (b) exactly one promise, no competing poster; (c) accent
colour is on-brand (dawn palette / cool accent), not a clashing hue; (d) the
product is shown, not just described; (e) what-it-is + how-to-open readable in 5 s.

## WIDGETS (Slint, in the app)

| # | Criterion | Pass bar | How measured |
|---|-----------|----------|--------------|
| W1 | Matches mockup | Each widget within a **stated tolerance** of its `v3/*.html` mock: padding ±4px, radius exact, type scale exact, pane colour per phase | Side-by-side screenshot |
| W2 | No overlap / clip | **0** overlap and **0** clipped text/icons at **S, M, L** in **both** Library and Shelves | Screenshot each cell (QA-1 matrix) |
| W3 | Shelves width guard | Below ~1264px the Shelves host hides, never overlaps the columns | Resize test |
| W4 | Contrast | fg2 ≥ **4.5:1** every phase, dark **and** light pane, incl. busy wallpaper | `contrast.rs` test green + eye-check |
| W5 | Rest rule | **CPU hidden ≈ 0%** over 60 s (vs non-zero front); no idle-memory growth | Task Manager, numbers recorded |
| W6 | Reduced motion | OS "animation effects off" → every widget animation instant; sky frozen | OS flag on |
| W7 | a11y roles | Every primary control = role button/slider, focusable, Space/Enter/arrows work | Tab + screen reader |
| W8 | Privacy/honesty | No track title/date logged or persisted (only `np_hide_titles`); System = battery + fixed disk only, no CPU/RAM | Code + runtime check |

## Anti-slop rubric (SITE hero — CEO: the old hero was "mad AI slop")

Any **one** of these present = automatic **FAIL** on the hero, named bluntly with
the exact element to change. Scored on every Designer hero drop.

| # | Slop tell | FAIL if… | The fix is specific |
|---|-----------|----------|---------------------|
| X1 | Generic gradient / blob / mesh | A decorative gradient wash or abstract blob with no meaning | Replace with the real Tara sky or frosted glass — the actual product surface |
| X2 | Centred headline + two buttons | The default "big centred H1 over Primary/Secondary button" template | Asymmetric layout; show the product beside the words |
| X3 | Buzzword copy | "Seamless / powerful / effortless / reimagined / supercharge" or any claim not literally true of Tara | One concrete sentence: what it is + the keystroke |
| X4 | Floating fake UI | A tilted glossy "app screenshot" that isn't the real app, floating on a shadow | Show a true Tara frame (real sky, real app grid), labelled if illustrative |
| X5 | Stock icons / emoji | Emoji or generic line-icon set standing in for features | Tara's own line icons, or the real app icons it draws |
| X6 | Symmetrical feature triplet | Three equal cards with icon-title-blurb under the hero | Let one real thing lead; vary weight |
| X7 | Nothing specific/true/tactile | No real number, real keystroke, real surface — generic enough to belong to any product | Name the real thing: Alt+Space, four layouts, the sky that keeps time |

If the hero could be pasted onto a different product by swapping the logo, it is
slop. It must be unmistakably **Tara**.

## Verdict format I return per drop
`PASS` or `FAIL`, then a ranked fix list (Blocker → High → Medium → Low) with
file:line and the exact change. A single FAIL on any Blocker/High = the drop is
not done. Owner fixes, re-submits, I re-run the affected rows only.

> Note on current state (2026-12-31): the **widgets** already PASS W2–W8 as
> reviewed on `dev1/tara-foundation @ 73fa58d` (see tara-review-3; verified in
> code/tests, GUI render pending the CEO's run via tara-qa-1). The **site** hero
> currently **FAILS** S1/S3/S4 (see the hero critique sent to Designer/Dev 3):
> competing poster, off-brand red, no product shot. That's the open gate.
