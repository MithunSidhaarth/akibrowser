/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at http://mozilla.org/MPL/2.0/. */

/**
 * AkiBeamServer — Beam: send tabs, a space or a file to a phone or another
 * computer on the same Wi-Fi, and receive back, with no account and no cloud.
 *
 * Starting a beam opens a tiny HTTP server on the local network for one
 * session. The QR code holds http://<this-PC's LAN address>:<port>/b/<token>,
 * where the token is 128 random bits. Only that URL works; every other path
 * is a 404. The session ends when the Beam panel closes or after 10 minutes,
 * and the server stops with it.
 *
 * What the other device gets: a light page listing the links (tap to open),
 * a download button for a file, and a box to send a link, text or a file
 * back. Files received go to the Downloads folder; links open as tabs.
 *
 * Honest limits: it is plain HTTP on your own network (browsers do not allow
 * HTTPS to a bare LAN address without a certificate), protected by the
 * one-time secret token and the short lifetime, not by end-to-end
 * encryption. Windows may ask once to allow Aki through the firewall.
 *
 * STATUS: written against Gecko's nsIServerSocket APIs; needs a build to
 * verify (CLAUDE.md §6).
 */

const lazy = {};
ChromeUtils.defineESModuleGetters(lazy, {
  NetUtil: "resource://gre/modules/NetUtil.sys.mjs",
  Downloads: "resource://gre/modules/Downloads.sys.mjs",
});

const LIFETIME_MS = 10 * 60 * 1000;
const MAX_UPLOAD = 200 * 1024 * 1024;

function esc(s) {
  return String(s).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
}

function randomToken() {
  const a = new Uint8Array(16);
  crypto.getRandomValues(a);
  return [...a].map(b => b.toString(16).padStart(2, "0")).join("");
}

function isPrivateV4(ip) {
  return /^(10\.|192\.168\.|172\.(1[6-9]|2\d|3[01])\.)/.test(ip);
}

/** Best guess at this computer's address on the local network. */
async function lanAddress() {
  const dns = Cc["@mozilla.org/network/dns-service;1"].getService(Ci.nsIDNSService);
  const host = dns.myHostName;
  const rec = await new Promise(resolve => {
    try {
      dns.asyncResolve(
        host,
        Ci.nsIDNSService.RESOLVE_TYPE_DEFAULT,
        Ci.nsIDNSService.RESOLVE_DISABLE_IPV6,
        null,
        {
          QueryInterface: ChromeUtils.generateQI(["nsIDNSListener"]),
          onLookupComplete: (_req, r, status) => resolve(Components.isSuccessCode(status) ? r : null),
        },
        Services.tm.mainThread,
        {}
      );
    } catch (e) {
      resolve(null);
    }
  });
  const ips = [];
  try {
    rec?.QueryInterface(Ci.nsIDNSAddrRecord);
    while (rec?.hasMore()) {
      ips.push(rec.getNextAddrAsString());
    }
  } catch (e) {}
  return ips.find(isPrivateV4) || ips.find(ip => !ip.startsWith("127.")) || null;
}

function page(session) {
  const items = session.items
    .map(
      it =>
        `<a class="it" href="${esc(it.url)}"><b>${esc(it.title || it.url)}</b><span>${esc(
          it.url.replace(/^https?:\/\//, "").slice(0, 80)
        )}</span></a>`
    )
    .join("");
  const file = session.file
    ? `<a class="it dl" href="/b/${session.token}/file" download="${esc(session.file.name)}"><b>Download ${esc(
        session.file.name
      )}</b><span>${(session.file.size / 1048576).toFixed(1)} MB</span></a>`
    : "";
  return `<!DOCTYPE html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>Aki Beam</title><style>
body{margin:0;font:16px/1.45 system-ui,sans-serif;background:#0d0b12;color:#f4f1f8;padding:20px}
h1{font-size:24px;margin:8px 0 4px}p{color:#a79fb6;margin:0 0 18px}
.line{height:2px;width:90px;background:linear-gradient(90deg,#FF9688,#EE7FC0,#AA7DE6);border-radius:2px;margin:10px 0 18px}
.it{display:block;padding:14px 16px;border:1px solid #2c2638;border-radius:14px;margin-bottom:10px;color:inherit;text-decoration:none;background:#1a1624}
.it b{display:block}.it span{color:#a79fb6;font-size:13px;word-break:break-all}.dl{border-color:#EE7FC0}
form{margin-top:22px;display:grid;gap:10px}textarea,input{font:16px system-ui;border-radius:12px;border:1px solid #2c2638;background:#15121d;color:#fff;padding:12px}
button{min-height:48px;border:0;border-radius:999px;font:600 16px system-ui;background:linear-gradient(90deg,#FF9688,#EE7FC0,#AA7DE6);color:#1a0f1f}
#s{color:#6ee7a8;min-height:1.4em}
</style></head><body><h1>Aki Beam</h1><p>From ${esc(session.from)}</p><div class="line"></div>
${items}${file}
<form id="f"><textarea id="t" rows="3" placeholder="Send a link or text back to Aki"></textarea>
<input type="file" id="u"><button>Send to Aki</button><div id="s"></div></form>
<script>
document.getElementById('f').onsubmit=async e=>{e.preventDefault();const s=document.getElementById('s');
const t=document.getElementById('t').value.trim(),u=document.getElementById('u').files[0];
try{if(t){await fetch(location.pathname.replace(/\\/$/,'')+'/text',{method:'POST',body:t});}
if(u){s.textContent='Sending '+u.name+'…';await fetch(location.pathname.replace(/\\/$/,'')+'/up',{method:'POST',headers:{'X-Name':encodeURIComponent(u.name)},body:u});}
s.textContent='Sent to Aki';document.getElementById('t').value='';}catch(err){s.textContent='Could not send: '+err.message;}};
</script></body></html>`;
}

