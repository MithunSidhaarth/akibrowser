/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at http://mozilla.org/MPL/2.0/. */

/**
 * Aki cursor: the cursor images and the two stylesheets built from them.
 * Pure (no browser APIs) so tools/aki/tests can check it.
 *
 *  - arrow:   a dawn-gradient arrow with a white rim (hotspot at the tip)
 *  - pointer: a dawn ring with a dot (links and buttons; hotspot at center)
 *  - text:    an ink I-beam with a white halo (text you can type or select)
 *
 * chromeCss() styles the browser's own UI. pageCss() is a *user* sheet for
 * web pages: a site's own cursor rules always win over it, so games, maps and
 * editors keep their cursors.
 */

const DAWN = '<linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#ff9e7a"/><stop offset=".5" stop-color="#ff7eb0"/><stop offset="1" stop-color="#8d7bff"/></linearGradient>';

export const SVG = {
  arrow:
    '<svg xmlns="http://www.w3.org/2000/svg" width="22" height="22" viewBox="0 0 32 32"><defs>' + DAWN + "</defs>" +
    '<path d="M6 4.5v20.2l5.3-4.9 3.4 7.6 3.5-1.5-3.4-7.5h7.2z" fill="#000" opacity=".22" transform="translate(1 1.4)"/>' +
    '<path d="M6 4.5v20.2l5.3-4.9 3.4 7.6 3.5-1.5-3.4-7.5h7.2z" fill="none" stroke="#16202c" stroke-opacity=".45" stroke-width="3.4" stroke-linejoin="round"/>' +
    '<path d="M6 4.5v20.2l5.3-4.9 3.4 7.6 3.5-1.5-3.4-7.5h7.2z" fill="url(#g)" stroke="#fff" stroke-width="1.6" stroke-linejoin="round"/></svg>',
  pointer:
    '<svg xmlns="http://www.w3.org/2000/svg" width="22" height="22" viewBox="0 0 32 32"><defs>' + DAWN + "</defs>" +
    '<circle cx="16" cy="16.8" r="9" fill="none" stroke="#000" stroke-opacity=".2" stroke-width="5"/>' +
    '<circle cx="16" cy="16" r="9" fill="none" stroke="#16202c" stroke-opacity=".35" stroke-width="6.6"/>' +
    '<circle cx="16" cy="16" r="9" fill="rgba(255,255,255,.25)" stroke="#fff" stroke-width="5"/>' +
    '<circle cx="16" cy="16" r="9" fill="none" stroke="url(#g)" stroke-width="3"/>' +
    '<circle cx="16" cy="16" r="2.6" fill="url(#g)" stroke="#fff" stroke-width="1"/></svg>',
  text:
    '<svg xmlns="http://www.w3.org/2000/svg" width="22" height="22" viewBox="0 0 32 32">' +
    '<path d="M12 6.5c2 0 3.2.6 4 1.6.8-1 2-1.6 4-1.6M12 25.5c2 0 3.2-.6 4-1.6.8 1 2 1.6 4 1.6M16 8v16M13.5 16h5" fill="none" stroke="#fff" stroke-width="4" stroke-linecap="round"/>' +
    '<path d="M12 6.5c2 0 3.2.6 4 1.6.8-1 2-1.6 4-1.6M12 25.5c2 0 3.2-.6 4-1.6.8 1 2 1.6 4 1.6M16 8v16M13.5 16h5" fill="none" stroke="#16202c" stroke-width="1.6" stroke-linecap="round"/></svg>',
};

// Drawn on a 32-unit grid and shown at 22px (30% smaller than the 32px
// original). Hotspots are in shown pixels: the 32-grid points times 22/32.
export const SIZE = 22;
export const HOTSPOT = { arrow: [4, 3], pointer: [11, 11], text: [11, 11] };

export function dataUri(svg) {
  return "data:image/svg+xml," + encodeURIComponent(svg);
}

// A CSS cursor value with the system cursor as the fallback.
export function cursor(kind, fallback) {
  const [x, y] = HOTSPOT[kind];
  return 'url("' + dataUri(SVG[kind]) + '") ' + x + " " + y + ", " + fallback;
}

// Elements that act like links or buttons.
const POINTY = "a[href], a[href] *, button, button *, summary, select, label[for], [role=button], [role=link], [role=tab], [role=menuitem], [role=option], [role=switch], [role=checkbox], [role=radio], input:is([type=button],[type=submit],[type=reset],[type=checkbox],[type=radio],[type=image],[type=file],[type=color],[type=range])";
// Text you can type in.
const TYPING = 'textarea, [contenteditable=""], [contenteditable=true], input:not([type=button],[type=submit],[type=reset],[type=checkbox],[type=radio],[type=image],[type=file],[type=color],[type=range],[type=hidden])';
// Text you can select on a page (cursor is inherited, so put the I-beam back
// on common text blocks; links inside them still get the pointer above).
const READING = "p, li, dd, dt, td, th, pre, code, blockquote, figcaption, h1, h2, h3, h4, h5, h6, article span, label:not([for])";

/** User sheet for web pages (the site's own cursor rules win). */
export function pageCss() {
  return [
    ":root { cursor: " + cursor("arrow", "default") + "; }",
    READING + " { cursor: " + cursor("text", "text") + "; }",
    TYPING + " { cursor: " + cursor("text", "text") + "; }",
    POINTY + " { cursor: " + cursor("pointer", "pointer") + "; }",
    // Disabled things and plain images keep the arrow.
    ":disabled, :disabled * { cursor: " + cursor("arrow", "default") + "; }",
  ].join("\n");
}

/** Author sheet for the browser window, gated on :root[aki-cursor]. */
export function chromeCss() {
  const R = ":root[aki-cursor]";
  return [
    // The whole UI gets the arrow (XUL widgets set cursor: default
    // themselves, so they're listed rather than inherited).
    R + ", " + R + " :is(toolbar, toolbarbutton, toolbaritem, .tabbrowser-tab, tab, menu, menuitem, menulist, button, checkbox, radio, label, description, image, hbox, vbox, box, stack, panel, panelview, richlistitem, .zen-workspace-button, .subviewbutton) { cursor: " + cursor("arrow", "default") + "; }",
    // Links in the UI (panels, settings) get the pointer.
    R + " :is(a[href], .text-link, [is=text-link], a[href] *) { cursor: " + cursor("pointer", "pointer") + "; }",
    // Text fields (address bar, find bar, search, settings inputs).
    R + " :is(input, textarea, #urlbar-input, .urlbar-input) { cursor: " + cursor("text", "text") + "; }",
    // Splitters, resizers and the window's drag areas keep their system cursors.
  ].join("\n");
}

/**
 * For Aki's own start pages: same cursors, but they win over the page's own
 * `cursor: pointer` rules (those pages are ours, so they should match).
 */
export function startPageCss() {
  const pointy = POINTY + ", .lv-tile, .lv-tile *, [draggable=true], [tabindex]:not(input, textarea), [onclick]";
  return [
    ":root, :root * { cursor: " + cursor("arrow", "default") + " !important; }",
    pointy + " { cursor: " + cursor("pointer", "pointer") + " !important; }",
    TYPING + " { cursor: " + cursor("text", "text") + " !important; }",
    ":disabled, :disabled * { cursor: " + cursor("arrow", "default") + " !important; }",
  ].join("\n");
}
