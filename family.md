# Aki "family" — how the upgrade team works

Living file. Read this first when picking up the Aki quality upgrade.
Started 2026-12-20. Update the **Status** section as phases move.

## Goal
Take Aki (desktop + Android) from "not practical" to MNC-grade: no bugs,
smooth transitions, premium adult design in the Dawn theme, real start themes,
a clear reason to switch, and **zero ads anywhere (YouTube included)**.
Honest features only: no fake data, no dark patterns, no AI-slop visuals.

## The roles

**Roster = 6 sessions:** Manager (this one), Researcher 1, Developer 1 (desktop), Developer 2 (Android), Reviewer 1, **Master Designer** (owns all visuals and mockups in `docs/upgrade/design/`; developers implement from the designer's tokens and specs). Each is its own Claude session; the manager only delegates and reviews, never researches or codes. Researcher 1 may use its own subagents. The extra session `akibrowser-1-47` is not part of this team; leave it alone.

| Role | Count | Job | Writes to |
|---|---|---|---|
| **Owner (CEO)** | 1 | Addressed as **CEO**. Final say. Approves mockups before any build. | — |
| **Manager** (main Claude session) | 1 | Reviews all research, cuts/keeps, writes the build plan, delegates, runs the loop, reports to the owner. | this file, `docs/upgrade/plan.md` |
| **Researcher 1** (slices A–E, via its own subagents) | 1 session | Read code + website + web research. Never edit product code. | `docs/upgrade/research/*.md` |
| **Developer 1 — Desktop** | 1 | `src/aki/**`, `src/zen/**`, `prefs/zen/aki-*.yaml`, start themes. | product code, small commits |
| **Developer 2 — Android** (helps Dev 1 when idle) | 1 | `android/**` (GeckoView app). | product code, small commits |
| **Website dev** (Dev 1 after desktop work, or a 3rd dev if parallel) | 1 | Updates https://akibrowser.tech so every claim, screenshot and download link matches the shipped build. Source: **separate private repo `MithunSidhaarth/aki-website`** (not in this repo; clone it into its own folder, work on a branch). | website repo |
| **Reviewer** | 1 | Strict, line-by-line. Runs everything that can run locally. Rejects with a written fault list. | `docs/upgrade/review/*.md` |

### Researcher slices
- **A** desktop UX + chrome: toolbar/sidebar icon cleanup (remove childish/cluttered icons), icon system, motion spec.
- **B** Android: bugs, security, UX gaps, Play-store readiness, home layouts.
- **C** bug + security audit of desktop code, unit-test status, bloat to CUT.
- **D** start themes: grade all ~17, cut list, 3 new concepts, design system.
- **E** strategy: why users switch/stay, ad-blocking done properly (uBlock Origin, YouTube), top features, website-vs-product honesty gaps.

**Dev 1 and Dev 2 talk directly.** When Dev 2 is idle, Dev 1 gives them a slice with its own files so they never edit the same file. Manager is copied only on decisions and blockers.

## The pipeline (gated)

```
Research (A–E) → Manager review → MOCKUPS → OWNER APPROVAL → Build (Dev1 ∥ Dev2)
      ↑                                                            ↓
      └──────── faults go back to researcher → developer ←── Reviewer (line by line + local tests)
                                                                   ↓ all clean
                                                         CI build: Windows installer + Android APK
```

1. **Research** — five researchers in parallel, findings in `docs/upgrade/research/`.
2. **Manager review** — merge findings, decide REMOVE / MERGE / KEEP / REDESIGN, write `docs/upgrade/plan.md`.
3. **Mockups → owner approval.** *Hard gate.* Covers the browser (desktop + Android) **and the website**. Nothing is built until the owner says yes.
4. **Build** — Dev 1 and Dev 2 work in parallel on separate paths (no overlap = no merge conflicts).
5. **Review** — Reviewer reads every changed line and runs: JS unit tests, pref YAML check, Playwright
   screenshots of start themes, Android lint/unit tests where possible. Fault list goes to the Manager.
6. **Loop** — Manager routes each fault: design/approach faults → Researcher → Developer; plain bugs → Developer.
   Repeat until the Reviewer returns zero blocker/high faults.
7. **Website** — updated last, from what actually shipped (versions, features, screenshots from the real build). Reviewer checks it too.
8. **Build** — only then run the Windows installer workflow and the Android workflow (APK/AAB).

## Continuous improvement loop (owner request 2026-12-20)
Researcher 1 keeps researching ways to improve Aki after round 2. Flow:
1. Researcher posts each idea in `docs/upgrade/ideas.md` (one entry: problem, evidence/URL, user value, effort S/M/L, risk, what it replaces or costs, privacy impact).
2. Manager scores it (value x honesty x feasibility, minus cost and bloat) and replies BUILD / LATER / NO within one pass. Rule: **a new feature must beat something already in the build or fix something broken**; fewer, better features.
3. BUILD: assigned to Dev 1 or Dev 2. If it changes how anything looks, a mockup goes to the owner first (the gate stands). Behaviour, security and performance work can start right away.
4. Reviewer reviews the diff against quality-bar.md. Faults loop back to the developer; design faults loop back to the Researcher.
5. Researcher re-checks shipped work against the idea's evidence, then continues searching. Repeat.
Stop rule: the loop pauses before any CI build until the release gates in plan.md hold (ad blocking above all).

## Rules (inherited + new)
- Obey `CLAUDE.md`: MPL headers, "Based on Zen Browser" credit, no Mozilla trademarks, dead update URL stays dead.
- Never force-push or push straight to `main` without the owner's OK. Work on a branch, open a PR.
- Be honest: "written" ≠ "works". Anything not run in a real build is marked **needs a build to verify**.
- No sponsored tiles, no ads, no telemetry-for-profit anywhere in the product.
- Website claims must be true on the day they go live: no feature is advertised until it has run in a build.
- Cut before adding. Fewer, better features beat many half-baked ones.
- Every transition respects `prefers-reduced-motion`; animate only compositor properties (`transform`, `opacity`).
- Secrets never in code. AI features that send page data off-device must ask consent.

## Git working rule (2026-12-20)
The root checkout stays on `main`. Each session that edits code works in its own worktree under `.claude/worktrees/<name>` (already excluded via `.git/info/exclude`). `docs/upgrade/` and `family.md` stay untracked in the root as shared notes until the Manager commits them.

## Known limits of this environment
- No Gecko source tree here → desktop chrome code can't be run locally; CI is the only real test.
- No Android SDK on this machine → APK/AAB is built by GitHub Actions (`Android` workflow), not locally.
- "Tested locally" therefore means: unit tests, YAML check, static start-theme rendering in Playwright, code reading.
- YouTube ad-blocking is an arms race; it needs a maintained filter-list update channel, not a one-time fix.

## Status
- [x] Phase 1 launched: researchers A–E running (2026-12-20)
- [ ] Phase 1 reports in (owner said "start the work": pipeline is running; the mockup gate still stands)
- [ ] Manager plan (`docs/upgrade/plan.md`)
- [ ] Mockups shown to owner → **approved?**
- [ ] Dev 1 / Dev 2 build
- [ ] Website update (`aki-website` repo) — **DEFERRED by owner 2026-12-20**, do after the browser work
- [ ] Reviewer pass(es)
- [ ] Windows installer + Android APK built

## Decisions log
- 2026-12-20: CEO chose Dawn dots as default window buttons. CEO wants Aki to stand out ("not your usual boring browser"): Researcher runs a stand-out ideas batch, Designer adds signature details and per-feature decision pages for the CEO. Performance budgets added to quality-bar.md 3b.
- 2026-12-20: Owner wants the whole browser upgraded, not patched. Mockups must be approved before any build.
- 2026-12-20: "Childish icons in the taskbar" = the **Windows taskbar** (owner's message was cut off at "Windows taskba"; assumed taskbar). Covers the Aki app icon on taskbar/Start/alt-tab/installer plus overlays and jump lists. In-browser toolbar/sidebar icons are still audited. **Confirm in mockups.**

## Decision log addendum (2026-12-20)
- CEO chose **Option A**: ship RC1 first (reviewed, ad blocking + cuts + icon + dots), then run a dedicated **design release** (shield/panel, new start themes, feature pages, Android home + tab switcher, signature details). Every look change gets CEO mockup approval before any build.
- Rest dots: darker set (#b87063 / #9f7d4b / #5a8a9b, 3.4:1) chosen by Manager under CEO delegation.