class Connection {
  QueryInterface = ChromeUtils.generateQI(["nsIInputStreamCallback"]);

  constructor(server, transport) {
    this.server = server;
    this.transport = transport;
    this.input = transport.openInputStream(0, 0, 0).QueryInterface(Ci.nsIAsyncInputStream);
    this.output = transport.openOutputStream(Ci.nsITransport.OPEN_BLOCKING, 0, 0);
    this.bin = Cc["@mozilla.org/binaryinputstream;1"].createInstance(Ci.nsIBinaryInputStream);
    this.bin.setInputStream(this.input);
    this.buf = [];
    this.size = 0;
    this.head = null;
    this.wait();
  }

  wait() {
    this.input.asyncWait(this, 0, 0, Services.tm.mainThread);
  }

  onInputStreamReady() {
    let avail = 0;
    try {
      avail = this.input.available();
    } catch (e) {
      return this.close();
    }
    if (avail) {
      const chunk = this.bin.readByteArray(avail);
      this.buf.push(Uint8Array.from(chunk));
      this.size += chunk.length;
    }
    if (this.size > MAX_UPLOAD + 65536) {
      return this.reply(413, "text/plain", "Too large");
    }
    const all = this.joined();
    if (!this.head) {
      const text = new TextDecoder("latin1").decode(all.subarray(0, Math.min(all.length, 16384)));
      const end = text.indexOf("\r\n\r\n");
      if (end === -1) {
        return all.length > 16384 ? this.reply(400, "text/plain", "Bad request") : this.wait();
      }
      const lines = text.slice(0, end).split("\r\n");
      const [method, path] = lines[0].split(" ");
      const headers = {};
      for (const l of lines.slice(1)) {
        const i = l.indexOf(":");
        if (i > 0) {
          headers[l.slice(0, i).trim().toLowerCase()] = l.slice(i + 1).trim();
        }
      }
      this.head = { method, path, headers, bodyStart: end + 4, length: parseInt(headers["content-length"] || "0", 10) || 0 };
    }
    if (all.length - this.head.bodyStart < this.head.length) {
      return this.wait();
    }
    const body = all.subarray(this.head.bodyStart, this.head.bodyStart + this.head.length);
    return this.server.handle(this, this.head, body);
  }

  joined() {
    if (this.buf.length === 1) {
      return this.buf[0];
    }
    const out = new Uint8Array(this.size);
    let o = 0;
    for (const b of this.buf) {
      out.set(b, o);
      o += b.length;
    }
    this.buf = [out];
    return out;
  }

  writeHead(status, type, length, extra = "") {
    const reason = { 200: "OK", 204: "No Content", 400: "Bad Request", 404: "Not Found", 410: "Gone", 413: "Too Large" }[status] || "OK";
    const h =
      `HTTP/1.1 ${status} ${reason}\r\nContent-Type: ${type}\r\nContent-Length: ${length}\r\n` +
      `Cache-Control: no-store\r\nReferrer-Policy: no-referrer\r\nX-Content-Type-Options: nosniff\r\nConnection: close\r\n${extra}\r\n`;
    this.output.write(h, h.length);
  }

  reply(status, type, text) {
    const bytes = new TextEncoder().encode(text);
    try {
      this.writeHead(status, type, bytes.length);
      const bout = Cc["@mozilla.org/binaryoutputstream;1"].createInstance(Ci.nsIBinaryOutputStream);
      bout.setOutputStream(this.output);
      bout.writeByteArray(bytes);
    } catch (e) {}
    this.close();
  }

