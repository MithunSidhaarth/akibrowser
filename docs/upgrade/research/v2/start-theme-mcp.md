# Start-theme MCP: design and threat model

Researcher 1, 2026-12-21. DRAFT for Manager review. No code. Grounded in the repo. Everything in-browser is UNVERIFIED until a build.

## MCP spec check (done 2026-12-21; read via fetch, not memory)

Latest revision seen: **2026-07-28** (https://modelcontextprotocol.io/specification/2026-07-28/basic/transports/streamable-http.md; security: https://modelcontextprotocol.io/docs/2026-07-28/tutorials/security/security_best_practices.md). Quotes:

- Origin: "Servers **MUST** validate the `Origin` header on all incoming connections to prevent DNS rebinding attacks." Present and invalid → **403 Forbidden**.
- Binding: "servers **SHOULD** bind only to localhost (127.0.0.1) rather than 0.0.0.0". A SHOULD, but ours is a MUST.
- Auth: "Servers **SHOULD** implement proper authentication for all connections." Best-practice page lists "Require an authorization token" for local HTTP servers.
- Sessions: this revision removes protocol-level sessions; a server should ignore an `Mcp-Session-Id` header, and GET/DELETE on the endpoint → **405**. Older clients may still send it.
- Hosts "**MUST** obtain explicit user consent before invoking any tool" (client side; our approval prompt fits). Tool annotations "should be considered untrusted".

Read 2026-12-21 (https://modelcontextprotocol.io/specification/2026-07-28/basic/authorization.md, https://modelcontextprotocol.io/docs/2026-07-28/tutorials/security/local-server-security.md, security_best_practices.md):

- Authorization is optional: "Authorization is **OPTIONAL** for MCP implementations." The local-server page: "Binding to 127.0.0.1 is not an authentication boundary: such components need real authentication and origin validation." Our token is therefore right, not extra.
- Tokens: "Access tokens **MUST NOT** be included in the URI query string"; "authorization **MUST** be included in every HTTP request"; invalid or expired tokens "**MUST** receive an HTTP 401". We accept the token only in the `Authorization` header, never in the URL.
- Local servers "**SHOULD** implement measures to prevent unauthorized usage from malicious processes" (token or IPC with restricted access). The audience/passthrough rules apply to OAuth proxies; ours issues its own token for itself and accepts no other.
- The local-server page says clients may re-prompt when tool definitions change but "the protocol does not require this". Our tool list is static (four tools), so there is nothing to re-prompt.
- **Compatibility risk (inference):** the spec's standard flow is OAuth discovery. A simple static bearer works with clients that let a user set a header; clients that only do OAuth may not connect. Test with at least two real clients before promising "any external agent". CEO should know "any agent" means "any agent whose client can send a bearer header".
- The pages give no normative Host or port rule; the Origin/403 rule is from the Streamable HTTP page above. Our exact-Host check and "reject any Origin" are our own hardening.
- Not read: the linked Security Considerations sub-page.

Our design is stricter than the spec: it rejects *any* Origin (the spec only requires rejecting invalid ones) and uses a token. **Not read:** the Authorization pages and the "Local Server Security" page; read them and re-check the revision before building. Clients may speak an older revision, so support both rules for sessions.

## Decided (CEO via Manager, 2026-12-21)

1. **Build order:** shared validator + file-import route first (no ports; the validator is unit-tested now), then the live loopback MCP server right after. Live agent editing is a headline feature, so the server **is in scope**, built to spec with every mitigation below.
2. **No free text and no URL tiles from agents.** Fixed enums and contrast-clamped hex only. Locked.
3. **First-connection approval default: "Allow once"**, with a 128-bit token. Locked.
4. **Validator rules frozen:** clamp numbers, reject unknown keys and bad enums, accept either hex case and store lowercase, and report a contrast-clamped accent in a `clamped` list (see `start-theme-validator-cases.md`).
5. **Verify the transport rules against the current spec before any server code** (done below; re-check at build time because the spec moves).

An agent can also write `aki-start-theme.json` and the user imports it: same schema, zero ports.

## What Gecko gives us

- **Hosting:** the start page (a chrome page) must not listen. A parent-process module hosts the server. Beam already proves the primitive: `nsIServerSocket` in chrome JS (`src/zen/aki-v2/AkiBeamServer.sys.mjs:259`, `init(-1, false, 8)`). The bug there is the second argument (`false` = all interfaces). Loopback-only is `true`.
- **No process to spawn:** the browser is the server. Clients that only speak stdio (they spawn a command) need their own HTTP bridge on the client side; clients with remote/URL support connect directly. We do not ship or spawn a helper.
- **Page side:** `aki-newtab-bridge.js` already reads a pref and re-applies on change (`Services.prefs.getStringPref(THEME_PREF…)`, `addObserver`, lines 381–467). The new design reuses that: server validates, writes one pref; the page observes it. The server never touches the page.

## Scope: exactly four tools

| Tool | Does |
|---|---|
| `start_theme.get_schema` | Returns the fixed schema and current values. |
| `start_theme.preview` | Validates a proposal, returns the clamped result and any rejections; changes nothing. |
| `start_theme.apply` | Validates, then writes the one pref. User sees a confirmation toast with **Undo**. |
| `start_theme.reset` | Restores defaults. |

No tabs, history, cookies, files, navigation, search, page content, extensions or settings. A tool list that long-term stays four items is a security property: review any PR that adds a fifth.

## The schema (data, never code)

Closed enums and ranges only; unknown keys are **rejected**, not stripped.

| Field | Allowed |
|---|---|
| `theme` | enum of shipped theme ids (Launchpad + the calm theme) |
| `accent` | `^#[0-9a-f]{6}$`, then contrast-clamped to AA against the page background |
| `density` | `compact \| default \| roomy` |
| `background` | `none \| paper \| graphite \| dawn-line` (named presets; **no URL, no image, no CSS**) |
| `widgets` | booleans from a fixed list (clock, spaces, recent, search) |
| `layout` | enum (`centered`, `left`) |
| numbers | clamped to documented min/max |

**Excluded on purpose:** free text and URLs. A free-text tile or a URL tile lets a prompt-injected agent put a fake "Your account is locked, sign in" message or a phishing link on the page the user sees every day. If custom tiles are wanted later, they come from the user's own pins, never from the agent.

## Application rules (page side)

Persist as **one** string pref, size cap 4 KB. The page re-validates on **read**, not just on write (a pref can be edited, or synced if someone adds it to Sync: keep it out of `services.sync.prefs.sync`). It applies values only with `style.setProperty("--aki-…", value)` for validated numbers and hex; never `innerHTML`, `eval`, `new Function`, style text or `<link>`. Build the validated object with a whitelist loop (no `Object.assign` of parsed input: avoids prototype pollution).

## Transport and authorisation

- **Off by default.** No socket exists until the user enables it in Settings. Turning it off closes the socket.
- **127.0.0.1 only**, random port, one listener.
- **Per-connection approval:** first request shows a browser prompt with the client's self-reported name (labelled as unverified) and **Allow once / Allow for this session / Deny**. A 128-bit token is issued per approval, expires (default 1 hour), is shown once, and is revocable from Settings (a list of active connections with a Revoke button).
- Require `Authorization: Bearer <token>` on every request.
- Validate `Host` equals exactly `127.0.0.1:<port>`. **Reject any request that carries an `Origin` header** (non-browser MCP clients normally send none; web pages always do on cross-origin requests). Serve no CORS headers, so a web page can neither read replies nor pass a preflight.

## Attack vectors and mitigations

| Vector | How it works | Mitigation |
|---|---|---|
| **Prompt injection** | The user's agent reads a hostile web page that tells it to call `apply` with bad values. | Blast radius is the start page only. No free text or URLs, so no spoofed warnings. Contrast clamp prevents an unreadable page. Every apply shows a toast with Undo; keep last 5 revisions. |
| **Token theft** | Local malware or another user on a shared PC reads the token. | 128-bit random, per-connection, short expiry, revocable; loopback only. Honest limit: malware running as the same user can do much worse than restyle a page. Shared lab PCs (college!) are why the approval prompt exists. |
| **DNS rebinding / web page → localhost** | A malicious site makes the browser call `127.0.0.1`. | Exact `Host` check, reject any `Origin`, no CORS, bearer token required. |
| **Schema escape** | A value smuggles CSS or script through a field. | Closed enums, regex hex, numeric clamps, reject unknown keys, apply via `setProperty` only; re-validate on read. |
| **DoS** | Flood of requests, huge bodies, slow-loris, or restyling in a loop. | Max 1 concurrent connection, body ≤ 8 KB, 5 s read timeout, ≤ 6 applies/minute, debounce the page. Because `apply` is atomic and one pref, there is no partial state. |
| **Persistence abuse** | A bad theme survives restart and the user cannot recover. | One resettable pref; Settings has "Reset start page"; a safe-mode launch ignores the pref; bounded 4 KB. |
| **Capability creep** | A later change adds a tool and widens the scope. | The four-tool list is documented as a security property; Reviewer rejects additions. |
| **Port exposure when off** | An idle listener is attack surface. | Off means **no socket**, not "refuse requests". |
| **Private windows** | Customising leaks across contexts. | Private windows use defaults and ignore the pref. |
| **Information leak** | `get_schema` returns history or page data. | It returns only the schema and current theme values. |
| **Supply chain** | A third-party MCP SDK in chrome code. | Hand-write the tiny JSON-RPC handler over `nsIServerSocket`; no new dependency. |

## Needs a build or device to verify

`nsIServerSocket` loopback-only behaviour on Windows, whether Windows Firewall prompts for a loopback listener (I believe not: inference), Host/Origin handling with a real MCP client, the approval prompt UI, the pref observer re-applying the theme live, safe-mode behaviour, and a fuzz test of the validator. The validator itself is pure logic and **can** be unit-tested now with `node --test` (the `tools/aki/tests` pattern), including a fuzz and rejection corpus.

## Designer pairing

Needs the Designer for: the Settings panel (switch, active connections, Revoke), the approval prompt wording, the Undo toast, and the schema's visual ranges (what "roomy" means in tokens). Wording rule from north-star: plain, no "AI magic" language.

## Open

None from the CEO. Remaining: the Designer's wording and visuals (Settings panel, prompt, Undo toast).
