# Tara: network-capability audit (for the "no network calls" claim)

Written for: the Manager, the Designer (site wording) and Reviewer 1. Date: 2026-12-31. Branch `research/tara-release`.
Scope: `C:\Users\Mithun Sidhaarth AM\work\tara-dev1` at `b6fc684` (read only), target `x86_64-pc-windows-msvc`. Static analysis only: **Tara was not run, no traffic was captured.**

## Answer first

**Supportable as: "Tara has no networking code."** Not yet supportable as a runtime fact ("makes no network calls") until a short traffic test passes. Suggested wording:

> Tara has no networking code. When you type a web address, your browser does the connecting, not Tara.

Why: no crate in the shipped Windows build can open sockets or HTTP, no Win32 networking feature is compiled in, and Tara's own source has no URL fetch.

## Evidence [V]

1. **Dependency graph:** `cargo tree --target x86_64-pc-windows-msvc -e normal` lists 380 entries (330 packages in `cargo metadata`). I searched it for: `reqwest, hyper, ureq, tokio, mio, socket2, rustls, native-tls, openssl, h2, curl, attohttpc, tungstenite, isahc, async-io, async-net, smol, polling, zbus, ashpd, http, httparse, tiny_http, minreq, hickory, quinn`. **None present.** (`tokio`, `polling`, `zbus` appear in `Cargo.lock` but are not in the Windows graph: `cargo tree -i` says "nothing to print".)
2. **Crates present that look network-adjacent but are not:**
   - `url` 2.5.9: a URL **parser**. Pulled by `i-slint-compiler` (build time) and by `webbrowser`.
   - `webbrowser` 1.2.8: pulled by Slint's winit backend (`i-slint-backend-winit`). It **launches the user's default browser** for a link; it does not fetch pages itself **[D]**. Tara's `src/` never references it (grep).
   - `wgpu` 30.0.2, `winit` 0.30.13: graphics and windowing; no networking.
3. **Windows API features:** `cargo tree -e features` (3,731 lines) contains **no** `Networking`, `WinSock`, `Win32_NetworkManagement`, `WinHttp`, `WinInet`, `Win32_Security_Authentication` or `Sockets` feature. Tara's own `windows` features are: Foundation, Media_Control, Win32_Foundation, Graphics_Gdi, Storage_FileSystem, System_Com, Power, LibraryLoader, Registry, Threading, UI_Shell(+Common, PropertiesSystem), UI_WindowsAndMessaging, UI_Input_KeyboardAndMouse, UI_HiDpi (`Cargo.toml` lines 20-35).
4. **Tara's source:** grep of `src/` for `http(s)://`, `TcpStream`, `UdpSocket`, `std::net`, `reqwest`, `ureq`, `hyper`, `WinHttp`, `InternetOpen`, `URLDownload`, `webbrowser`: **no hits**. The only process/launch calls are `ShellExecuteW` for `shell:AppsFolder\<id>` (`src/platform/windows.rs:260`, launching an installed app) and `Command::new(current_exe())` to restart itself (`src/main.rs:1280`).
5. **Now playing:** `src/media.rs` uses Windows' local media session API (GSMTC, `Media_Control`), event-driven, in memory only (module header). Local OS calls, not network.

## Caveats (why "supportable" is not "proven")

| Risk | Status |
|---|---|
| **Build time** network: `skia-bindings` 0.157.0 downloads prebuilt Skia binaries when you compile (`flate2` and `tar` are in its build deps). This is the developer's or CI machine, not the shipped `tara.exe`. | **[D]** on how it downloads (no `ureq` in the graph, so likely an external tool); the exe itself is unaffected |
| **Planned browser handoff** (Dev 1 queue item C): Tara will launch Aki/another browser with a typed URL. Network happens **in that browser**. Danger: passing a URL string to `ShellExecuteW` would make Windows open the default handler. Must pass the URL as data to a validated exe, as the team brief requires. | **Not in the tree yet**; the wording above stays true only if Tara never fetches the page itself (no favicon fetch, no title lookup, no link preview) |
| **Windows itself** may touch the network on Tara's behalf (e.g. a Store-app icon lookup through the Shell, or a crash report via Windows Error Reporting) | **unverified [D]**; the traffic test below covers it |
| A `windows` API feature added later (e.g. Networking) | Add a CI check: `cargo tree -e features \| grep -i -E "Networking\|WinSock\|WinHttp\|WinInet"` must be empty |
| A new dependency (updater, analytics) | Add `cargo deny` bans on `reqwest, hyper, ureq, tokio, mio, socket2, rustls, openssl, curl` for the `tara` package |

## Runtime test to make it a fact (not done)

On a Windows machine with a real build, 10 minutes of normal use (open, search, launch an app, switch layouts and looks, play something so Now playing is active, leave it idle):
1. Windows Firewall: add an **outbound block** rule for `tara.exe`; confirm Tara works fully (apps, search, widgets, browser handoff still launches the browser, which is a separate process the rule does not cover).
2. Or capture with TCPView / Resource Monitor (Network tab) / `netstat -b`: **pass = no connections owned by `tara.exe`**, apart from launching a browser it does not own.
3. Record Windows build, Tara commit, duration.

After the test passes: the site may say "Tara makes no network calls." Until then use "Tara has no networking code."

## Not checked

- Runtime behaviour (nothing was run).
- Whether `webbrowser` is reachable from anything in Tara's UI (it is used by Slint for link-opening widgets; Tara's `.slint` was not searched for links).
- Transitive crates' build scripts beyond the `skia-bindings` finding.
