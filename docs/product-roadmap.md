# AkiBrowser product roadmap

**Positioning:** a privacy-first, resource-efficient productivity browser with
an optional AI agent. Not a Chrome clone, not just an AI chatbot in a browser.

Each differentiator is studied from one browser (see the competitor study), and
split into **what the Zen base already gives us** vs **what is genuinely new**.

| # | Differentiator | Inspired by | Zen base today | New work | Status |
| --- | --- | --- | --- | --- | --- |
| 1 | **Interface** — vertical tabs + workspaces ("spaces") | Zen / Arc | Vertical tabs, spaces, compact mode, glance — all present | Refinement only | **Working** (from base) |
| 2 | **Privacy** — built-in ad/tracker blocking | Brave | Gecko tracking protection + Disconnect lists | Enable strict ETP by default (done); cosmetic ad element-hiding | **Partial** |
| 3 | **Performance** — RAM/CPU management | Opera GX | Tab unloading, process limits | Auto-unload on by default (done); user-set hard RAM/CPU cap + a resource dashboard | **Partial** |
| 4 | **Productivity** — split-screen browsing | Vivaldi | Split view (`src/zen/split-view/`) present | Refinement only | **Working** (from base) |
| 5 | **AI** — research + automation agent (optional) | Comet / Opera Neon | None | Everything (opt-in agent, page actions with approvals, local-first) | **Planned** |

## What was turned on now (real, shippable via prefs)

`prefs/zen/aki-features.yaml`:

- **Privacy:** `browser.contentblocking.category = strict` plus the tracking,
  social, cryptomining, fingerprinting and email-tracking protections, the
  strict annotation list, and Total Cookie Protection
  (`network.cookie.cookieBehavior = 5`). This is Gecko's built-in blocking in
  its strongest mode — it blocks tracking ads, trackers and fingerprinters. It
  is **real**, on by default.
- **Performance:** `browser.tabs.unloadOnLowMemory = true` and a 10-minute
  inactive-tab unload window, so background tabs are dropped from memory under
  pressure. **Real**, on by default.

These are **unverified in a running build** (the engine isn't built here); the
prefs themselves are valid Gecko prefs.

## What is genuinely new and still to build (Planned)

1. **Cosmetic ad blocking** (element hiding, à la uBlock/Brave). Gecko's
   built-in protection blocks tracker *requests* but does not hide page
   elements with filter lists. A real ad blocker needs either bundling an
   engine (e.g. an adblock-rust-based component) or shipping a curated
   extension. Design decision pending.
2. **Hard resource cap** (Opera GX style): a user-set maximum RAM and CPU for
   the browser, with a live resource dashboard. Needs engine-level process and
   memory controls beyond prefs.
3. **AI agent** (optional): an opt-in research/automation assistant that can act
   on pages with per-action approvals, local-first where possible. Entirely new;
   to be scoped on its own before any code.

## Build order (highest leverage, most self-contained first)

1. ✅ Strict privacy blocking defaults (prefs). *Done.*
2. ✅ Tab auto-unload defaults (prefs). *Done.*
3. ⏳ Cosmetic ad blocking — evaluate adblock-rust component vs bundled list.
4. ⏳ Resource dashboard + soft cap (surface `about:performance` data, then add
   limits).
5. ⏳ AI agent — separate scoping doc first.

Interface (1) and split-screen (4) already work from the Zen base; they need
polish, not new subsystems.
