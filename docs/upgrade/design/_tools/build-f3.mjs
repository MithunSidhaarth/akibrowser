// Feature page: First run. Copy for step 1 is verbatim from strings-rc1.md section 1.
import { ic, SPACES, write, col, grid, duo, reco, cost, honesty, needs, decided, hand } from "./fx.mjs";

const idea = (sig, ref, states) => `<h2>Signature idea and craft notes</h2><div class="reco"><p><b>Signature:</b> ${sig}</p><p><b>Craft reference:</b> ${ref}</p><p><b>States:</b> ${states}</p></div>`;
const prog = (n, of = 4) => `<div class="steps" role="progressbar" aria-valuemin="1" aria-valuemax="${of}" aria-valuenow="${n}" aria-label="Step ${n} of ${of}">${Array.from({ length: of }, (_, i) => `<i class="${i < n ? "on" : ""}"></i>`).join("")}</div>`;
const card = (n, title, body, btns, extra = "") => `<div class="wc">${prog(n)}<h3>${title}</h3><p>${body}</p>${extra}<div class="wb">${btns}</div><div class="wskip">Step ${n} of 4 · <u>Skip setup</u></div></div>`;
const btn = (t, p = false) => `<span class="${p ? "bp" : "bs"}">${t}</span>`;

const s1 = (n = 1) => card(n, "Block ads and trackers?", "Aki comes with uBlock Origin. It stops ads and trackers before they load, in every window, including private windows. You can change this any time in Settings.", btn("Yes, block ads and trackers", true) + btn("No, let everything load"));
const old1 = `<div class="wc old"><h3>BLOCK ADS &amp; TRACKERS?</h3><p>Aki comes with uBlock Origin...</p><div class="wb"><span class="bp">YES</span><span class="bs">NO</span></div></div>`;
const imp = card(2, "Bring your tabs and bookmarks?", "Aki can read bookmarks and history from another browser on this computer. It reads them here and sends nothing anywhere.", btn("Choose a browser", true) + btn("Skip for now"));
const impEmpty = card(2, "Bring your tabs and bookmarks?", "No other browser was found on this computer. You can import later from Settings.", btn("Continue", true) + btn("Open Settings"));
const impErr = card(2, "Bring your tabs and bookmarks?", "Could not read the bookmarks from Chrome. Nothing was changed in Chrome or in Aki.", btn("Try again", true) + btn("Skip for now"));
const sp = card(3, "Set up your spaces", "Spaces keep your work apart. Start with these, and rename or remove them any time.", btn("Continue", true) + btn("Start empty"), `<div class="sps">${SPACES.map(([n, i, c]) => `<span style="--c:${c}">${ic(i, 16)}${n}</span>`).join("")}</div>`);
const look = card(4, "Choose how Aki looks", "Aki follows your system's light or dark setting. You can pick one yourself in Settings.", btn("Open Aki", true) + btn("Change later"), `<div class="seg" role="radiogroup" aria-label="Appearance"><span role="radio" aria-checked="true" class="on">Follow system</span><span role="radio" aria-checked="false">Light</span><span role="radio" aria-checked="false">Dark</span></div>`);

// launch storyboard: ring draws, stem, then the line sweeps (frame positions are the spec, not a clock)
const frames = [["0 ms", 0, 0], ["240 ms", .45, 0], ["480 ms", 1, .35], ["720 ms", 1, 1], ["1,100 ms", 1, 1]];
const sb = frames.map(([t, a, l]) => `<div class="fr"><div class="fc"><svg viewBox="0 0 64 64" width="64" height="64" aria-hidden="true"><circle cx="32" cy="32" r="20" fill="none" stroke="currentColor" stroke-width="4" stroke-linecap="round" stroke-dasharray="125.7" stroke-dashoffset="${(125.7 * (1 - a)).toFixed(1)}" transform="rotate(-90 32 32)"/><path d="M52 12v40" stroke="currentColor" stroke-width="4" stroke-linecap="round" opacity="${a >= 1 ? 1 : 0}"/></svg><div class="ln"><i style="transform:scaleX(${l})"></i></div></div><span>${t}</span></div>`).join("");

