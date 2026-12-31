# Browser hand-off on Windows from Rust: APIs that avoid shell strings

For Dev 1's future URL/bookmark/search hand-off, and for the Reviewer to compare against. Pairs with `tara-aki-handoff-tests.md` (22 hostile cases). The reference example below was **compiled (rustc 1.100.1) and run on Windows** against a stub that prints its argv. The stub is a Rust program, not Gecko, so it shows what Rust passes, not how Aki parses it. Not read from Tara's source (no hand-off code exists at `2857b5c`).

## Answer first
Use **`std::process::Command`** with the browser's absolute `.exe` path and **one `.arg()` per argument**. It builds the command line with the standard Windows quoting rules and calls `CreateProcessW` itself. Do not use `cmd /c`, `start`, `powershell`, `format!` into one string, or `raw_arg`. For the OS default browser only, use **`ShellExecuteW`** with the URL as the file argument and the other parameters null. Both only after a scheme allowlist.
Why: with no shell, a URL is data. The only parser left is the browser's own, so the input must not be able to start with `-`.

## The APIs
| Need | API | Rule |
|---|---|---|
| Start Aki/Firefox with args | `std::process::Command::new(abs_exe).arg("-new-tab").arg(url).spawn()` | Absolute, verified `.exe`. Never a bare name (PATH search), never `.bat`/`.cmd` (Rust before 1.77.2 had CVE-2024-24576 for those; avoid them anyway). One `.arg()` per argument. Never `.raw_arg()`. |
| Search term in Aki | `-search <term>` as two args (`Command::new(exe).arg("-search").arg(term)`) | The term must **not start with `-`**; reject or strip. Prefer building an `https://` search URL yourself and sending `-new-tab <url>`, which cannot be read as a flag. |
| Open in the OS default browser | `ShellExecuteW(HWND::default(), w!("open"), &HSTRING::from(url), PCWSTR::null(), PCWSTR::null(), SW_SHOWNORMAL)` (already used in `windows.rs::launch` for `shell:AppsFolder\...`) | **Only after** the scheme check: `ShellExecuteW` runs whatever handler is registered for `file:`, `ms-msdt:`, a path to an `.exe`, etc. Parameters and directory stay null. |
| Raw `CreateProcessW` | Avoid | You would have to quote the command line yourself (the `CommandLineToArgvW` rules: double backslashes before a quote, wrap in quotes, escape inner quotes). `Command` already does this. |
| Resolving the browser | `std::fs::canonicalize`, `is_file()`, extension `.exe`; look it up from the registry `HKCU\Software\Clients\StartMenuInternet` or the user's setting | Re-check on **every launch**; the file can change between checks (a small, accepted window). |
| URL check | the `url` crate (`Url::parse`, `scheme()`) | `url` 2.5.9 is already in the graph through Slint's winit; adding it as a direct dependency is cheap. Allow `http` and `https`; need a host; no `user:pass@`; cap the length (suggest 2,048). **Pass `url.as_str()`, not the raw input.** |

## Minimal reference (std only; tested)
```rust
use std::path::{Path, PathBuf};
use std::process::Command;
const MAX_URL: usize = 2048;

pub fn safe_http_url(input: &str) -> Option<String> {
    let s = input.trim();
    if s.is_empty() || s.len() > MAX_URL { return None; }
    if s.chars().any(|c| c.is_control() || c == '"' || c == '\\' || c == ' ') { return None; }
    let lower = s.to_ascii_lowercase();
    let rest = lower.strip_prefix("https://").or_else(|| lower.strip_prefix("http://"))?;
    let host = rest.split(['/', '?', '#']).next()?;
    if host.is_empty() || host.contains('@') { return None; }
    Some(s.to_string())            // starts with 'h': never a browser flag
}

pub fn verified_exe(p: &Path) -> Option<PathBuf> {
    let p = p.canonicalize().ok()?;
    (p.is_file() && p.extension().map_or(false, |e| e.eq_ignore_ascii_case("exe"))).then_some(p)
}

pub fn open_in_browser(browser: &Path, url: &str) -> Result<(), String> {
    let exe = verified_exe(browser).ok_or("browser path rejected")?;
    let url = safe_http_url(url).ok_or("url rejected")?;
    Command::new(exe).arg("-new-tab").arg(url).spawn().map(|_| ()).map_err(|e| e.to_string())
}
```
Simplifications to know about: the hand check is a stand-in for the `url` crate; `canonicalize` on Windows returns a `\\?\` path (fine for `Command`).

## What I ran (stub prints argv; one line per input)
| Input | Result |
|---|---|
| `https://example.com/a?b=1&c=2` | `-new-tab`, then the URL as one entry; `&` intact |
| `https://example.com/%22%20-new-window` | one URL entry; nothing extra |
| `-new-window https://x.example` | REFUSED |
| `javascript:alert(1)`, `file:///C:/Windows/System32/calc.exe` | REFUSED |
| `https://example.com" -new-window "https://evil.example` | REFUSED (quote and space) |
| `https://user@evil.example` | REFUSED |
| `HTTPS://Example.com/Ünï/ಕನ್ನಡ` | one URL entry, Unicode intact |
| browser path `stub.bat` | REFUSED |
| 3,000-character URL | REFUSED (over the cap) |

