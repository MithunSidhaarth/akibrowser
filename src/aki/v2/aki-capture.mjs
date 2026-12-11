/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at http://mozilla.org/MPL/2.0/. */

/**
 * F4 Capture studio — Alt+Shift+C (or right-click → Capture…):
 *  Visible part · Full page (up to 20,000 px tall) · Region (drag a box) ·
 *  Clip (5 or 10 seconds of the tab as a WebM video, saved to Downloads).
 * Pictures open in the editor tab (aki-capture.html): arrow, box, text,
 * blur brush, undo, Copy and Save. Nothing is uploaded anywhere.
 */

const EDITOR = "chrome://browser/content/aki/aki-capture.html";
const stash = new Map(); // id -> Blob, read once by the editor

export function takeCapture(id) {
  const b = stash.get(id);
  stash.delete(id);
  return b || null;
}

export function initCapture(U, bus) {
  const { win, doc, h } = U;
  const gBrowser = win.gBrowser;

  async function snap(rect, scale) {
    const wg = gBrowser.selectedBrowser.browsingContext?.currentWindowGlobal;
    if (!wg) {
      throw new Error("no page");
    }
    const bitmap = await wg.drawSnapshot(rect, scale, "rgb(255,255,255)");
    const c = h("canvas");
    c.width = bitmap.width;
    c.height = bitmap.height;
    c.getContext("2d").drawImage(bitmap, 0, 0);
    bitmap.close();
    return new Promise((res, rej) => c.toBlob(b => (b ? res(b) : rej(new Error("empty"))), "image/png"));
  }

  function toEditor(blob) {
    const id = String(Date.now());
    stash.set(id, blob);
    gBrowser.selectedTab = gBrowser.addTrustedTab(EDITOR + "#" + id);
  }

  async function capture(kind) {
    const b = gBrowser.selectedBrowser;
    const dpr = Math.min(win.devicePixelRatio || 1, 2);
    try {
      if (kind === "visible") {
        toEditor(await snap(null, dpr));
      } else if (kind === "full") {
        const d = await U.ask(b, "AkiPage:Dims", {});
        if (!d) {
          throw new Error("no dims");
        }
        const scale = d.h * dpr > 16000 ? 16000 / d.h : dpr;
        toEditor(await snap(new win.DOMRect(0, 0, d.w, d.h), scale));
      } else if (kind === "region") {
        const r = await pickRegion();
        if (!r) {
          return;
        }
        const d = (await U.ask(b, "AkiPage:Dims", {})) || { x: 0, y: 0 };
        toEditor(await snap(new win.DOMRect(r.x + d.x, r.y + d.y, r.w, r.h), dpr));
      } else if (kind.startsWith("clip")) {
        await clip(kind === "clip10" ? 10 : 5);
      }
    } catch (e) {
      console.error("Aki capture", e);
      U.toast("Couldn't capture this page.");
    }
  }

  function pickRegion() {
    const browser = gBrowser.selectedBrowser;
    const box = browser.getBoundingClientRect();
    const veil = h("div", "aki-capture-veil", { tabindex: "-1" });
    Object.assign(veil.style, { left: box.left + "px", top: box.top + "px", width: box.width + "px", height: box.height + "px" });
    const sel = h("div", "aki-capture-sel");
    const hint = h("div", "aki-capture-hint", {}, "Drag to choose an area · Esc to cancel");
    veil.append(sel, hint);
    doc.documentElement.appendChild(veil);
    veil.focus();
    return new Promise(resolve => {
      let start = null;
      let rect = null;
      const done = r => {
        veil.remove();
        resolve(r);
      };
      veil.addEventListener("keydown", e => e.key === "Escape" && done(null));
      veil.addEventListener("mousedown", e => {
        start = { x: e.clientX - box.left, y: e.clientY - box.top };
      });
      veil.addEventListener("mousemove", e => {
        if (!start) {
          return;
        }
        const x = e.clientX - box.left;
        const y = e.clientY - box.top;
        rect = { x: Math.min(x, start.x), y: Math.min(y, start.y), w: Math.abs(x - start.x), h: Math.abs(y - start.y) };
        Object.assign(sel.style, { left: rect.x + "px", top: rect.y + "px", width: rect.w + "px", height: rect.h + "px", display: "block" });
      });
      veil.addEventListener("mouseup", () => done(rect && rect.w > 4 && rect.h > 4 ? rect : null));
    });
  }

  async function clip(seconds) {
    const wg = gBrowser.selectedBrowser.browsingContext?.currentWindowGlobal;
    const first = await wg.drawSnapshot(null, 1, "rgb(255,255,255)");
    const c = h("canvas");
    c.width = first.width;
    c.height = first.height;
    const ctx = c.getContext("2d");
    ctx.drawImage(first, 0, 0);
    first.close();
    const stream = c.captureStream(12);
    const rec = new win.MediaRecorder(stream, { mimeType: "video/webm" });
    const chunks = [];
    rec.ondataavailable = e => e.data.size && chunks.push(e.data);
    rec.start(500);
    doc.documentElement.setAttribute("aki-recording", "");
    U.toast(`Recording ${seconds} seconds…`, [], seconds * 1000);
    const until = Date.now() + seconds * 1000;
    while (Date.now() < until) {
      try {
        const bm = await wg.drawSnapshot(null, 1, "rgb(255,255,255)");
        ctx.drawImage(bm, 0, 0, c.width, c.height);
        bm.close();
      } catch (e) {
        break;
      }
      await new Promise(r => win.setTimeout(r, 70));
    }
    const stopped = new Promise(r => (rec.onstop = r));
    rec.stop();
    await stopped;
    doc.documentElement.removeAttribute("aki-recording");
    const blob = new win.Blob(chunks, { type: "video/webm" });
    const { Downloads } = ChromeUtils.importESModule("resource://gre/modules/Downloads.sys.mjs");
    const dir = await Downloads.getPreferredDownloadsDirectory();
    const path = PathUtils.join(dir, `Aki clip ${new Date().toISOString().slice(0, 19).replace(/[T:]/g, "-")}.webm`);
    await IOUtils.write(path, new Uint8Array(await blob.arrayBuffer()));
    U.toast("Clip saved to Downloads", [
      [
        "Show",
        () => {
          const f = Cc["@mozilla.org/file/local;1"].createInstance(Ci.nsIFile);
          f.initWithPath(path);
          f.reveal();
        },
      ],
    ]);
  }

  function openPicker() {
    const { panel, body } = U.panel("aki-capture-panel", "Capture");
    const opts = [
      ["visible", "Visible part"],
      ["full", "Full page"],
      ["region", "Choose an area"],
      ["clip5", "5-second clip"],
      ["clip10", "10-second clip"],
    ].map(([k, label]) => {
      const b = h("button", "aki-v2-iconbtn wide", { type: "button" }, label);
      b.addEventListener("click", () => {
        panel.hidePopup();
        win.setTimeout(() => capture(k), 150);
      });
      return b;
    });
    body.replaceChildren(...opts);
    U.open(panel);
  }

  U.key("capture", "C", "alt,shift", openPicker);
  U.menuItem("contentAreaContextMenu", "aki-capture", "Capture…", openPicker, () => !win.gContextMenu?.onTextInput);
  return { capture, openPicker };
}
