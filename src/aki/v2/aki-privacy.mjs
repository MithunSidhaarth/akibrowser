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
  PRIVATE_PERMISSION,
  UBO_ID,
  expiryMs,
  isRiskyDownload,
  readHealth,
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

// ------------------------------------------------ N1 ad-block health (singleton)
//
// Process-global so it survives the first window closing (the AddonManager
// listener is registered once, never per window). Detection lives here;
// display is delegated to whichever browser window is frontmost when a check
// fires, through that window's bus ("adblockNotify"), so the toast always runs
// in a live window. Never polled: it runs at startup and on uBO add-on events,
// each at an idle slot, plus one bounded retry for a transient read error.
const N1 = { started: false, pending: false, retries: 0 };

function readAdblockHealth() {
  return readHealth(
    () => lazy.AddonManager.getAddonByID(UBO_ID),
    () => lazy.ExtensionPermissions.get(UBO_ID)
  );
}

async function runAdblockCheck() {
  N1.pending = false;
  const win = Services.wm.getMostRecentBrowserWindow();
  if (!win || !win.AkiV2) {
    return; // no live window to show in; a later event re-checks
  }
  let health;
  try {
    health = await readAdblockHealth();
  } catch (e) {
    console.error("Aki: ad-block check", e);
    return;
  }
  // Best-effort repair of the private-window grant. Only reached when the
  // policy did not load; it persists the grant (ExtensionPermissions.add,
  // the same call Gecko makes) so the next start is correct even if the
  // policy stays broken. The toast below is still shown, honestly, because
  // the grant may not apply to the running extension this session.
  if (health.state === "private-off") {
    try {
      await lazy.ExtensionPermissions.add(UBO_ID, { permissions: [PRIVATE_PERMISSION], origins: [] });
    } catch (e) {
      console.error("Aki: private-window repair", e);
    }
  }
  if (health.state === "unknown" && N1.retries < 1) {
    N1.retries += 1;
    win.setTimeout(scheduleAdblockCheck, 5000); // one bounded retry, not a loop
  } else if (health.state !== "unknown") {
    N1.retries = 0;
  }
  const text = ADBLOCK_WARNINGS[health.state];
  if (text) {
    win.AkiV2.call("adblockNotify", text);
  }
}

function scheduleAdblockCheck() {
  if (N1.pending) {
    return;
  }
  const win = Services.wm.getMostRecentBrowserWindow();
  if (!win) {
    return;
  }
  N1.pending = true;
  win.requestIdleCallback(runAdblockCheck, { timeout: 5000 });
}

// ------------------------------------------ S5 permission expiry (singleton)
//
// Process-global so "permissions that expire" keeps working after the first
// window closes (C-18): the observer used to be owned by the first window and
// removed on its unload, which silently stopped camera/mic/location grants
// from ever expiring once that window was gone. It touches no window (pure
// perm bookkeeping), so it needs none; it reads the setting straight from the
// pref and is torn down at quit.
const S5 = { started: false };

function permExpiryObserver(subject, _topic, data) {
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
  const ms = expiryMs(Services.prefs.getStringPref("aki.privacy.permission-expiry", "hour"));
  if (ms < 0) {
    return;
  }
  const pm = Services.perms;
  if (ms === 0) {
    pm.addFromPrincipal(perm.principal, perm.type, perm.capability, pm.EXPIRE_SESSION);
  } else {
    pm.addFromPrincipal(perm.principal, perm.type, perm.capability, pm.EXPIRE_TIME, Date.now() + ms);
  }
}

function startPermExpiry() {
  if (S5.started) {
    return;
  }
  S5.started = true;
  Services.obs.addObserver(permExpiryObserver, "perm-changed");
  const onQuit = () => {
    Services.obs.removeObserver(permExpiryObserver, "perm-changed");
    Services.obs.removeObserver(onQuit, "quit-application-granted");
  };
  Services.obs.addObserver(onQuit, "quit-application-granted");
}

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

  // Process-global, once; survives this window closing (C-18).
  startPermExpiry();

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
  //
  // The detection/singleton lives at module scope (see N1 above). Here we only
  // wire this window in: expose the live state for the start page / Settings,
  // expose a toast that runs in THIS window, and — once per process — register
  // the AddonManager listener. uBlock Origin ships inside the installer
  // (distribution/, src/zen/distribution/moz.build); this never installs it.

  // Live state for the start page / Settings panel; always fresh.
  bus.expose("adblockHealth", () => readAdblockHealth());

  // Display hook: runAdblockCheck calls this on whichever window is frontmost.
  bus.expose("adblockNotify", text =>
    U.toast(text, [["Open add-ons", () => win.openTrustedLinkIn("about:addons", "tab")]], 12000)
  );

  // Register the uBO listener once per process (not tied to this window's
  // lifetime, so N1 survives the first window closing). Safe mode disables all
  // add-ons, so uBO being off there is expected, not a fault.
  if (!N1.started && !Services.appinfo.inSafeMode) {
    N1.started = true;
    const addonListener = {
      onEnabled: a => a.id === UBO_ID && scheduleAdblockCheck(),
      onDisabled: a => a.id === UBO_ID && scheduleAdblockCheck(),
      onInstalled: a => a.id === UBO_ID && scheduleAdblockCheck(),
      onUninstalled: a => a.id === UBO_ID && scheduleAdblockCheck(),
    };
    lazy.AddonManager.addAddonListener(addonListener);
    scheduleAdblockCheck();
  }

  return { toggleShield, openSweep };
}
