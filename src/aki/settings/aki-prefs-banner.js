/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at http://mozilla.org/MPL/2.0/. */

/* Aki: hide the "Your browser is being managed by your organization" notice in
 * stock about:preferences (#policies-container-content) WHEN the only active
 * enterprise policies are Aki's own baseline — the bundled uBlock Origin and
 * NoDefaultBookmarks that policies.json sets on every install. Those are the
 * browser being itself, not an admin override, so the notice is noise.
 *
 * This mirrors the Zen settings-window hook (ZenSettingsGeneral
 * #suppressOrgBannerForAkiDefaults); the menu path opens that window, but any
 * pane request (Sync, Manage account, #sync, searchFirefoxSettings) falls
 * through to stock about:preferences, which this covers.
 *
 * Fail open, always: on any error, or any extra / changed / missing policy,
 * the notice is left exactly as Firefox set it (shown). A real managed browser
 * is never masked — worst case the suppression simply doesn't fire.
 */
(function () {
  function init() {
    const el = document.getElementById("policies-container-content");
    if (!el) {
      return;
    }
    import("chrome://browser/content/aki/aki-policy-banner-logic.mjs")
      .then(m => {
        const { akiPoliciesOnly } = m;
        const apply = () => {
          if (el.hidden) {
            return; // already hidden (by Firefox or by us); nothing to do
          }
          try {
            if (akiPoliciesOnly(Services.policies.getActivePolicies())) {
              el.hidden = true;
            }
          } catch (e) {
            /* fail open: leave the notice shown */
          }
        };
        // Firefox unhides the notice during init, which may run after us, so
        // re-check whenever its hidden state changes.
        apply();
        new MutationObserver(apply).observe(el, {
          attributes: true,
          attributeFilter: ["hidden"],
        });
      })
      .catch(() => {
        /* fail open: logic module missing -> leave the notice shown */
      });
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init, { once: true });
  } else {
    init();
  }
})();
