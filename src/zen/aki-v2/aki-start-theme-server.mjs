/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at http://mozilla.org/MPL/2.0/. */

/**
 * Start-theme MCP: the PURE request core (W7b). No sockets, no Services, no
 * browser globals — so the whole security boundary (auth, Origin, Host, method,
 * body cap, schema rejection, off-by-default) runs identically in the
 * parent-process socket shell and under `node --test`. The shell
 * (src/zen/aki-v2/AkiStartThemeMcp.sys.mjs, build-only) does only I/O: it owns
 * the nsIServerSocket, reads/writes the one pref, mints the token, and shows
 * the approval + Undo UI. It calls handleRequest() and then performs the
 * returned `effect` — this file decides, the shell acts.
 *
 * Spec: docs/upgrade/research/v2/start-theme-mcp.md (threat model, frozen
 * 2026-12-21) + MCP revision 2026-07-28 (Streamable HTTP; Origin MUST be
 * validated, 127.0.0.1 binding, bearer token, sessions removed → GET/DELETE
 * 405). We are STRICTER than the spec: we reject ANY Origin header, not only
 * invalid ones, and require a token (the spec makes auth optional).
 *
 * Exactly four tools, forever: get_schema, preview, apply, reset. A fifth tool
 * is a security regression — the short list is itself a mitigation. No tool
 * returns free text or URLs (no phishing tiles); values are closed enums and
 * contrast-clamped hex only, enforced by the shared validator.
 *
 * Ships from src/zen/aki-v2/ at resource:///modules/aki/ (moz.build), the same
 * single-source pattern as aki-customize-model.mjs: the browser imports it and
 * node imports it from tools/aki/tests/ — one validator, one core, no copy.
 */

import {
  validateStartTheme,
  DEFAULTS,
  THEMES,
  DENSITIES,
  BACKGROUNDS,
  LAYOUTS,
  WIDGET_KEYS,
  NUMBERS,
} from "./aki-start-theme-validator.mjs";

// The one pref the validated theme is persisted to (JSON string, ≤4 KB by the
// validator's own cap). The start page re-validates it on read. Kept OUT of
// services.sync.prefs.sync on purpose (threat model: a synced hostile theme).
export const START_THEME_PREF = "aki.newtab.start-theme";

// MCP revision we implement and advertise. Re-verify at build time; the spec
// moves. Older clients may send an Mcp-Session-Id header — we ignore it.
export const PROTOCOL_VERSION = "2026-07-28";

export const SERVER_INFO = Object.freeze({
  name: "Aki start-theme",
  version: "1",
});

// Transport caps (threat model: DoS / huge bodies). The socket shell also
// enforces concurrency, read timeout and rate limit; the byte cap is here so
// it is covered by tests.
export const MAX_BODY_BYTES = 8192;

// The four tools. This list is a security property: a PR that adds a fifth is
// rejected. `inputSchema` is advertised for MCP clients; the validator is the
// real gate, not this schema.
export const TOOLS = Object.freeze([
  {
    name: "get_schema",
    description:
      "Return the fixed start-theme schema (allowed enums and ranges) and the current values. Reads nothing else.",
    inputSchema: { type: "object", properties: {}, additionalProperties: false },
  },
  {
    name: "preview",
    description:
      "Validate a proposed start theme and return the clamped result and any rejected keys. Changes nothing.",
    inputSchema: themeInputSchema(),
  },
  {
    name: "apply",
    description:
      "Validate a proposed start theme and, if valid, apply it. The user sees a confirmation with Undo. Rejected proposals change nothing.",
    inputSchema: themeInputSchema(),
  },
  {
    name: "reset",
    description: "Restore the start page to its default theme.",
    inputSchema: { type: "object", properties: {}, additionalProperties: false },
  },
]);

const TOOL_NAMES = new Set(TOOLS.map(t => t.name));

