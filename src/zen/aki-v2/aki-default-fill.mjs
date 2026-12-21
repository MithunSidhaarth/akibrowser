/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at http://mozilla.org/MPL/2.0/. */

/*
 * Aki default-space fill: "Dawn is an accent, never a fill."
 *
 * The default Job/Work/Home spaces used to be seeded with a one-colour dawn
 * gradient at opacity 0.35. That gradient tints the whole window through the
 * lightweight-theme path at the engine's windowAlpha floor (~31%) — the pink
 * sidebar the CEO rejected, which opacity can't lower below the floor. The
 * fix seeds an EMPTY gradient instead, so the chrome stays native paper
 * (light) / graphite (dark) and follows the OS scheme, and the space colour
 * lives only in the dot/pill/selected-edge.
 *
 * This module is pure (no chrome globals) so it can be unit-tested with node.
 */

// The three dawn seed colours, in the order #createFirstRunWorkspaces used.
export const DAWN_SEED = [
  [238, 127, 192], // Job  (rocket)
  [255, 150, 136], // Work (briefcase)
  [170, 125, 230], // Home (heart)
];

// Default-space icon basename → accent colour, so the dot/pill keep their
// colour once the backdrop gradient is gone. The icon persists on the
// workspace, so this survives a restart without a dedicated theme column.
const ICON_ACCENT = {
  "rocket.svg": [238, 127, 192],
  "briefcase.svg": [255, 150, 136],
  "heart.svg": [170, 125, 230],
};

/**
 * True only for a space whose theme is EXACTLY the old seeded dawn fill: one
 * explicit-lightness primary dawn colour at opacity 0.35, not user-customised.
 * A space the user themed (different colour, opacity, extra stops, custom
 * flag) never matches, so the one-time migration leaves it alone.
 *
 * @param {object} theme - a workspace theme ({gradientColors, opacity, ...})
 * @returns {boolean}
 */
export function isOldSeededDawnFill(theme) {
  if (!theme || theme.opacity !== 0.35) {
    return false;
  }
  const gc = theme.gradientColors;
  if (!Array.isArray(gc) || gc.length !== 1) {
    return false;
  }
  const stop = gc[0];
  if (
    !stop ||
    stop.isCustom !== false ||
    stop.isPrimary !== true ||
    stop.algorithm !== "" ||
    stop.type !== "explicit-lightness" ||
    !Array.isArray(stop.c) ||
    stop.c.length !== 3
  ) {
    return false;
  }
  const expectedLightness = Math.round((Math.max(...stop.c) / 255) * 100);
  if (stop.lightness !== expectedLightness) {
    return false;
  }
  return DAWN_SEED.some(
    d => d[0] === stop.c[0] && d[1] === stop.c[1] && d[2] === stop.c[2]
  );
}

/**
 * The dot/pill accent for a default space, derived from its (persistent)
 * icon. Returns a CSS "rgb(r, g, b)" string, or null for a space whose icon
 * isn't one of the defaults (then there is no forced colour).
 *
 * @param {string} iconUrl - the workspace icon URL (may include a path)
 * @returns {?string}
 */
export function defaultSpaceAccent(iconUrl) {
  if (typeof iconUrl !== "string") {
    return null;
  }
  const base = iconUrl.split("/").pop();
  const rgb = ICON_ACCENT[base];
  return rgb ? `rgb(${rgb.join(", ")})` : null;
}
