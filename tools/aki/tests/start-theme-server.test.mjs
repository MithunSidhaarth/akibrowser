/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at http://mozilla.org/MPL/2.0/. */

/**
 * Tests for the start-theme MCP request core. These cover the whole security
 * boundary with a fake request object — no socket needed. The socket shell
 * (build-only) is not exercised here; only the decisions it relies on are.
 */

import { test } from "node:test";
import assert from "node:assert/strict";
import {
  handleRequest,
  checkTransport,
  lowerHeaders,
  schemaDescriptor,
  defaultValue,
  toPrefString,
  TOOLS,
  MAX_BODY_BYTES,
  PROTOCOL_VERSION,
  START_THEME_PREF,
} from "../../../src/zen/aki-v2/aki-start-theme-server.mjs";
import { validateStartTheme } from "../../../src/zen/aki-v2/aki-start-theme-validator.mjs";

const PORT = 51234;
const TOKEN = "a".repeat(32); // stands in for a 128-bit hex token
const CTX = { port: PORT, token: TOKEN, enabled: true };

/** A well-formed authorised POST with the given JSON-RPC body object. */
function post(bodyObj, over = {}) {
  const body = typeof bodyObj === "string" ? bodyObj : JSON.stringify(bodyObj);
  return {
    method: "POST",
    headers: {
      Host: `127.0.0.1:${PORT}`,
      Authorization: `Bearer ${TOKEN}`,
      "Content-Type": "application/json",
      ...over,
    },
    body,
  };
}

const rpc = (method, params, id = 1) => ({ jsonrpc: "2.0", id, method, params });
const bodyOf = res => JSON.parse(res.http.body);

// ---- off by default -------------------------------------------------------

test("disabled: every request is 503, nothing applied", () => {
  const res = handleRequest(post(rpc("tools/list")), { ...CTX, enabled: false });
  assert.equal(res.http.status, 503);
  assert.equal(res.effect, null);
});

// ---- method ---------------------------------------------------------------

test("GET and DELETE are 405 (sessions removed in this revision)", () => {
  for (const method of ["GET", "DELETE", "PUT", "HEAD"]) {
    const res = handleRequest({ ...post(rpc("tools/list")), method }, CTX);
    assert.equal(res.http.status, 405, method);
    assert.equal(res.effect, null);
  }
});

// ---- Host -----------------------------------------------------------------

test("wrong or missing Host is 403", () => {
  assert.equal(handleRequest(post(rpc("tools/list"), { Host: "localhost:" + PORT }), CTX).http.status, 403);
  assert.equal(handleRequest(post(rpc("tools/list"), { Host: "127.0.0.1:1" }), CTX).http.status, 403);
  assert.equal(handleRequest(post(rpc("tools/list"), { Host: "evil.example" }), CTX).http.status, 403);
  const noHost = post(rpc("tools/list"));
  delete noHost.headers.Host;
  assert.equal(handleRequest(noHost, CTX).http.status, 403);
});

// ---- Origin (stricter than spec: ANY origin is rejected) ------------------

test("any Origin header is 403, even a loopback one", () => {
  for (const origin of ["http://127.0.0.1:" + PORT, "https://evil.example", "null", ""]) {
    const res = handleRequest(post(rpc("tools/list"), { Origin: origin }), CTX);
    assert.equal(res.http.status, 403, JSON.stringify(origin));
  }
});

// ---- auth -----------------------------------------------------------------

test("missing, malformed or wrong bearer token is 401", () => {
  const noAuth = post(rpc("tools/list"));
  delete noAuth.headers.Authorization;
  assert.equal(handleRequest(noAuth, CTX).http.status, 401);
  assert.equal(handleRequest(post(rpc("tools/list"), { Authorization: TOKEN }), CTX).http.status, 401); // no "Bearer "
  assert.equal(handleRequest(post(rpc("tools/list"), { Authorization: "Bearer wrong" }), CTX).http.status, 401);
  assert.equal(handleRequest(post(rpc("tools/list"), { Authorization: "Basic " + TOKEN }), CTX).http.status, 401);
});

test("a token in the query string does NOT authorise (header only)", () => {
  // The core never reads a URL; prove auth comes from the header alone.
  const noAuth = post(rpc("tools/list"));
  delete noAuth.headers.Authorization;
  noAuth.url = `/?access_token=${TOKEN}`; // ignored by the core
  assert.equal(handleRequest(noAuth, CTX).http.status, 401);
});

// ---- body cap -------------------------------------------------------------

