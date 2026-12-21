/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at http://mozilla.org/MPL/2.0/. */

/**
 * Start-theme MCP: the socket SHELL (W7b). BUILD-ONLY — none of this has run in
 * a build; it needs a real nsIServerSocket, a real MCP client and the approval
 * UI to verify. Every security DECISION lives in the pure core
 * (start-theme-server.mjs, 22 node tests); this file only does I/O: owns the
 * loopback socket, reads the pref, mints the token, applies the core's effect
 * and shows the Undo confirmation.
 *
 * Off by default: no socket exists until aki.newtab.mcp.enabled flips true.
 * Turning it off closes the socket — "off" means no listener, not "refuse
 * requests". Loopback-only (nsIServerSocket.init loopbackOnly = true),
 * one connection at a time, 8 KB body cap, 5 s read timeout, ≤6 applies/min.
 *
 * Spec + threat model: docs/upgrade/research/v2/start-theme-mcp.md. Build
 * TODOs are tagged BUILD: below.
 */

import {
  handleRequest,
  START_THEME_PREF,
  MAX_BODY_BYTES,
  defaultValue,
  toPrefString,
} from "resource:///modules/aki/aki-start-theme-server.mjs";
import { validateStartTheme } from "resource:///modules/aki/aki-start-theme-validator.mjs";

const lazy = {};
ChromeUtils.defineESModuleGetters(lazy, {
  setTimeout: "resource://gre/modules/Timer.sys.mjs",
  clearTimeout: "resource://gre/modules/Timer.sys.mjs",
});

const ENABLED_PREF = "aki.newtab.mcp.enabled";
const TOKEN_TTL_MS = 60 * 60 * 1000; // 1 hour (spec default)
const READ_TIMEOUT_MS = 5000;
const APPLY_WINDOW_MS = 60 * 1000;
const MAX_APPLIES_PER_WINDOW = 6;
const MAX_REVISIONS = 5; // Undo history kept in memory

