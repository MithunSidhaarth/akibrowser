# Aki Browser 2.0.0 — release body (draft)

> Draft for the GitHub **pre-release**. Stays a draft until the CEO confirms,
> after the Manager's own install-and-run check (see "Verification status").
> Honesty rule (CLAUDE.md §2.5): written ≠ works. Everything in-browser in this
> build is **built, not yet device-verified** — this is the first build that
> carries the whole v2.0 block.

Based on **Zen Browser**, which is based on **Firefox (Gecko)**. Engine stays
Gecko. MPL 2.0; all file headers and the "Based on Zen Browser" credit are kept.

---

## What's new in 2.0

A privacy-first, resource-efficient productivity browser with an optional AI
agent that is **off by default**.

- **New identity** — Aki 2.0.0, vendor "Aki", no Mozilla branding in Settings,
  the Account panel, the About page or the default-browser prompt. New icon set.
- **Start page, 4 themes** — Launchpad (default), Quiet, Columns, Board, on real
  data; switchable in Settings → Appearance with live preview.
- **Privacy on by default** — ETP strict, Total Cookie Protection, tracking
  protection; uBlock Origin bundled (allowed in private windows, updates via AMO).
- **Resource-light** — tab auto-unload on low memory (Sleep Saver), with a
  "N tabs resting · ~X freed · Undo" note.
- **Clean sidebar** — nav row, full-width address field, final space switcher
  (one gliding active pill; AA-safe active edge), default Job/Work/Home spaces.
- **Design** — dawn time-of-day accent + chrome tint, floating content canvas,
  one spring motion token, a capped (≤1.2 s, skippable) launch animation.
- **Aki AI, opt-in** — one switch in Settings → Appearance; a clean install
  shows no AI surface. Screenshot-and-ask, Ask this page, TL;DR, Recall,
  Tidy tabs, Rewrite. Never auto-sends.
- **Mac-style window controls** (optional; default is the Dawn dots).
- **Android** — Aki for Android 2.0.0: Appearance (theme + accent) and
  URL-level session restore.

Dead update URL (`updates.akibrowser.invalid`) is intentional: these builds do
not auto-update until real update infra exists.

---

## Verification status (read before publishing)

**Confirmed (actually run, not just written):**
- JS unit suites green — 230 Aki tests + 22 chrome-compat tests.
- Branding asset swaps confirmed in the v1.2 runner (Account mark, About icon,
  default-browser mark).
- Windows installer **builds and packages** green on this branch's config
  (configure passes, NSIS completes, Dawn Line setup trailer correct) — proven
  on the 551b22e validation build; the final-SHA build link is below.
- Android APK builds green; `versionName` reads **2.0.0** in the APK manifest.

**Built, NOT yet device-verified** (needs the Manager's install-and-run pass):
- Start page on new tab + home; live theme switching; real spaces; `?theme=`
  preview in Settings.
- Runtime vendor reads "Aki" (top build-break risk: the moz.configure patch
  applying to the fetched tree).
- **Search** — plain text and URL both resolve on Enter (the P0 fixed in this
  build; still needs a device confirm).
- Dawn accent/tint per phase, floating canvas, spring curves, reduced motion.
- Sleep Saver states + batch note + Undo; tracker count.
- Window-control look; new icons legible at 16 px.
- Sidebar nav row + full-width urlbar + footer switcher.
- Launch animation capped at 1.2 s; CSP accepted on the chrome:// start page.
- **uBlock Origin installed, enabled and allowed in private windows** — and
  actual ad-blocking on real pages: only the owner's device test decides this.

**Build links:** _(filled in when the final-SHA runs are triggered)_
- Windows installer: _pending_
- Android APK: _pending_

---

## Known limitations

- Non-en-US locales fall back to en-US for the new Settings strings.
- No auto-update (by design, see above).
- Installer is ~99 MB — a few MB above the ~88 MB engine floor; further cuts
  need removing engine features.