const FR_CSS = `.wc{padding:var(--s-5);border-radius:var(--r-lg);background:var(--surface);box-shadow:var(--shadow-1);display:grid;gap:var(--s-3)} .wc h3{font:var(--w-medium) var(--t-lg)/var(--lh-ui) var(--font-ui);margin:0;color:var(--text)} .wc p{font-size:var(--t-sm);color:var(--text-muted);margin:0;min-height:0} .wb{display:grid;gap:var(--s-2);margin-top:var(--s-3)} .bp,.bs{display:grid;place-items:center;height:36px;border-radius:var(--r-md);font-size:var(--t-sm)} .bp{background:var(--accent-fill);color:var(--on-accent-fill);font-weight:var(--w-medium)} .bs{border:1px solid var(--border-strong);color:var(--text)} .wskip{font-size:var(--t-xs);color:var(--text-faint);text-align:center}
.steps{display:grid;grid-auto-flow:column;gap:4px} .steps i{height:2px;border-radius:2px;background:var(--border-strong)} .steps i.on{background:linear-gradient(90deg,var(--dawn-coral),var(--dawn-pink),var(--dawn-violet))}
.old h3{font-weight:700;letter-spacing:.04em} .old .bp,.old .bs{font-weight:700;letter-spacing:.06em}
.sps{display:flex;gap:var(--s-2);flex-wrap:wrap} .sps span{display:inline-flex;align-items:center;gap:var(--s-2);height:32px;padding:0 var(--s-3);border-radius:var(--r-pill);border:1px solid var(--border);font-size:var(--t-sm)} .sps span::before{content:"";width:6px;height:6px;border-radius:50%;background:var(--c);order:2} .sps .ic{color:var(--text-muted)}
.seg{display:grid;grid-template-columns:repeat(3,1fr);padding:3px;border-radius:var(--r-md);background:var(--surface-2);font-size:var(--t-xs)} .seg span{display:grid;place-items:center;height:30px;border-radius:calc(var(--r-md) - 2px);color:var(--text-muted)} .seg .on{background:var(--bg);color:var(--text);box-shadow:var(--shadow-1)}
.st3{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:var(--s-4);margin-top:var(--s-3)} .st3 .vt{margin-bottom:var(--s-2)} .row5{display:grid;grid-template-columns:repeat(5,minmax(0,1fr));gap:var(--s-3);margin-top:var(--s-3)}
.fr{display:grid;gap:var(--s-2);justify-items:center;font-size:var(--t-xs);color:var(--text-muted)} .fc{width:100%;aspect-ratio:4/3;display:grid;place-items:center;align-content:center;gap:var(--s-3);border-radius:var(--r-lg);background:#17131F;color:#fff} .ln{width:56%;height:2px;border-radius:2px;background:rgba(255,255,255,.12);overflow:hidden} .ln i{display:block;height:100%;transform-origin:left;background:linear-gradient(90deg,var(--dawn-coral),var(--dawn-pink),var(--dawn-violet))}
.hero{display:grid;gap:var(--s-5);padding:var(--s-6) var(--s-5);border-radius:var(--r-lg);background:var(--surface);align-content:center;justify-items:center;text-align:center;min-height:300px} .hero h3{font:var(--w-medium) var(--t-xl)/var(--lh-ui) var(--font-ui);margin:0} .hero p{max-width:28ch;margin:0}`;

const dist = (t) => `<div class="hero" style="background:radial-gradient(ellipse 80% 70% at 50% 0,color-mix(in srgb,var(--dawn-coral) 14%,transparent),transparent 70%),var(--surface)">${s1(1)}</div>`;
const safe = () => s1(1);
const bold = () => `<div class="wc"><h3>Set up Aki</h3><p>Four choices, one screen.</p><div class="sps"><span style="--c:var(--dawn-coral)">Ads and trackers: block</span><span style="--c:var(--dawn-violet)">Import: skip</span><span style="--c:var(--dawn-cyan)">Spaces: Job, Work, Home</span></div><div class="wb">${btn("Open Aki", true)}</div></div>`;