## What this does not prove
- How **Aki** parses the command line (Gecko's own parser). Run the 22 cases against the real Aki exe; cases 3, 4, 5 and 21 matter most.
- Reviewer checklist: no `cmd`, `start`, `powershell`, `sh`; no `format!` building a command line; no `raw_arg`; the scheme check happens **before** both `Command` and `ShellExecuteW`; the same check protects bookmarks on add and on open; typed text is never logged.
- Percent-encoding of a typed search term (`-search`/search URL) is not shown here; test it with `%`, `&`, `#`, spaces and Indic text.

Watch out (for juniors): "it works with a normal URL" proves nothing; the safe code is the code that is still safe with `-new-window https://evil` as the input.

## Read of Dev 2's hand-off (`dev2/tara-features` `1c2aca3`, `src/handoff.rs`), 2026-12-31
Read-only code read, not run by me (the Reviewer owns the verdict). It matches the notes above closely: `std::process::Command` with a verified absolute `.exe`, one `.arg()` per argument, no `cmd`/`start`/`raw_arg`; only `http`/`https` (cap 2,048, no control char, quote, backslash or space); other schemes, UNC paths and bare `.exe`/`.bat`/`.lnk` names refused; a leading `-` is stripped from search terms; nothing typed is logged; unit tests cover cases 1, 3, 4, 5, 6 and 16 of `tara-aki-handoff-tests.md`; `ShellExecuteW` (default browser) takes only the validated URL, with null parameters.
Points for the Reviewer and Dev 2:
1. **Gecko-only flags (Medium).** `-new-tab` and `-search` are Firefox/Aki flags. If the first-use chooser can pick Chrome, Edge or another Chromium browser, `chrome.exe -new-tab <url>` and `chrome.exe -search <term>` are not valid there, and the term may be read as a URL, a file path or a search. Either pass only the URL to non-Gecko browsers, or limit the chooser to Gecko (Aki, Firefox) and use `ShellExecuteW` for everything else. Test with the real browsers in the chooser.
2. **A hard-coded search engine (disclosure).** With no browser chosen, a search opens `https://duckduckgo.com/?q=<term>` through the default browser. Tara still makes no connection itself, but the typed text goes to DuckDuckGo via the browser. The README, app and privacy text must say so ("If you search, your browser opens a search on duckduckgo.com"), and the "no web results" line should read "Tara shows no web results of its own".
3. **Stripped `-` changes the search.** `-new-window https://x` becomes the search `new-window https://x`: safe, but the user sees a surprise. Acceptable; mention in the tests.
4. **Not covered by the tests I saw:** case 14 (100,000 characters: refused by the 2,048 cap, check the test exists), 15 (NUL, CR/LF), 18 (a configured browser path that is a folder, `.cmd` or missing), 19 (500 rapid Enters: a `spawn()` per press with the handle dropped; confirm no handle or process build-up), 21 (Aki closed vs open).
5. `let _ = ...spawn()` swallows launch failures silently: fine for safety, but the user gets no message if the browser fails to start.
