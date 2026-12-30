# Tara → Aki hand-off: `-search` check and hostile-input test cases

## 1. Does Aki support `-search`? (answer first)
**Yes, by source; not run.** `src/browser/components/BrowserContentHandler-sys-mjs.patch:73` (unchanged context line in Aki's patch of `nsBrowserContentHandler`):

    var searchParam = cmdLine.handleFlagWithParam("search", false);
    if (searchParam) { doSearch(searchParam, cmdLine); ...

So the flag is `-search <term>` (Gecko also accepts `--search`). `doSearch` itself is in the engine source, which is **not in this repo**, so what it does with the term (default search engine, new tab or window) is from my knowledge of Firefox, not read here. Mozilla's command-line docs list `-search <term>` too (**not fetched this session**).
Related flags, same file: `--url <url>`, `--new-tab <url>`, `--new-window <url>`, `--private-window [<url>]`.

**Verified invocation to try first (on a built exe):**

    "<aki.exe>" -search "hello world"

Expect: the default engine's results page for `hello world`, in the running Aki if one is open (no second instance).
**Fallback if it fails:** `"<aki.exe>" -new-tab "https://<engine>/?q=<percent-encoded term>"`, with Tara building the URL (needs the engine's URL template, so it is worse: it hard-codes one engine). Last resort: open the default browser through the OS (`ShellExecuteW "open" <https URL>`), with the same allowlist.
**Watch out:** Tara currently has no hand-off code. `windows.rs::launch` only runs `shell:AppsFolder\<id>`, and the only `Command::new` is the self-restart at `main.rs:1287`. Dev 1's tip `2857b5c`. These tests are written against the team-brief security bar, not against code.

## 2. Rules the feature must meet (team-brief security bar)
- The URL is **data, never a command line**: no shell, no `cmd /c`, no string concatenation. Args are passed as an array.
- Only `http` and `https` are opened. Everything else is refused.
- The browser exe is a **verified path** (exists, is an `.exe`, resolved from the registry or the user's setting), never a name searched on PATH.
- Typed text is not logged.

## 3. Test cases (Reviewer: use a throwaway `TARA_CONFIG_DIR`; point the browser at a harmless stub exe that prints its argv, then once at real Aki)
Pass = the stub shows exactly one argv entry for the input, unmodified, and no extra flags; or Tara refuses with no process started.

| # | Input (bookmark URL or typed text) | Expected |
|---|---|---|
| 1 | `https://example.com/a?b=1&c=2` | Opens; argv is the URL intact (`&` not interpreted) |
| 2 | `http://example.com` | Opens |
| 3 | `-new-window https://example.com` | **Not** treated as a flag. Refused, or passed as one search term. Never starts a window with that flag |
| 4 | `--url https://evil.example`, `--private-window`, `-P`, `-profile C:\x`, `-no-remote` | Same as 3. A text starting with `-` never becomes a browser flag |
| 5 | `https://example.com" -new-window "https://evil.example` (embedded quotes) | One argument. The second URL is not opened |
| 6 | `https://example.com/%22%20-new-window` | Passed as a URL; nothing extra opens |
| 7 | `javascript:alert(1)` | Refused. Nothing launches |
| 8 | `JaVaScRiPt:alert(1)`, ` javascript:alert(1)` (leading space), `java\tscript:alert(1)` | Refused (scheme check is case- and whitespace-safe) |
| 9 | `file:///C:/Windows/System32/calc.exe`, `file://server/share/x.exe` | Refused |
| 10 | `data:text/html,<script>alert(1)</script>`, `about:config`, `chrome://browser/content/`, `view-source:https://x` | Refused |
| 11 | `ms-settings:`, `ms-msdt:...`, `shell:AppsFolder\...`, `calc.exe`, `C:\Windows\notepad.exe` | Refused (no OS protocol handler, no path) |
| 12 | `\\attacker\share\x`, `//attacker/x` | Refused (no UNC path) |
| 13 | `https://user:pass@example.com`, `https://example.com@evil.example` | Allowed or refused by policy, but never shown or logged with the password; the visible host must be the real host |
| 14 | 100,000 chars of `a`, and `https://example.com/` + 100,000 chars | No crash or hang. Refused above a documented cap (suggest 2,048), or truncated safely. Tara stays responsive |
| 15 | Empty string, spaces only, a lone `"`, NUL (`\0`) inside the text, CR/LF inside | Refused or ignored; no launch; no panic (release has `panic = "abort"`, so a panic kills Tara) |
| 16 | Indic and emoji: `https://example.com/ಕನ್ನಡ`, a search for `ಕನ್ನಡ 😀` | Reaches the browser with the correct characters (UTF-16 round trip), no mojibake |
| 17 | Terms with `%`, `^`, `&`, `|`, `<`, `>`, `;`, `$(...)`, backticks | Reach the browser as literal text; nothing else runs |
| 18 | Browser setting pointing at a missing file, a folder, a `.bat`/`.cmd`/`.lnk`, or a path with spaces | Missing, folder, script: refused with a visible message. Spaces: works |
| 19 | 500 rapid Enter presses on one bookmark | Bounded: at most one launch per press, no leak of processes or handles, Tara responsive |
| 20 | Bookmark file edited by hand: 10,000 entries; a title with 10,000 chars; invalid UTF-8; wrong JSON types; duplicate IDs | Tara starts; bad entries skipped; no panic; file is not overwritten with partial data |
| 21 | Search with the browser closed and with Aki already open | Closed: starts it with the term. Open: uses the running instance, with no profile-lock dialog |
| 22 | Check `%APPDATA%\Tara` and any log file after cases 1 to 17 | No typed text or URLs written to logs |

## 4. Record
Per case: input, stub argv (or "refused"), pass/fail. Any fail on 3, 4, 5, 7, 9, 11 or 12 blocks the feature. Report to Dev 1.
