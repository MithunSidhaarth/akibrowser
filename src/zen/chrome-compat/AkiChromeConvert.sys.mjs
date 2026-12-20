/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at http://mozilla.org/MPL/2.0/. */

/**
 * AkiChromeConvert — the Chrome→Gecko fixes that go beyond the manifest id and
 * the service worker (AkiBrowser).
 *
 * Pure JS with no Gecko or Node globals, so the browser
 * (resource:///modules/aki/AkiChromeConvert.sys.mjs) and the Node tools/tests
 * (tools/chrome-compat/) share one copy. The in-browser Chrome Web Store
 * install flow that used to consume it was removed; the CRX converter tool
 * (tools/chrome-compat/convert-crx.mjs) still does.
 *
 * What it adds on top of convert-crx.mjs:
 *   - side_panel.default_path → sidebar_action.default_panel, so a Chrome side
 *     panel opens in Aki's sidebar;
 *   - a small compat shim, prepended to the background scripts, that provides
 *     chrome.sidePanel (on top of sidebarAction) and chrome.offscreen (as a
 *     hidden iframe in the background page, which Gecko event pages have),
 *     plus no-op ServiceWorker lifecycle hooks;
 *   - drops the "offscreen" and "sidePanel" permissions Gecko does not know.
 *
 * APIs with no Gecko counterpart (debugger, gcm, enterprise, Chrome OS ones)
 * stay unsupported; check-manifest.mjs reports them.
 */

export const SHIM_FILE = "aki-chrome-shim.js";

// Permissions Gecko rejects with a warning; the shim provides them instead.
const SHIMMED_PERMISSIONS = ["offscreen", "sidePanel"];

/**
 * The shim. Runs as the first background script. `root` is the global; it is
 * a parameter so the tests can run it against a fake extension API.
 */
export function akiChromeShim(root) {
  const api = root.browser || root.chrome;
  if (!api) return;
  if (!root.chrome) root.chrome = api;
  const chrome = root.chrome;

  // ServiceWorker lifecycle in an event page: install/activate never fire.
  // Extensions only need the calls not to throw.
  if (typeof root.skipWaiting !== "function") root.skipWaiting = () => Promise.resolve();
  if (!root.clients) root.clients = { claim: () => Promise.resolve(), matchAll: () => Promise.resolve([]) };

  // chrome.sidePanel on top of sidebarAction.
  if (!chrome.sidePanel && api.sidebarAction) {
    const sb = api.sidebarAction;
    let behavior = { openPanelOnActionClick: false };
    let listening = false;
    const onAction = () => { if (behavior.openPanelOnActionClick) sb.toggle ? sb.toggle() : sb.open(); };
    chrome.sidePanel = {
      setOptions(opts = {}) {
        const jobs = [];
        if (opts.path) {
          jobs.push(sb.setPanel(opts.tabId != null ? { tabId: opts.tabId, panel: opts.path } : { panel: opts.path }));
        }
        if (opts.enabled === false && sb.close) jobs.push(sb.close());
        return Promise.all(jobs).then(() => undefined);
      },
      getOptions(opts = {}) {
        return sb.getPanel(opts.tabId != null ? { tabId: opts.tabId } : {})
          .then((path) => ({ path, enabled: true, ...(opts.tabId != null ? { tabId: opts.tabId } : {}) }));
      },
      // Must be called from a user gesture, like Chrome's own open().
      open() { return sb.open(); },
      setPanelBehavior(b = {}) {
        behavior = { ...behavior, ...b };
        const action = api.action || api.browserAction;
        if (!listening && action && action.onClicked) {
          action.onClicked.addListener(onAction);
          listening = true;
        }
        return Promise.resolve();
      },
      getPanelBehavior() { return Promise.resolve({ ...behavior }); },
    };
  }

  // chrome.offscreen as a hidden iframe in the background page.
  if (!chrome.offscreen && root.document && api.runtime) {
    let frame = null;
    chrome.offscreen = {
      Reason: new Proxy({}, { get: (_t, k) => String(k) }),
      createDocument(opts = {}) {
        if (frame) return Promise.reject(new Error("Only a single offscreen document may be created."));
        frame = root.document.createElement("iframe");
        frame.hidden = true;
        frame.src = api.runtime.getURL(opts.url || "");
        root.document.documentElement.appendChild(frame);
        return new Promise((resolve) => {
          frame.addEventListener("load", () => resolve(), { once: true });
        });
      },
      closeDocument() {
        if (frame) { frame.remove(); frame = null; }
        return Promise.resolve();
      },
      hasDocument() { return Promise.resolve(!!frame); },
    };
    if (api.runtime.getContexts === undefined) {
      api.runtime.getContexts = (filter = {}) => {
        const types = filter.contextTypes || [];
        const wantOffscreen = !types.length || types.includes("OFFSCREEN_DOCUMENT");
        return Promise.resolve(frame && wantOffscreen ? [{ contextType: "OFFSCREEN_DOCUMENT", documentUrl: frame.src }] : []);
      };
    }
  }
}

export const SHIM_SOURCE =
  "/* Added by Aki: Chrome API shim (sidePanel, offscreen). */\n" +
  `(${akiChromeShim.toString()})(globalThis);\n`;

/**
 * Apply the side panel / offscreen fixes to an already id- and
 * background-converted manifest. Mutates `m`. Returns { changes, needsShim }:
 * when needsShim is true the caller must add SHIM_SOURCE to the package as
 * SHIM_FILE (it is already listed in background.scripts).
 */
export function applyChromeApiShims(m) {
  const changes = [];
  const perms = [...(m.permissions || []), ...(m.optional_permissions || [])];
  const usesSidePanel = !!m.side_panel || perms.includes("sidePanel");
  const usesOffscreen = perms.includes("offscreen");

  if (m.side_panel?.default_path && !m.sidebar_action) {
    const icon = m.action?.default_icon || m.browser_action?.default_icon || m.icons;
    m.sidebar_action = {
      default_panel: m.side_panel.default_path,
      default_title: m.action?.default_title || m.name || "Panel",
      ...(icon ? { default_icon: icon } : {}),
      open_at_install: false,
    };
    changes.push(`Mapped side_panel "${m.side_panel.default_path}" to sidebar_action (opens in Aki's sidebar).`);
  }
  if ("side_panel" in m) delete m.side_panel;

  for (const key of ["permissions", "optional_permissions"]) {
    if (!Array.isArray(m[key])) continue;
    const kept = m[key].filter((p) => !SHIMMED_PERMISSIONS.includes(p));
    if (kept.length !== m[key].length) {
      m[key] = kept;
      changes.push(`Removed Chrome-only ${key} entries (${SHIMMED_PERMISSIONS.join(", ")}); the Aki shim provides them.`);
    }
  }

  const needsShim = (usesSidePanel || usesOffscreen) && !!m.background;
  if (needsShim) {
    if (Array.isArray(m.background.scripts)) {
      if (!m.background.scripts.includes(SHIM_FILE)) m.background.scripts.unshift(SHIM_FILE);
    } else if (m.background.page) {
      // A background page: the shim must be added to the page by hand.
      changes.push(`Background page "${m.background.page}" needs <script src="${SHIM_FILE}"> added first.`);
    }
    changes.push(`Added ${SHIM_FILE} (chrome.sidePanel and chrome.offscreen for Gecko) as the first background script.`);
  }
  return { changes, needsShim };
}