write("firstrun.html", decided("First run", `<h1>First run</h1>
  <p class="lede">The first two minutes decide whether Aki feels like a product or a fork. Everything here is a choice the user has not made yet, so each screen asks one thing, says what it does, and never shouts.</p>
  <p>Step 1 uses the words from <code>strings-rc1.md</code>. The old screen's capitals (&ldquo;YES&rdquo;, &ldquo;NO&rdquo;) are gone.</p>
  ${grid([
    col("Today", "Zen's welcome", "A long run of screens, ad-block choice in shouted capitals, and no sense of progress. Works, but it reads as a fork.", duo(() => old1)),
    col("Safe", "One question per card", "Four short cards in a fixed order: ads, import, spaces, look. A four-segment progress bar and a Continue that is always the same place.", duo(safe)),
    col("Distinctive", "First dawn", "Safe, and the card is lit by the Dawn horizon from the top edge. Each step fills one segment of the line with Dawn, so finishing feels like morning arriving. Recommended.", duo(dist), true),
    col("Bold", "One screen", "Every choice on one summary screen. Fastest, but it asks for decisions before explaining them, and ad blocking deserves a sentence of its own.", duo(bold)),
  ])}
  ${idea("first dawn. The setup is the same Dawn line as the launch animation and the loading bar: it fills one stop per step, and the first screen is lit from its top edge like the new tab page. The browser's one brand gesture is introduced before the user has to learn anything else.",
    "Apple's setup assistant for one question per screen; Things for a calm first run with no tour. Changed: no tour at all, and no account step, because Aki has no account.",
    "full (each of the four steps), empty (no other browser found) and error (import failed), below.")}
  <h2>The launch mark, 1.1 seconds</h2>
  <p>The first window opens on ink with the mark drawing itself. The ring draws, the stem appears, and the Dawn line sweeps under it, then the window fades in. It runs once, can be skipped with any key or click, and is off under reduced motion (the window simply appears).</p>
  <div class="row5">${sb}</div>
  <h2>The four steps</h2>
  <div class="st3">
   <div><div class="vt"><b>1. Ads and trackers</b></div>${duo(dist)}</div>
   <div><div class="vt"><b>2. Import</b></div>${duo(() => imp)}</div>
   <div><div class="vt"><b>3. Spaces</b></div>${duo(() => sp)}</div>
  </div>
  <div class="st3"><div><div class="vt"><b>4. Look</b></div>${duo(() => look)}</div></div>
  <h2>The three states</h2>
  <div class="st3">
   <div><div class="vt"><b>Full</b></div>${duo(() => imp)}</div>
   <div><div class="vt"><b>Empty: no other browser found</b> <span class="note">Open Settings: not in v1.2, follow-up</span></div>${duo(() => impEmpty)}</div>
   <div><div class="vt"><b>Error: import failed</b> <span class="note">Not in v1.2, follow-up</span></div>${duo(() => impErr)}</div>
  </div>
  ${reco(`<p><b>Distinctive: first dawn, four steps.</b> It is Safe with a lit card and a progress line made of the brand. It adds no screen and no animation beyond the line fill.</p>
   <p><b>Keep it to four.</b> Anything else (default browser, sign-in, tips) moves to Settings or to the first Start page; a first run that asks more than four questions loses people.</p>`, "approve Distinctive with four steps.")}
  ${honesty(["Step 1 says what is true: uBlock Origin stops ads and trackers before they load. It does not say &ldquo;ad-free&rdquo;.", "Choosing No shows &ldquo;Tracking protection stays on.&rdquo; and nothing guilt-inducing.", "Import reads local browser data and sends nothing. The words say so, and it must stay true.", "Spaces: Job, Work and Home are examples, and every one can be renamed or removed."])}
  ${cost([["Paint", "A card, four 2 px segments, one gradient glow. The launch mark is an SVG and one line."], ["Motion", "Launch 1.1 s once, segment fill 220 ms. Opacity and transform only. Skippable. None under reduced motion."], ["Idle", "None after setup. The welcome page is not loaded again."]])}
  ${hand([
    ["Flow", "Four steps in the order ads, import, spaces, look. Back is available from step 2. The last button reads &ldquo;Open Aki&rdquo;. Skipping a step never blocks the next."],
    ["Card", "Width 400 px, padding <code>--aki-s-5</code>, radius <code>--aki-r-lg</code>, title 18 px medium, body 14 px <code>--aki-text-muted</code>. One primary button (<code>--aki-accent-fill</code>), one secondary. The primary is preselected where the choice has a default (Yes for ad blocking)."],
    ["Skip setup", "A text link on every step. It keeps the choices already made and applies the defaults to the rest: ads and trackers blocked, no import, Job, Work and Home, follow system. A person who wants to get on with it is never more than one click from a page."],
    ["Progress", "Four 2 px segments, gap 4 px. Filled segment: the Dawn gradient. Role <code>progressbar</code> with &ldquo;Step n of 4&rdquo;."],
    ["Glow", "Radial gradient from the top edge, coral 14% to transparent at 70%. Dark: the same. A static layer, no animation."],
    ["Launch mark", "Storyboard above. The mark is the master SVG in <code>icon/package/</code>. Duration capped at 1.2 s, skippable, <code>AkiMotion.reduced()</code> shows the window directly."],
    ["Strings", "Step 1: <code>strings-rc1.md</code> section 1. Steps 2 to 4 are new and are listed in the strings file when approved. Plain sentences, no exclamation marks."],
    ["Accessibility", "Each step has a heading that takes focus on arrival. Buttons are real buttons. The appearance choice is a <code>radiogroup</code>. Everything works with Tab, Enter and Space."],
    ["Prefs", "<code>aki.firstrun.done</code> (bool). <code>zen.welcome-screen.seen</code> stays as it is."],
  ])}
  ${needs(["The four steps in Zen's welcome flow without leaving Zen's own pages behind.", "Import reading Chrome and Edge bookmarks on Windows, and the empty and failed states.", "The launch mark on first window show, and skip on key or click."])}`, FR_CSS));
console.log("f3 page written");