  sendFile(path, name, size) {
    try {
      this.writeHead(200, "application/octet-stream", size, `Content-Disposition: attachment; filename*=UTF-8''${encodeURIComponent(name)}\r\n`);
      const file = new lazy.FileUtils_File(path);
      const fis = Cc["@mozilla.org/network/file-input-stream;1"].createInstance(Ci.nsIFileInputStream);
      fis.init(file, -1, -1, 0);
      lazy.NetUtil.asyncCopy(fis, this.output, () => this.close());
    } catch (e) {
      console.error("Beam: file send failed", e);
      this.close();
    }
  }

  close() {
    try {
      this.input.close();
      this.output.close();
      this.transport.close(Cr.NS_OK);
    } catch (e) {}
  }
}

ChromeUtils.defineLazyGetter(lazy, "FileUtils_File", () =>
  Components.Constructor("@mozilla.org/file/local;1", "nsIFile", "initWithPath")
);

class BeamSession {
  QueryInterface = ChromeUtils.generateQI(["nsIServerSocketListener"]);

  constructor({ items, file, from }, handlers) {
    this.token = randomToken();
    this.items = (items || []).filter(it => /^https?:\/\//.test(it.url)).slice(0, 200);
    this.file = file || null; // {path, name, size}
    this.from = from || "Aki";
    this.handlers = handlers || {};
    this.socket = null;
    this.timer = null;
    this.url = null;
  }

  async start() {
    const ip = await lanAddress();
    if (!ip) {
      throw new Error("no-network");
    }
    this.socket = Cc["@mozilla.org/network/server-socket;1"].createInstance(Ci.nsIServerSocket);
    this.socket.init(-1, false, 8);
    this.socket.asyncListen(this);
    this.url = `http://${ip}:${this.socket.port}/b/${this.token}`;
    this.timer = setTimeout(() => this.stop(), LIFETIME_MS);
    return this.url;
  }

  onSocketAccepted(_socket, transport) {
    new Connection(this, transport);
  }

  onStopListening() {}

  async handle(conn, head, body) {
    const base = `/b/${this.token}`;
    const path = head.path.split("?")[0].replace(/\/$/, "");
    if (!this.socket || !(path === base || path.startsWith(base + "/"))) {
      return conn.reply(404, "text/plain", "Not found");
    }
    const sub = path.slice(base.length);
    this.handlers.onVisit?.();
    if (head.method === "GET" && sub === "") {
      return conn.reply(200, "text/html; charset=utf-8", page(this));
    }
    if (head.method === "GET" && sub === "/file" && this.file) {
      return conn.sendFile(this.file.path, this.file.name, this.file.size);
    }
    if (head.method === "POST" && sub === "/text") {
      const text = new TextDecoder().decode(body).trim().slice(0, 100000);
      if (text) {
        this.handlers.onText?.(text);
      }
      return conn.reply(204, "text/plain", "");
    }
    if (head.method === "POST" && sub === "/up") {
      let name = "beam-file";
      try {
        name = decodeURIComponent(head.headers["x-name"] || name);
      } catch (e) {}
      name = name.replace(/[\\/:*?"<>|\u0000-\u001f]/g, "_").slice(0, 180) || "beam-file";
      try {
        const dir = await lazy.Downloads.getPreferredDownloadsDirectory();
        let target = PathUtils.join(dir, name);
        for (let i = 1; await IOUtils.exists(target); i++) {
          target = PathUtils.join(dir, name.replace(/(\.[^.]*)?$/, ` (${i})$1`));
        }
        await IOUtils.write(target, body);
        this.handlers.onFile?.(target, name);
      } catch (e) {
        console.error("Beam: could not save upload", e);
        return conn.reply(400, "text/plain", "Could not save");
      }
      return conn.reply(204, "text/plain", "");
    }
    return conn.reply(404, "text/plain", "Not found");
  }

  stop() {
    clearTimeout(this.timer);
    try {
      this.socket?.close();
    } catch (e) {}
    this.socket = null;
    this.handlers.onStop?.();
  }
}

export const AkiBeamServer = {
  /**
   * Start a session. items: [{url,title}], file: {path,name,size}|null.
   * handlers: onVisit, onText(text), onFile(path,name), onStop.
   * Resolves to the session ({url, stop()}).
   */
  async start(payload, handlers) {
    const s = new BeamSession(payload, handlers);
    await s.start();
    return s;
  },
};
