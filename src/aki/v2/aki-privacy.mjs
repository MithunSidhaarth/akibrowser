/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at http://mozilla.org/MPL/2.0/. */

/**
 * Security & privacy pieces that need code (the rest are prefs in
 * prefs/zen/aki-v2.yaml):
 *
 *  S2 Strict shield, relax per site: Alt+Shift+K or right-click → "Relax
 *     shield for this site" adds the site to the tracking-protection allow
 *     list and reloads; the same command turns it back on.
 *  S5 Permissions that expire: camera, mic, location, notifications, screen
 *     and VR grants you choose to remember now last for the time in
 *     aki.privacy.permission-expiry (visit / hour / day / never). A monthly
 *     sweep lists sites that still hold access, with Revoke.
 *  S8 Safe downloads: files that can run code get a sheet naming the site
 *     they came from, with Show in folder / Delete. Windows Defender scans
 *     every download as it is saved (Gecko's Attachment Services call).
 *  S9 Password health: once a week, if a saved login appears in a known
 *     breach, a note offers to open the password manager.
 *  R7 Dead-link rescue: a 404/410/5xx page or a site that does not answer
 *     gets a bar offering the last Internet Archive copy. Nothing is sent to
 *     the Archive unless you click.
 */

import {
  ADBLOCK_WARNINGS,
  EXPIRING_PERMS,
  UBO_ID,
  adblockHealth,
  adblockSnapshot,
  expiryMs,
  isRiskyDownload,
  sweepDue,
} from "chrome://browser/content/aki/aki-v2-logic.mjs";

const lazy = {};
ChromeUtils.defineESModuleGetters(lazy, {
  AddonManager: "resource://gre/modules/AddonManager.sys.mjs",
  ContentBlockingAllowList: "resource://gre/modules/ContentBlockingAllowList.sys.mjs",
  Downloads: "resource://gre/modules/Downloads.sys.mjs",
  ExtensionPermissions: "resource://gre/modules/ExtensionPermissions.sys.mjs",
  LoginBreaches: "resource:///modules/LoginBreaches.sys.mjs",
});

const DEAD_STATUS = new Set([404, 410, 500, 502, 503, 504, 520, 521, 522, 523, 524]);
const DEAD_ERRORS = new Set([0x804b001e /* UNKNOWN_HOST */, 0x804b000d /* CONNECTION_REFUSED */, 0x804b000e /* NET_TIMEOUT */]);
const WEEK = 7 * 24 * 60 * 60 * 1000;

