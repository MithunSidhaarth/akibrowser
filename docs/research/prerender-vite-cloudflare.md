# Prerendering the Aki site (Vite + React, 6 pages, Cloudflare Pages)

Tags: **[S]** read in the site source (`dev3/site-v2`, via `git show`); **[D]** cited source; **[I]** inference; **[?]** not verified.

## Facts about our site
- It is a **multi-page app**, not a client-side router: six HTML entries (`index`, `features`, `start-pages`, `download`, `privacy`, `about`), each with its own `*-main.tsx` that calls `createRoot` on an empty `<div id="root">` [S: `vite.config.ts`, `index.html`, `src/main.tsx`]. That is why a plain fetch sees nothing.
- No module-level use of `window`/`document`/`localStorage` in `src/` [S: grep]; browser APIs appear inside functions and hooks (`lib/cursor.ts`, `dawn.ts`, `camera.ts`, `reveal.ts`, components such as `ScrollRail`, `SiteFooter`, `Story`). Whether each is only inside effects (safe for server rendering) I did not read line by line [?].

## Options
| Option | Fit | Notes |
|---|---|---|
| **`vite-react-ssg`** | Poor | Built around `react-router-dom` route objects and a `ViteReactSSG` entry [D: [repo](https://github.com/Daydreamer-riri/vite-react-ssg)]. We have no router; adopting it means restructuring into one routed app. A `single-page` variant exists for one route only [D]. |
| **Vite's own SSR build + a small script** | **Good** | Vite documents SSR builds and prerender scripts [D: [Vite SSR guide](https://vite.dev/guide/ssr)]. Add `src/entry-server.tsx` exporting a `render(page)` that calls `renderToString`, build it with `vite build --ssr`, then a Node script writes each page's HTML into `dist/<page>.html` replacing `<div id="root"></div>`. Switch each `*-main.tsx` to `hydrateRoot` when the root already has content. About a day of work [I]. |
| **Headless-browser snapshot** (react-snap style) | Workable, fragile | Needs Chrome in the build; Cloudflare's build image may not have it [?]. Run it in GitHub Actions and publish `dist` instead. Captures effects' DOM changes and can mismatch hydration. |
| **React Router prerender** | Not applicable | Needs the router framework [D: [React Router docs](https://reactrouter.com/en/dev/misc/pre-rendering)]. |

## Cloudflare Pages
Pages serves whatever is in the output folder, so prerendered static files need no special setup; build command stays `npm run build` with output `dist` [I; I did not find a Cloudflare-specific source in my search]. Extensionless URLs (`/download` for `download.html`) are handled by Pages' default behaviour [I, unverified]; `vercel.json` in the repo is ignored on Pages, so cache headers need Pages' `_headers` file (already in `public/_headers` [S]).

## Risks
- **Hydration mismatches** if render output depends on time, randomness, `matchMedia` or a saved theme. Keep those in effects, and set the theme with a tiny inline script before paint.
- Heavy visual hooks (cursor, camera) must not run on the server; they already live in hooks [I].
- Do not add the WebGL chunk to the first render; keep it a lazy chunk after paint (as the Home comment says [S]).

## Recommendation
Practical for all 6 routes using Vite SSR build plus a ~40-line script and `hydrateRoot`; skip `vite-react-ssg`. Prototype on `index.html` first and check: `curl` shows the H1, Lighthouse LCP is no worse, no console hydration warnings.
