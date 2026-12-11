/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at http://mozilla.org/MPL/2.0/. */

/**
 * R4 Beam — the window side. Alt+Shift+E, the tab menu ("Beam tab to
 * phone…") or the space menu ("Beam this space…") opens a panel with a QR
 * code. Scan it with a phone camera on the same Wi-Fi: the phone gets the
 * links (and a file if you added one) and can send a link, text or a file
 * back. See AkiBeamServer.sys.mjs for how the local server works and its
 * limits.
 */

import { qrcode } from "chrome://browser/content/zen-vendor/aki-qrcode.mjs";
import { shelfItem } from "chrome://browser/content/aki/aki-v2-logic.mjs";

const { AkiBeamServer } = ChromeUtils.importESModule("resource:///modules/aki/AkiBeamServer.sys.mjs");

export function initBeam(U, bus) {
  const { win, doc, h, xul } = U;
  const gBrowser = win.gBrowser;
  let session = null;

  const tabItems = tabs =>
    tabs
      .map(t => ({ url: t.linkedBrowser.currentURI.spec, title: t.label }))
      .filter(it => /^https?:/.test(it.url));

  function qrSvg(text) {
    const q = qrcode(0, "M");
    q.addData(text);
    q.make();
    const n = q.getModuleCount();
    const cell = 6;
    const size = (n + 8) * cell;
    let path = "";
    for (let r = 0; r < n; r++) {
      for (let c = 0; c < n; c++) {
        if (q.isDark(r, c)) {
          path += `M${(c + 4) * cell} ${(r + 4) * cell}h${cell}v${cell}h-${cell}z`;
        }
      }
    }
    const svg = doc.createElementNS("http://www.w3.org/2000/svg", "svg");
    svg.setAttribute("viewBox", `0 0 ${size} ${size}`);
    svg.setAttribute("class", "aki-beam-qr");
    svg.setAttribute("role", "img");
    svg.setAttribute("aria-label", "QR code for " + text);
    const bg = doc.createElementNS("http://www.w3.org/2000/svg", "rect");
    bg.setAttribute("width", size);
    bg.setAttribute("height", size);
    bg.setAttribute("rx", 18);
    bg.setAttribute("fill", "#fff");
    const p = doc.createElementNS("http://www.w3.org/2000/svg", "path");
    p.setAttribute("d", path);
    p.setAttribute("fill", "#0d0b12");
    svg.append(bg, p);
    return svg;
  }

  async function pickFile() {
    const fp = Cc["@mozilla.org/filepicker;1"].createInstance(Ci.nsIFilePicker);
    fp.init(win.browsingContext, "Choose a file to beam", Ci.nsIFilePicker.modeOpen);
    const res = await new Promise(r => fp.open(r));
    if (res !== Ci.nsIFilePicker.returnOK || !fp.file) {
      return null;
    }
    return { path: fp.file.path, name: fp.file.leafName, size: fp.file.fileSize };
  }

  async function beam(items, label, file = null) {
    session?.stop();
    session = null;
    const { panel, body } = U.panel("aki-beam-panel", "Beam");
    const status = h("p", "aki-v2-note", { role: "status" }, "Starting…");
    const received = h("div", "aki-beam-received");
    body.replaceChildren(h("p", "aki-beam-what", {}, label), status, received);
    U.open(panel);
    panel.addEventListener("popuphidden", () => {
      session?.stop();
      session = null;
    }, { once: true });
    try {
      session = await AkiBeamServer.start(
        { items, file, from: Services.dns.myHostName || "Aki" },
        {
          onVisit: () => (status.textContent = "Opened on your device. Keep this panel open to send more."),
          onText: text => {
            const isUrl = /^https?:\/\/\S+$/.test(text);
            if (isUrl) {
              gBrowser.addTrustedTab(text, { inBackground: true });
            } else {
              bus.call("addToShelf", shelfItem({ text }, Date.now()));
            }
            received.prepend(h("div", "aki-v2-row", {}, isUrl ? `Opened ${text.slice(0, 60)}` : `Text saved to your Shelf: “${text.slice(0, 50)}”`));
          },
          onFile: (path, name) => {
            received.prepend(h("div", "aki-v2-row", {}, `Saved ${name} to Downloads`));
            U.toast(`Beam: received ${name}`, [
              [
                "Show",
                () => {
                  const f = Cc["@mozilla.org/file/local;1"].createInstance(Ci.nsIFile);
                  f.initWithPath(path);
                  f.reveal();
                },
              ],
            ]);
          },
          onStop: () => (status.textContent = "Beam closed."),
        }
      );
    } catch (e) {
      status.textContent =
        e.message === "no-network"
          ? "Aki can't see a local network. Connect to Wi-Fi and try again."
          : "Couldn't start Beam: " + e.message;
      return;
    }
    const url = h("code", "aki-beam-url", {}, session.url);
    const addFile = h("button", "aki-v2-iconbtn wide", { type: "button" }, file ? `File: ${file.name}` : "Add a file…");
    addFile.addEventListener("click", async () => {
      const f = await pickFile();
      if (f) {
        beam(items, label, f);
      }
    });
    status.textContent = "Scan with your phone's camera. Both devices must be on the same Wi-Fi. Works for 10 minutes.";
    body.replaceChildren(qrSvg(session.url), h("p", "aki-beam-what", {}, label), url, status, addFile, received);
  }

  const beamTab = tab => {
    const t = tab || gBrowser.selectedTab;
    const items = tabItems([t]);
    beam(items, items.length ? `Sending “${t.label}”` : "Nothing to send from this tab. You can still receive.");
  };
  const beamSpace = () => {
    const id = win.gZenWorkspaces?.activeWorkspace;
    const tabs = gBrowser.tabs.filter(t => t.getAttribute("zen-workspace-id") === id && !t.hasAttribute("zen-empty-tab"));
    const items = tabItems(tabs);
    beam(items, `Sending ${items.length} tabs from this space`);
  };

  U.key("beam", "E", "alt,shift", () => beamTab());
  const tabMenu = doc.getElementById("tabContextMenu");
  if (tabMenu) {
    const it = xul("menuitem", { id: "aki-beam-tab", label: "Beam tab to phone…", class: "aki-v2-menuitem" });
    it.addEventListener("command", () => beamTab(win.TabContextMenu?.contextTab));
    tabMenu.appendChild(it);
  }
  const spaceMenu = doc.getElementById("zenWorkspaceMoreActions");
  if (spaceMenu) {
    const it = xul("menuitem", { id: "aki-beam-space", label: "Beam this space…", class: "aki-v2-menuitem" });
    it.addEventListener("command", beamSpace);
    spaceMenu.appendChild(it);
  }
  win.addEventListener("unload", () => session?.stop(), { once: true });
  return { beamTab, beamSpace };
}