/** The advertised input schema for preview/apply (closed; no free text/URL). */
function themeInputSchema() {
  const props = {
    theme: { type: "string", enum: [...THEMES] },
    accent: { type: "string", pattern: "^#[0-9a-fA-F]{6}$" },
    density: { type: "string", enum: [...DENSITIES] },
    background: { type: "string", enum: [...BACKGROUNDS] },
    layout: { type: "string", enum: [...LAYOUTS] },
    widgets: {
      type: "object",
      additionalProperties: false,
      properties: Object.fromEntries(WIDGET_KEYS.map(k => [k, { type: "boolean" }])),
    },
  };
  for (const [name, spec] of Object.entries(NUMBERS)) {
    props[name] = { type: "number", minimum: spec.min, maximum: spec.max };
  }
  return { type: "object", additionalProperties: false, properties: props };
}

/** Canonical pref string for a validated value (round-trips through validate). */
export function toPrefString(value) {
  return JSON.stringify(value);
}

/** The defaults as a validated value (for reset). */
export function defaultValue() {
  return validateStartTheme({}).value;
}

/** What get_schema returns: the closed schema plus the current values. */
export function schemaDescriptor(current) {
  return {
    protocolVersion: PROTOCOL_VERSION,
    tools: TOOLS.map(t => t.name),
    schema: {
      theme: [...THEMES],
      accent: "#rrggbb (contrast-clamped to AA against the background)",
      density: [...DENSITIES],
      background: [...BACKGROUNDS],
      layout: [...LAYOUTS],
      widgets: [...WIDGET_KEYS],
      numbers: Object.fromEntries(
        Object.entries(NUMBERS).map(([k, s]) => [k, { min: s.min, max: s.max }])
      ),
    },
    current: current ?? defaultValue(),
  };
}

// ---- HTTP transport gate --------------------------------------------------

const JSON_HEADERS = { "Content-Type": "application/json" };

/** A fixed, body-less HTTP error (no CORS headers are ever served). */
function httpError(status) {
  return { status, headers: { "Content-Type": "text/plain" }, body: "" };
}

/**
 * Pre-RPC checks, in order. Returns null when the request may proceed, or a
 * ready-to-send HTTP error response. Every failure is a plain HTTP status with
 * no JSON-RPC body and no CORS headers, so a web page learns nothing.
 *
 * @param {{method:string, headers:object, bodyBytes:number}} req
 *   headers are case-insensitive-normalised to lowercase keys by the caller.
 * @param {{port:number, token:string, enabled:boolean}} ctx
 */
export function checkTransport(req, ctx) {
  // Off by default: the shell closes the socket when disabled, so this is a
  // defensive backstop only.
  if (!ctx.enabled) {
    return httpError(503);
  }

  const h = req.headers || {};

  // Sessions were removed in this revision: only POST is a valid method; GET
  // and DELETE on the endpoint are 405. Anything else is 405 too.
  if (req.method !== "POST") {
    return httpError(405);
  }

  // Exact Host match (defends DNS-rebinding together with the Origin rule).
  if (h.host !== `127.0.0.1:${ctx.port}`) {
    return httpError(403);
  }

  // Reject ANY Origin header. Non-browser MCP clients send none; a web page
  // always sends one on a cross-origin request. Stricter than the spec.
  if ("origin" in h) {
    return httpError(403);
  }

  // Bearer token in the Authorization header only — never a URL. Constant
  // string compare is fine here: the token is 128-bit random and local.
  if (h.authorization !== `Bearer ${ctx.token}`) {
    return httpError(401);
  }

  // Body cap (DoS). The shell also times out slow reads.
  if (req.bodyBytes > MAX_BODY_BYTES) {
    return httpError(413);
  }

  return null;
}

// ---- JSON-RPC dispatch ----------------------------------------------------

function rpcResult(id, result) {
  return {
    http: { status: 200, headers: JSON_HEADERS, body: JSON.stringify({ jsonrpc: "2.0", id, result }) },
    effect: null,
  };
}
function rpcError(id, code, message, extra) {
  return {
    http: {
      status: 200,
      headers: JSON_HEADERS,
      body: JSON.stringify({ jsonrpc: "2.0", id: id ?? null, error: { code, message } }),
    },
    effect: null,
  };
}
// MCP tools/call result: human-readable text + structured payload. `isError`
// marks a validation refusal (a normal tool outcome, not a protocol error).
function toolResult(id, payload, isError = false) {
  return rpcResult(id, {
    content: [{ type: "text", text: JSON.stringify(payload) }],
    structuredContent: payload,
    isError,
  });
}

