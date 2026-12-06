# Aki "Dawn Line" setup — UI

This folder holds the **front-end** of Aki's Windows setup app: the editorial
"Dawn Line" install experience, ported to plain HTML/CSS/JS from the user's
design mockup (`2 · Dawn Line`). It is self-contained — one `index.html`, the
Aki logo, and (to be bundled) the three display fonts.

## States

`index.html` renders four phases, driven by `window.AkiSetup`:

| phase | heading | notes |
|-------|---------|-------|
| `welcome`    | Browse / beyond the feed. | install location + **change**, **Install** button |
| `installing` | Installing / Aki.         | scrambling status line, dawn-gradient bar + sweep, live `%` |
| `done`       | Ready when / you are.     | "Aki is installed.", **Open Aki** |
| `error`      | Something / slipped.      | rose tint, reason line, **Try again** |

Verified visually (headless render of every state) on 2026-12-06.

## Host integration contract

The page runs inside a native host window (a WebView). Communication:

**Host → page** — call the global API:

```js
AkiSetup.setPhase("installing", { percent: 42, status: "Placing files", dir: "C:\\Program Files\\Aki" });
AkiSetup.setPhase("done");
AkiSetup.setPhase("error", { error: "Could not write to …" });
AkiSetup.setDir("D:\\Apps\\Aki");
```

**Page → host** — the page posts messages the host listens for
(`window.chrome.webview.postMessage({type})`):

`install` · `cancel` · `open` · `retry` · `change`

With no host present the page runs a self-contained demo (Install → animated
install → done) so it previews on its own.

## Host wrapper

`host/` holds the native window: a WebView2 + WinForms (.NET 8) app,
`AkiSetup.exe`, that shows this UI and runs Aki's NSIS installer underneath.
It handles every action (install / open / cancel / change / retry / drag),
embeds this UI and the fonts, and launches the installer silently
(`aki-installer.exe /S /D=<dir>`). See `host/BUILD.md` to build and package it.

Fonts are bundled in `fonts/` (Space Grotesk, Inter, JetBrains Mono — OFL 1.1),
so the UI renders offline; `@font-face` falls back to system faces if a file is
missing. Verified offline (bundled fonts load, no network requests).

## Still needs a Windows machine

- Compile `host/` and click-test it (window look, drag, DPI, the real silent
  install + UAC, Open Aki). See `host/BUILD.md`.
- Optional: a CI job to publish `AkiSetup.exe` and bundle it with the installer.

The design mockup framework (`<x-dc>`, `support.js`) is **not** shipped — this
is a clean re-implementation (see CLAUDE.md §3).
