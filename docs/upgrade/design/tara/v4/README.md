# Tara site v4 (Almanac, developed from v2)

Static HTML/CSS/JS. No build step. Open `index.html` (file:// works; `?noloader` skips the loader, `?nosweep` skips the hero sky sweep).

## Files
- `index.html`, `site.css`, `scenes.css`, `site.js`, `scenes.js` : the page (v2 structure, v4 hero/nav/widgets scene).
- `desk.js` : `AlmanacDesk.mount(el, {layout, hour, mode})` mounts the Round-1 drawer and the live widgets. API in the file header.
- `fonts/` (Bricolage, Instrument Serif, Geist Mono, all OFL, reused from v2), `vendor/` (GSAP + ScrollTrigger + Lenis, self-hosted).
- **Outside this folder (must ship together):** `../tara.css`, `../tara.js` (Round-1 drawer engine), `../v3/w-*.html`, `../v3/kit.css`, `../v3/fonts/`, `../assets/tara-256.png`. Dev 3: flatten these into one folder when packaging and fix the `BASE = '../v3/'` constant in `desk.js` and the `../` links in `index.html`.

## What changed from v2
- Nav: opaque ink-on-bone bar, 60 px, above the loader so it shows from the first frame. Links Features / Layouts / Widgets / About, status pill "Pre-release . no download yet", under 860 px a Menu button opens a full-screen overlay (Esc closes, focus is trapped and returned, page scroll locked). Contrast: ink on bone 15.4:1; red numerals use `--signal-ink` #a81f00 (5.9:1 on bone, 5.0:1 on bone-2).
- Hero: two-line headline, one promise line, the real drawer with live widgets, hour slider. On load the sky runs one day in 4.2 s, then the slider is yours. Slider is a native `<input type=range>` (keyboard, screen reader, `aria-valuetext`).
- New scene 04 Widgets: Library / Shelves and Dark / Light toggles, hour slider; the desk mounts when the scene is within 900 px of the viewport.
- Removed: the hero ticket and v2 `widgets.html`.

## Interactions spec
- Sky: colours interpolate through night, dawn (06:30), day (11:00 to 16:00), dusk (18:30), night (21:00). Phase names: dawn 05:00 to 09:29, day 09:30 to 16:59, dusk 17:00 to 19:59, night otherwise. Widgets re-source (iframe reload, 260 ms debounce) only when the phase changes; during the sweep only colours move.
- Reduced motion / low-power: no loader, no sweep, no Lenis, no canvas; everything stays visible and usable.
- Mobile: the stage keeps a 760 px minimum and scrolls sideways inside its frame; dock stays on top.
- Breakpoints: 860 px (nav to menu button, stacked hero), otherwise fluid (`clamp`).

## Honesty (do not change)
No Download button, no Windows 10 claim, no CPU/RAM figures. Every drawer/widget view is labelled "Illustration, not a capture of the app", stand-in apps, sample data. GSAP is "no charge" licensed, not MIT; Lenis is MIT.

## Known gaps
- Hero loader/sweep not yet shot at 125/150 % display scale.
- Widget iframes are same-origin first-party pages; add `sandbox` if that ever changes.
- Widget pages cost 12 iframes across two desks; fine on a laptop, watch low-end mobiles.