/**
 * Full handler: transport gate, then JSON-RPC dispatch over the four tools.
 * Never throws. Returns { http:{status,headers,body}, effect }.
 *   effect === null          → the shell writes nothing.
 *   { type:"apply", prefValue, value, clamped } → shell persists prefValue.
 *   { type:"reset", prefValue, value }          → shell persists prefValue.
 * The shell shows the Undo confirmation on a non-null effect.
 *
 * @param {{method:string, headers:object, body:string, bodyBytes?:number}} req
 * @param {{port:number, token:string, enabled:boolean, current?:object}} ctx
 */
export function handleRequest(req, ctx) {
  const headers = lowerHeaders(req.headers);
  const bodyBytes = req.bodyBytes ?? byteLength(req.body);
  const gate = checkTransport({ method: req.method, headers, bodyBytes }, ctx);
  if (gate) {
    return { http: gate, effect: null };
  }

  let msg;
  try {
    msg = JSON.parse(req.body);
  } catch {
    return rpcError(null, -32700, "Parse error");
  }
  if (msg === null || typeof msg !== "object" || Array.isArray(msg) || msg.jsonrpc !== "2.0") {
    return rpcError(msg && msg.id, -32600, "Invalid Request");
  }

  const { id, method, params } = msg;

  switch (method) {
    case "initialize":
      return rpcResult(id, {
        protocolVersion: PROTOCOL_VERSION,
        capabilities: { tools: {} },
        serverInfo: SERVER_INFO,
      });

    case "notifications/initialized":
      // A notification (no id): acknowledge with no RPC body.
      return { http: { status: 202, headers: { "Content-Type": "text/plain" }, body: "" }, effect: null };

    case "tools/list":
      return rpcResult(id, { tools: TOOLS });

    case "tools/call":
      return handleToolCall(id, params, ctx);

    default:
      return rpcError(id, -32601, "Method not found");
  }
}

function handleToolCall(id, params, ctx) {
  const name = params && params.name;
  if (!TOOL_NAMES.has(name)) {
    return rpcError(id, -32602, "Unknown tool");
  }
  const args = (params && params.arguments) ?? {};
  const current = ctx.current ?? defaultValue();

  switch (name) {
    case "get_schema":
      return toolResult(id, schemaDescriptor(current));

    case "preview": {
      const r = validateStartTheme(args);
      return toolResult(id, { ok: r.ok, value: r.value, errors: r.errors, clamped: r.clamped });
    }

    case "apply": {
      const r = validateStartTheme(args);
      if (!r.ok) {
        // Nothing applied: a refusal is a tool outcome, not a transport error.
        return toolResult(id, { ok: false, value: current, errors: r.errors, clamped: [] }, true);
      }
      const out = toolResult(id, { ok: true, value: r.value, errors: [], clamped: r.clamped });
      out.effect = { type: "apply", prefValue: toPrefString(r.value), value: r.value, clamped: r.clamped };
      return out;
    }

    case "reset": {
      const value = defaultValue();
      const out = toolResult(id, { ok: true, value, errors: [], clamped: [] });
      out.effect = { type: "reset", prefValue: toPrefString(value), value };
      return out;
    }

    default:
      return rpcError(id, -32602, "Unknown tool");
  }
}

// ---- helpers --------------------------------------------------------------

/** Lowercase header keys so the checks are case-insensitive (HTTP headers are). */
export function lowerHeaders(headers) {
  const out = Object.create(null);
  for (const k of Object.keys(headers || {})) {
    out[k.toLowerCase()] = headers[k];
  }
  return out;
}

/** UTF-8 byte length without pulling in Buffer (works in node and chrome JS). */
function byteLength(s) {
  if (typeof s !== "string") {
    return 0;
  }
  return new TextEncoder().encode(s).length;
}
