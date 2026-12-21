# Start-theme MCP — security gate (Reviewer 1)

Branch `dev3/start-theme-mcp` @ `3c07319`, merged into `release/v2.0-next` at
`cc641a4` (+ one reviewer hardening fixup). Gate run 2026-12-21: a 4-agent
adversarial pass (transport/auth attacker + validator attacker → adversarial
verify → security critic), plus my own read of all three modules.

## Verdict: MERGE-OK (ships OFF by default)

No Blocker/High. Every Blocker-class concern was raised, attacked, and
**refuted with a code citation and a runnable probe**:

- **A hostile web page cannot read or change the start-theme pref.** A
  cross-origin `fetch`/XHR POST to `http://127.0.0.1:<port>/` matches the exact
  `Host` check but always carries an `Origin` header, which is rejected
  (`aki-start-theme-server.mjs:182`) *before* the token check (`:188`); and it
  cannot know the 128-bit bearer token. No CORS header is ever emitted, so even
  a response it provoked is unreadable.
- **DNS-rebind is double-covered**: exact `Host == 127.0.0.1:<port>` + reject
  any `Origin`. `[::1]` and domain-fronted hosts → 403.
- **Token is header-only**: `?access_token=` in the URL never authorises (the
  shell's `parseHttp` never surfaces the URI to the core).
- **Gate runs before `JSON.parse`** — untrusted bodies are never parsed
  pre-auth. POST-only (GET/DELETE → 405). Body ≤ 8 KB (413) + 12 KB read-buffer
  cap + 5 s slow-loris timeout. Four tools only.
- **No prototype pollution**: the validator rejects `__proto__`/`constructor`/
  `prototype` at any depth and builds output on a null-proto whitelist of
  vetted primitives; header maps are null-proto too. 20k-input idempotency
  fuzz + 4096×3 accent-clamp brute force: no escape, no throw, no injectable /
  URL / CSS value ever reaches the pref. Stored pref is re-validated on read.

44/44 MCP tests green (183/183 full aki suite after the fixup).

## Reviewer fixup applied on merge

- **VAL-NIT-1 (Low, defence-in-depth)** — `hasForbiddenKey` skipped array
  elements, so a forbidden key inside an array (`[{ __proto__: {…} }]`) was not
  seen by that guard. Unreachable today (an array-typed field is rejected by
  the enum/size gate before output is built), but it is *the*
  prototype-pollution guard, so it must stay correct as fields change. Fixed to
  recurse through arrays; added two R9 test cases (object + JSON-string paths).

## Deferred (Low, release notes)

- **T8 — no concurrent-connection cap.** `nsIServerSocket.init(-1, true, 1)`'s
  third arg is the listen backlog, not a concurrency limit; each accepted
  connection spawns an independent `_serve` with no inflight counter. Local
  process only (the web-page threat is already blocked at `Origin`), off by
  default. Follow-up for Dev 3: a small inflight counter in the shell closes
  it; YAGNI unless it bites.

## Build-verify list (honestly flagged in code, NOT blockers)

Cannot run here — the socket shell (`AkiStartThemeMcp.sys.mjs`) has no node
coverage by design:

- **T1** — the CSRF defence assumes FF161 attaches `Origin` to *every*
  cross-origin POST (fetch, `<form>`, `sendBeacon`). The token is a full
  backstop regardless, but confirm `Origin` behaviour on a build.
- **T6/T7/T10** — the raw `nsIAsyncInputStream` read loop, the body/timeout
  caps, and `loopbackOnly = true` binding 127.0.0.1 only (the Beam server's
  past bug was `loopbackOnly = false`).
- **EFFECT-1** — the pref-write / Undo I/O persists only
  `toPrefString(validated)`; verified in code, exercise on a build.