export const AkiStartThemeMcp = {
  _socket: null,
  _port: 0,
  _token: null,
  _tokenExpiry: 0,
  _applyTimes: [], // ms timestamps, for the rate limit
  _revisions: [], // last pref strings, newest last, for Undo

  /** Called once from ZenPreloadedScripts. Wires the enable pref; opens if on. */
  init() {
    if (this._wired) {
      return;
    }
    this._wired = true;
    Services.prefs.addObserver(ENABLED_PREF, this);
    if (Services.prefs.getBoolPref(ENABLED_PREF, false)) {
      this.start();
    }
  },

  observe(_subject, topic, data) {
    if (topic === "nsPref:changed" && data === ENABLED_PREF) {
      if (Services.prefs.getBoolPref(ENABLED_PREF, false)) {
        this.start();
      } else {
        this.stop();
      }
    }
  },

  /** Open the loopback socket. BUILD: verify loopbackOnly binds 127.0.0.1 only. */
  start() {
    if (this._socket) {
      return;
    }
    const socket = Cc["@mozilla.org/network/server-socket;1"].createInstance(
      Ci.nsIServerSocket
    );
    // (port = -1 → OS-assigned, loopbackOnly = true, backlog = 1). The Beam
    // server's bug was loopbackOnly = false; here it is true.
    socket.init(-1, true, 1);
    this._port = socket.port;
    socket.asyncListen(this._listener);
    this._socket = socket;
    this._mintToken();
    // BUILD: surface the endpoint + token once in the approval UI / Settings.
    Services.obs.notifyObservers(null, "aki-start-theme-mcp-started");
  },

  /** Close the socket. Off means no listener at all. */
  stop() {
    if (this._socket) {
      this._socket.close();
      this._socket = null;
    }
    this._token = null;
    this._tokenExpiry = 0;
  },

  get endpoint() {
    return this._socket ? `http://127.0.0.1:${this._port}/` : "";
  },

  /** The token the user copies into their MCP client. Shown once; regenerable. */
  get token() {
    if (this._token && Date.now() < this._tokenExpiry) {
      return this._token;
    }
    return this._mintToken();
  },

  _mintToken() {
    const bytes = new Uint8Array(16); // 128-bit
    crypto.getRandomValues(bytes);
    this._token = Array.from(bytes, b => b.toString(16).padStart(2, "0")).join("");
    this._tokenExpiry = Date.now() + TOKEN_TTL_MS;
    return this._token;
  },

  // ---- socket listener ----------------------------------------------------

  _listener: {
    onSocketAccepted: (_serverSocket, transport) => {
      AkiStartThemeMcp._serve(transport);
    },
    onStopListening: () => {},
  },

  /**
   * Read one HTTP request off the transport (bounded), dispatch to the core,
   * write the response, close. BUILD: the raw read/parse loop needs a build to
   * verify (partial reads, chunked bodies, slow-loris via the timeout).
   */
  _serve(transport) {
    let input, output;
    try {
      input = transport
        .openInputStream(0, 0, 0)
        .QueryInterface(Ci.nsIAsyncInputStream);
      output = transport.openOutputStream(Ci.nsITransport.OPEN_BLOCKING, 0, 0);
    } catch (e) {
      console.error("aki-mcp: open streams", e);
      return;
    }

    const scriptable = Cc[
      "@mozilla.org/scriptableinputstream;1"
    ].createInstance(Ci.nsIScriptableInputStream);
    scriptable.init(input);

    let raw = "";
    let done = false;
    const finish = respText => {
      if (done) {
        return;
      }
      done = true;
      lazy.clearTimeout(timer);
      try {
        output.write(respText, respText.length);
      } catch (e) {
        console.error("aki-mcp: write", e);
      }
      try {
        input.close();
      } catch (_e) {}
      try {
        output.close();
      } catch (_e) {}
      try {
        transport.close(Cr.NS_OK);
      } catch (_e) {}
    };

    // Slow-loris / idle guard.
    const timer = lazy.setTimeout(() => finish(httpRaw(408, "")), READ_TIMEOUT_MS);

    const onData = () => {
      try {
        const avail = scriptable.available();
        if (avail) {
          raw += scriptable.read(avail);
        }
      } catch (_e) {
        finish(httpRaw(400, ""));
        return;
      }
      if (raw.length > MAX_BODY_BYTES + 4096) {
        // Headers + body cap (the core also rejects >8 KB bodies with 413).
        finish(httpRaw(413, ""));
        return;
      }
      const parsed = parseHttp(raw);
      if (!parsed) {
        // Need more bytes; keep waiting for the next notify.
        input.asyncWait(waiter, 0, 0, Services.tm.mainThread);
        return;
      }
      this._dispatch(parsed, finish);
    };

    const waiter = { onInputStreamReady: () => onData() };
    input.asyncWait(waiter, 0, 0, Services.tm.mainThread);
  },

  /** Build ctx, call the pure core, perform the effect, write the response. */
  _dispatch(req, finish) {
    const current = this._readCurrent();
    const ctx = {
      port: this._port,
      token: this.token,
      enabled: Services.prefs.getBoolPref(ENABLED_PREF, false),
      current,
    };

    let res;
    try {
      res = handleRequest(req, ctx);
    } catch (e) {
      console.error("aki-mcp: handler", e);
      finish(httpRaw(500, ""));
      return;
    }

    if (res.effect) {
      // Rate-limit only state-changing effects.
      if (!this._allowApply()) {
        finish(httpRaw(429, ""));
        return;
      }
      this._applyEffect(res.effect);
    }

    const { status, headers, body } = res.http;
    finish(httpRaw(status, body, headers));
  },

  _allowApply() {
    const now = Date.now();
    this._applyTimes = this._applyTimes.filter(t => now - t < APPLY_WINDOW_MS);
    if (this._applyTimes.length >= MAX_APPLIES_PER_WINDOW) {
      return false;
    }
    this._applyTimes.push(now);
    return true;
  },

  /** Read + re-validate the stored pref (defence in depth: a hand-edited pref). */
  _readCurrent() {
    const stored = Services.prefs.getStringPref(START_THEME_PREF, "");
    if (!stored) {
      return defaultValue();
    }
    const r = validateStartTheme(stored);
    return r.ok ? r.value : defaultValue();
  },

  _applyEffect(effect) {
    const before = Services.prefs.getStringPref(START_THEME_PREF, "");
    this._revisions.push(before);
    if (this._revisions.length > MAX_REVISIONS) {
      this._revisions.shift();
    }
    Services.prefs.setStringPref(START_THEME_PREF, effect.prefValue);
    // BUILD: show the confirmation toast with Undo (Designer wording).
    Services.obs.notifyObservers(null, "aki-start-theme-mcp-applied", effect.type);
  },

  /** Undo the last apply/reset. BUILD: wire to the toast's Undo button. */
  undo() {
    if (!this._revisions.length) {
      return;
    }
    const prev = this._revisions.pop();
    if (prev) {
      Services.prefs.setStringPref(START_THEME_PREF, prev);
    } else {
      Services.prefs.clearUserPref(START_THEME_PREF);
    }
  },

  /** Settings "Reset start page": clear the pref and the token. */
  reset() {
    Services.prefs.setStringPref(START_THEME_PREF, toPrefString(defaultValue()));
  },
};

// ---- tiny HTTP helpers (shell-local; no logic the core owns) --------------

/** Parse a raw request once headers (+ any Content-Length body) are complete.
 *  Returns { method, headers, body, bodyBytes } or null if more bytes needed. */
function parseHttp(raw) {
  const sep = raw.indexOf("\r\n\r\n");
  if (sep === -1) {
    return null;
  }
  const head = raw.slice(0, sep);
  const [requestLine, ...headerLines] = head.split("\r\n");
  const method = (requestLine.split(" ")[0] || "").toUpperCase();
  const headers = Object.create(null);
  for (const line of headerLines) {
    const i = line.indexOf(":");
    if (i > 0) {
      headers[line.slice(0, i).trim().toLowerCase()] = line.slice(i + 1).trim();
    }
  }
  const len = parseInt(headers["content-length"] || "0", 10) || 0;
  const body = raw.slice(sep + 4);
  if (body.length < len) {
    return null; // body still arriving
  }
  return { method, headers, body: body.slice(0, len), bodyBytes: len };
}

/** Serialise an HTTP response. No CORS headers are ever added. */
function httpRaw(status, body, headers = {}) {
  const reason =
    { 200: "OK", 202: "Accepted", 400: "Bad Request", 401: "Unauthorized",
      403: "Forbidden", 405: "Method Not Allowed", 408: "Request Timeout",
      413: "Payload Too Large", 429: "Too Many Requests", 500: "Internal Server Error",
      503: "Service Unavailable" }[status] || "OK";
  const bytes = new TextEncoder().encode(body || "").length;
  const lines = [`HTTP/1.1 ${status} ${reason}`, `Content-Length: ${bytes}`, "Connection: close"];
  for (const [k, v] of Object.entries(headers)) {
    lines.push(`${k}: ${v}`);
  }
  return lines.join("\r\n") + "\r\n\r\n" + (body || "");
}
