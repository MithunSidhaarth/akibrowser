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

## Share image, icons, accessibility and 404 (latest pass)
- **Icons and share image** (`icons/`): `favicon.svg` (the Tara star in coral on near-black), `icon-16.png`, `icon-32.png`, `apple-touch-icon.png` (180), `icon-512.png`, `og-image.png` (1200x630). Wired in `index.html` with `<link rel="icon">`, `apple-touch-icon`, Open Graph and Twitter card tags. Note: `og:image` is a relative path. Once the site has a real address, change it to the full `https://…` URL, because most share previews ignore relative links. Regenerate with `_tools/tara-icons-gen.mjs`.
- **Alt text:** every `<img>`, canvas and iframe is either labelled or `aria-hidden` (checked by script, none missing). The Releases header and real-capture images say what is visible.
- **Reduced motion:** with `prefers-reduced-motion: reduce` the 3D keys are not loaded (the still image is used), anime.js is not loaded, the ticker animation is off, and scenes use the calm path. Checked in a browser run: `#gl` hidden, no running animations, no `anime`/three globals.
- **No JavaScript:** the headline, lead and fine print are visible with JS off (loader hidden by `noscript`). The demos need JS and say so.
- **Keyboard:** a tab-through of the page reaches 19 stops in a logical order (skip link, brand, nav, keys, sliders, toggles, dial, "How it works", "Check your download", links), and every stop shows a visible focus ring. The widget demo's Look panel joins the order once it has loaded.
- **404:** `404.html` in the same style, with a link home. Set it as the host's not-found page.
- **Honesty:** the hand-off, DuckDuckGo and startup sentences are still held in a comment in `index.html` until the Reviewer confirms them on the RC2 exe.

### Screenshot strip (RC2)
`data-real-strip="on"` on `<html>`. `real/lib-{dawn,day,dusk,night}.webp` are the RC2 shots (1600x1000, about 40 KB each, converted from `../shots/real-rc2/`). The "dusk" button is labelled Evening because that shot is 18:30 (Golden hour). Set `off` to hide the strip.
