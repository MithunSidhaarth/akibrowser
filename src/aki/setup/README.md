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

## Remaining work (needs a Windows machine)

1. **Host wrapper** — a small native window that shows `index.html`, and on
   `install` runs Aki's own NSIS installer silently
   (`AkiSetup.exe /S /D=<dir>` — the installer built by `windows-installer.yml`,
   with the two new fixes), mapping its progress/exit to `setPhase`. On `open`,
   launch `aki.exe`; on `cancel`, confirm then abort. **Decision pending**
   (WebView2 single-exe vs. reskinning the NSIS wizard) — see the thread.
2. **Bundle fonts** offline: `fonts/SpaceGrotesk.woff2`, `Inter.woff2`,
   `JetBrainsMono.woff2` (the `@font-face` rules already point at them; today
   they fall back to the nearest system face).
3. **Wire into CI** once the host approach is chosen.

The design mockup framework (`<x-dc>`, `support.js`) is **not** shipped — this
is a clean re-implementation (see CLAUDE.md §3).