test("oversized body is 413 before any parsing", () => {
  const big = "x".repeat(MAX_BODY_BYTES + 1);
  const res = handleRequest({ ...post(rpc("tools/list")), body: big, bodyBytes: big.length }, CTX);
  assert.equal(res.http.status, 413);
});

// ---- happy-path JSON-RPC --------------------------------------------------

test("initialize advertises the pinned protocol + server info", () => {
  const r = bodyOf(handleRequest(post(rpc("initialize")), CTX));
  assert.equal(r.result.protocolVersion, PROTOCOL_VERSION);
  assert.ok(r.result.serverInfo.name);
});

test("tools/list returns exactly the four tools, forever", () => {
  const r = bodyOf(handleRequest(post(rpc("tools/list")), CTX));
  assert.deepEqual(
    r.result.tools.map(t => t.name).sort(),
    ["apply", "get_schema", "preview", "reset"]
  );
  assert.equal(TOOLS.length, 4);
});

test("get_schema returns closed enums + current, no history/page data", () => {
  const current = validateStartTheme({ theme: "launchpad" }).value;
  const r = bodyOf(handleRequest(post(rpc("tools/call", { name: "get_schema" })), { ...CTX, current }));
  const payload = r.result.structuredContent;
  assert.deepEqual(payload.tools.sort(), ["apply", "get_schema", "preview", "reset"]);
  assert.ok(Array.isArray(payload.schema.theme));
  assert.deepEqual(payload.current, current);
  // No key that could leak browsing data.
  assert.ok(!("history" in payload) && !("tabs" in payload) && !("url" in payload));
});

test("preview validates but applies nothing", () => {
  const res = handleRequest(post(rpc("tools/call", { name: "preview", arguments: { density: "roomy" } })), CTX);
  assert.equal(res.effect, null);
  const payload = bodyOf(res).result.structuredContent;
  assert.equal(payload.ok, true);
  assert.equal(payload.value.density, "roomy");
});

test("apply on a valid proposal returns an apply effect with the pref string", () => {
  const res = handleRequest(post(rpc("tools/call", { name: "apply", arguments: { background: "graphite" } })), CTX);
  assert.ok(res.effect);
  assert.equal(res.effect.type, "apply");
  // The effect's pref string round-trips through the validator unchanged.
  assert.deepEqual(validateStartTheme(res.effect.prefValue).value, res.effect.value);
  assert.equal(res.effect.value.background, "graphite");
  assert.equal(bodyOf(res).result.isError, false);
});

test("apply reports the contrast clamp without failing", () => {
  // A low-contrast accent on the light background is clamped, not rejected.
  const res = handleRequest(
    post(rpc("tools/call", { name: "apply", arguments: { accent: "#fff5f0", background: "paper" } })),
    CTX
  );
  assert.ok(res.effect, "a clamped accent still applies");
  const payload = bodyOf(res).result.structuredContent;
  assert.deepEqual(payload.clamped, ["accent"]);
  assert.notEqual(payload.value.accent, "#fff5f0");
});

// ---- schema rejection: nothing is applied ---------------------------------

test("apply on a rejected proposal applies NOTHING", () => {
  const bad = [
    { theme: "not-a-theme" },
    { background: "url(http://evil)" },
    { layout: "centered; }" },
    { widgets: { clock: "yes" } },
    { surprise: 1 }, // unknown key: rejected, not stripped
    { accent: "javascript:alert(1)" },
  ];
  for (const args of bad) {
    const res = handleRequest(post(rpc("tools/call", { name: "apply", arguments: args })), CTX);
    assert.equal(res.effect, null, JSON.stringify(args));
    const payload = bodyOf(res).result.structuredContent;
    assert.equal(payload.ok, false, JSON.stringify(args));
    assert.ok(bodyOf(res).result.isError);
  }
});

test("a literal __proto__ in the request JSON is rejected (real pollution path)", () => {
  // A JS object literal {__proto__:...} sets the prototype, not an own key, so
  // the attack only exists in raw JSON text — which JSON.parse turns into an
  // OWN __proto__ key. Feed the body verbatim.
  const raw =
    '{"jsonrpc":"2.0","id":1,"method":"tools/call","params":' +
    '{"name":"apply","arguments":{"__proto__":{"polluted":true},"background":"paper"}}}';
  const res = handleRequest(post(raw), CTX);
  assert.equal(res.effect, null);
  assert.equal(bodyOf(res).result.structuredContent.ok, false);
  assert.ok(!({}).polluted, "global prototype must be untouched");
});