export function initPrivacy(U, bus, { firstWindow }) {
  const { win, doc, h } = U;
  const gBrowser = win.gBrowser;

  // ------------------------------------------------------------ S2 relax

  async function toggleShield(browser = gBrowser.selectedBrowser) {
    const host = U.hostOf(browser);
    if (!host || !/^https?$/.test(browser.currentURI.scheme)) {
      return;
    }
    let relaxed = false;
    try {
      relaxed = lazy.ContentBlockingAllowList.includes(browser);
      if (relaxed) {
        lazy.ContentBlockingAllowList.remove(browser);
      } else {
        lazy.ContentBlockingAllowList.add(browser);
      }
    } catch (e) {
      console.error("Aki: shield toggle failed", e);
      return;
    }
    browser.reload();
    U.toast(relaxed ? `Strict shield back on for ${host}` : `Shield relaxed for ${host} only`, [
      ["Undo", () => toggleShield(browser)],
    ]);
  }
  U.key("shield", "K", "alt,shift", () => toggleShield());
  U.menuItem("contentAreaContextMenu", "aki-shield-relax", "Relax shield for this site", () => toggleShield(), () => {
    const b = gBrowser.selectedBrowser;
    const it = doc.getElementById("aki-shield-relax");
    let on = false;
    try {
      on = lazy.ContentBlockingAllowList.includes(b);
    } catch (e) {}
    if (it) {
      it.label = on ? "Turn strict shield back on" : "Relax shield for this site";
    }
    return /^https?$/.test(b.currentURI.scheme) && !win.gContextMenu?.onTextInput;
  });

  // ------------------------------------------------------ S5 permissions

  const permObserver = (subject, _topic, data) => {
    if (data !== "added" && data !== "changed") {
      return;
    }
    const perm = subject.QueryInterface(Ci.nsIPermission);
    if (!EXPIRING_PERMS.includes(perm.type) || perm.capability !== Ci.nsIPermissionManager.ALLOW_ACTION) {
      return;
    }
    if (perm.expireType !== Ci.nsIPermissionManager.EXPIRE_NEVER) {
      return;
    }
    const setting = U.pref("aki.privacy.permission-expiry", "hour");
    const ms = expiryMs(setting);
    if (ms < 0) {
      return;
    }
    const pm = Services.perms;
    if (ms === 0) {
      pm.addFromPrincipal(perm.principal, perm.type, perm.capability, pm.EXPIRE_SESSION);
    } else {
      pm.addFromPrincipal(perm.principal, perm.type, perm.capability, pm.EXPIRE_TIME, Date.now() + ms);
    }
  };
  if (firstWindow) {
    Services.obs.addObserver(permObserver, "perm-changed");
    win.addEventListener("unload", () => Services.obs.removeObserver(permObserver, "perm-changed"), { once: true });
  }

  function heldPermissions() {
    return Services.perms.all.filter(
      p => EXPIRING_PERMS.includes(p.type) && p.capability === Ci.nsIPermissionManager.ALLOW_ACTION
    );
  }

  const LABEL = { camera: "Camera", microphone: "Microphone", geo: "Location", "desktop-notification": "Notifications", screen: "Screen sharing", xr: "VR" };

  function openSweep() {
    const { panel, body } = U.panel("aki-sweep-panel", "Who still has access");
    const render = () => {
      const perms = heldPermissions();
      const rows = perms.map(p => {
        const row = h("div", "aki-v2-row");
        let host = "";
        try {
          host = p.principal.host || p.principal.origin;
        } catch (e) {}
        row.append(h("span", "aki-v2-grow", {}, `${host} · ${LABEL[p.type] || p.type}`));
        const b = h("button", "aki-v2-iconbtn", { type: "button" }, "Revoke");
        b.addEventListener("click", () => {
          Services.perms.removePermission(p);
          render();
        });
        row.appendChild(b);
        return row;
      });
      if (!rows.length) {
        rows.push(h("p", "aki-v2-empty", {}, "No site has camera, mic, location or notification access."));
      } else {
        const all = h("button", "aki-v2-primary", { type: "button" }, "Revoke all");
        all.addEventListener("click", () => {
          for (const p of heldPermissions()) {
            Services.perms.removePermission(p);
          }
          render();
        });
        rows.push(all);
      }
      body.replaceChildren(...rows);
    };
    render();
    U.open(panel);
  }
  bus.expose("openPermissionSweep", openSweep);

  if (firstWindow) {
    win.setTimeout(() => {
      const last = U.pref("aki.privacy.last-sweep", 0) * 1000;
      if (!sweepDue(last, Date.now())) {
        return;
      }
      Services.prefs.setIntPref("aki.privacy.last-sweep", Math.floor(Date.now() / 1000));
      const n = heldPermissions().length;
      if (n) {
        U.toast(`${n} site${n > 1 ? "s" : ""} still have camera, mic, location or notification access`, [["Review", openSweep]], 9000);
      }
    }, 20000);
  }

  // --------------------------------------------------- S8 safe downloads

  if (firstWindow) {
    (async () => {
      const list = await lazy.Downloads.getList(lazy.Downloads.PUBLIC);
      const view = {
        onDownloadChanged(dl) {
          if (!dl.succeeded || dl._akiSeen) {
            return;
          }
          dl._akiSeen = true;
          bus.emit("download-done", dl);
          const name = PathUtils.filename(dl.target.path);
          if (!U.pref("aki.downloads.risky-sheet", true) || !isRiskyDownload(name)) {
            return;
          }
          let from = "";
          try {
            from = new URL(dl.source.referrerInfo?.originalReferrer?.spec || dl.source.url).host;
          } catch (e) {}
          U.toast(
            `${name} can run programs. It came from ${from || "an unknown site"}; open it only if you trust it.`,
            [
              ["Show in folder", () => dl.showContainingDirectory()],
              [
                "Delete",
                async () => {
                  await dl.manuallyRemoveData?.();
                  await IOUtils.remove(dl.target.path, { ignoreAbsent: true });
                  await list.remove(dl);
                },
              ],
            ],
            12000
          );
        },
      };
      list.addView(view);
      win.addEventListener("unload", () => list.removeView(view), { once: true });
    })().catch(e => console.error("Aki: downloads view", e));
  }

  // -------------------------------------------------- S9 password health

  if (firstWindow) {
    win.setTimeout(async () => {
      const last = U.pref("aki.passwords.last-check", 0) * 1000;
      if (Date.now() - last < WEEK) {
        return;
      }
      Services.prefs.setIntPref("aki.passwords.last-check", Math.floor(Date.now() / 1000));
      try {
        const logins = await Services.logins.getAllLogins();
        if (!logins.length) {
          return;
        }
        const breached = await lazy.LoginBreaches.getPotentialBreachesByLoginGUID(logins);
        if (breached.size) {
          U.toast(
            `${breached.size} saved password${breached.size > 1 ? "s were" : " was"} in a data breach. Change ${breached.size > 1 ? "them" : "it"} soon.`,
            [["Review", () => win.openTrustedLinkIn("about:logins", "tab")]],
            12000
          );
        }
      } catch (e) {
        console.error("Aki: password health", e);
      }
    }, 45000);
  }

  // -------------------------------------------------- R7 dead-link rescue

  const progress = {
    onStateChange(browser, webProgress, request, flags, status) {
      if (!webProgress.isTopLevel || !(flags & Ci.nsIWebProgressListener.STATE_STOP) || !U.pref("aki.deadlink.enabled", true)) {
        return;
      }
      if (!(flags & Ci.nsIWebProgressListener.STATE_IS_NETWORK)) {
        return;
      }
      let url = "";
      let dead = false;
      try {
        const ch = request.QueryInterface(Ci.nsIChannel);
        url = ch.originalURI?.spec || ch.URI.spec;
        if (DEAD_ERRORS.has(status)) {
          dead = true;
        } else if (ch instanceof Ci.nsIHttpChannel) {
          dead = DEAD_STATUS.has(ch.responseStatus);
        }
      } catch (e) {
        return;
      }
      if (!dead || !/^https?:\/\//.test(url) || /(^|\.)archive\.org\//.test(url.replace(/^https?:\/\//, ""))) {
        return;
      }
      if (browser.browsingContext?.usePrivateBrowsing) {
        return;
      }
      showRescue(browser, url);
    },
  };
  gBrowser.addTabsProgressListener(progress);
  win.addEventListener("unload", () => gBrowser.removeTabsProgressListener(progress), { once: true });

  async function showRescue(browser, url) {
    const box = gBrowser.getNotificationBox(browser);
    if (box.getNotificationWithValue("aki-deadlink")) {
      return;
    }
    try {
      await box.appendNotification(
        "aki-deadlink",
        {
          label: "This page seems to be gone. Aki can open the last saved copy from the Internet Archive.",
          priority: box.PRIORITY_INFO_MEDIUM,
        },
        [
          {
            label: "Open saved copy",
            callback: () => {
              browser.fixupAndLoadURIString("https://web.archive.org/web/2/" + url, {
                triggeringPrincipal: Services.scriptSecurityManager.getSystemPrincipal(),
              });
            },
          },
        ]
      );
    } catch (e) {
      console.error("Aki: dead-link bar", e);
    }
  }

  // ------------------------------------------------ N1 ad-block health

  // uBlock Origin ships inside the installer (distribution/, see
  // src/zen/distribution/moz.build). This check does NOT install or repair
  // anything on its own: if ads have silently come back (the add-on is
  // blocklisted, broke on an update, or the bundle failed to land) it shows
  // one toast with the one action that fixes it. Turning it off stays the
  // user's choice and is never warned about.
  //
  // Event-driven, never polled: it runs once at startup and again only when
  // AddonManager reports uBO changing. Each run waits for an idle slot so it
  // adds no work to window load (quality-bar performance budget).

  async function readAdblockHealth() {
    let addon = null;
    let perms = null;
    try {
      addon = await lazy.AddonManager.getAddonByID(UBO_ID);
      if (addon) {
        perms = await lazy.ExtensionPermissions.get(UBO_ID);
      }
    } catch (e) {
      console.error("Aki: ad-block health read", e);
    }
    return adblockHealth(adblockSnapshot(addon, perms));
  }

  function installUbo() {
    (async () => {
      try {
        const install = await lazy.AddonManager.getInstallForURL(
          "https://addons.mozilla.org/firefox/downloads/latest/ublock-origin/latest.xpi",
          { telemetryInfo: { source: "aki" } }
        );
        await install.install();
      } catch (e) {
        console.error("Aki: uBO install", e);
        U.toast("Couldn't install uBlock Origin. Open Add-ons to add it.", [
          ["Open add-ons", () => win.openTrustedLinkIn("about:addons", "tab")],
        ]);
      }
    })();
  }

  let checkPending = false;
  function scheduleAdblockCheck() {
    if (checkPending) {
      return;
    }
    checkPending = true;
    win.requestIdleCallback(async () => {
      checkPending = false;
      // One window shows the toast, not every open window.
      if (Services.wm.getMostRecentBrowserWindow() !== win) {
        return;
      }
      const health = await readAdblockHealth();
      const text = ADBLOCK_WARNINGS[health.state];
      if (!text) {
        return;
      }
      const action =
        health.fix === "install"
          ? ["Install", installUbo]
          : ["Open add-ons", () => win.openTrustedLinkIn("about:addons", "tab")];
      U.toast(text, [action], 12000);
    });
  }

  // The start page and Settings read the live state; always fresh.
  bus.expose("adblockHealth", () => readAdblockHealth());

  // Safe mode disables all add-ons, so uBO being off is expected, not a fault.
  if (firstWindow && !Services.appinfo.inSafeMode) {
    const addonListener = {
      onEnabled: a => a.id === UBO_ID && scheduleAdblockCheck(),
      onDisabled: a => a.id === UBO_ID && scheduleAdblockCheck(),
      onInstalled: a => a.id === UBO_ID && scheduleAdblockCheck(),
      onUninstalled: a => a.id === UBO_ID && scheduleAdblockCheck(),
    };
    lazy.AddonManager.addAddonListener(addonListener);
    win.addEventListener("unload", () => lazy.AddonManager.removeAddonListener(addonListener), { once: true });
    scheduleAdblockCheck();
  }

  return { toggleShield, openSweep };
}