test("reset returns the defaults as an effect", () => {
  const res = handleRequest(post(rpc("tools/call", { name: "reset" })), CTX);
  assert.equal(res.effect.type, "reset");
  assert.deepEqual(res.effect.value, defaultValue());
  assert.equal(res.effect.prefValue, toPrefString(defaultValue()));
});

// ---- JSON-RPC envelope errors ---------------------------------------------

test("bad JSON is -32700; non-2.0 is -32600; unknown method -32601; unknown tool -32602", () => {
  assert.equal(bodyOf(handleRequest(post("{not json"), CTX)).error.code, -32700);
  assert.equal(bodyOf(handleRequest(post({ jsonrpc: "1.0", id: 1, method: "x" }), CTX)).error.code, -32600);
  assert.equal(bodyOf(handleRequest(post(rpc("no_such_method")), CTX)).error.code, -32601);
  assert.equal(
    bodyOf(handleRequest(post(rpc("tools/call", { name: "evil_tool" })), CTX)).error.code,
    -32602
  );
});

test("an Mcp-Session-Id header is ignored, not rejected", () => {
  const res = handleRequest(post(rpc("tools/list"), { "Mcp-Session-Id": "abc" }), CTX);
  assert.equal(res.http.status, 200);
});

test("header checks are case-insensitive", () => {
  const h = lowerHeaders({ HOST: "x", Authorization: "y" });
  assert.equal(h.host, "x");
  assert.equal(h.authorization, "y");
  // Lowercased real headers still authorise.
  const res = handleRequest(
    {
      method: "POST",
      headers: { host: `127.0.0.1:${PORT}`, authorization: `Bearer ${TOKEN}` },
      body: JSON.stringify(rpc("tools/list")),
    },
    CTX
  );
  assert.equal(res.http.status, 200);
});

test("no response ever carries a CORS header", () => {
  const cases = [
    handleRequest(post(rpc("tools/list")), CTX),
    handleRequest(post(rpc("tools/list"), { Origin: "https://evil.example" }), CTX),
    handleRequest(post(rpc("tools/call", { name: "apply", arguments: { background: "paper" } })), CTX),
  ];
  for (const res of cases) {
    for (const k of Object.keys(res.http.headers)) {
      assert.ok(!k.toLowerCase().startsWith("access-control-"), k);
    }
  }
});

// ---- the pref name must stay out of Sync ----------------------------------

test("the persisted pref is the documented one", () => {
  assert.equal(START_THEME_PREF, "aki.newtab.start-theme");
});

// ---- fuzz: never throws, never applies an unsafe value --------------------

test("fuzz: 1000 hostile tool-calls never throw and never apply unsafe output", () => {
  // Fixed-seed LCG so a failure reproduces (same contract as the validator fuzz).
  let s = 0x5a7b9c1d;
  const rnd = () => ((s = (s * 1103515245 + 12345) & 0x7fffffff) / 0x7fffffff);
  const pick = a => a[Math.floor(rnd() * a.length)];
  const junk = () =>
    pick([
      "<script>",
      "url(x)",
      "'; drop",
      "#ggg",
      "#abc",
      "}",
      "expression(1)",
      "\u0000",
      "javascript:1",
      123,
      -1,
      true,
      null,
      {},
      { __proto__: { x: 1 } },
      "roomy",
      "launchpad",
      "#a8411a",
    ]);
  const KEYS = ["theme", "accent", "density", "background", "layout", "widgets", "__proto__", "zzz"];

  for (let i = 0; i < 1000; i++) {
    const args = {};
    const n = Math.floor(rnd() * 4);
    for (let j = 0; j < n; j++) {
      args[pick(KEYS)] = junk();
    }
    const tool = pick(["get_schema", "preview", "apply", "reset", "preview"]);
    let res;
    assert.doesNotThrow(() => {
      res = handleRequest(post(rpc("tools/call", { name: tool, arguments: args })), CTX);
    }, JSON.stringify(args));

    // Any applied value must be a fixed point of the validator (safe + stable),
    // and its string FIELDS (not the JSON envelope's braces) must be free of
    // CSS/script punctuation.
    if (res.effect) {
      const v = res.effect.value;
      const reval = validateStartTheme(res.effect.prefValue);
      assert.ok(reval.ok, "applied value re-validates: " + res.effect.prefValue);
      assert.deepEqual(reval.value, res.effect.value, "applied value is a fixed point");
      const fields = [v.theme, v.accent, v.density, v.background, v.layout].join("|");
      assert.ok(!/[<>(){};]|url\(|javascript:|expression\(/i.test(fields), fields);
    }
  }
});
