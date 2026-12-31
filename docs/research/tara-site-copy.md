# Tara Almanac site: copy deck

Written for: the Master designer (to set in type) and the Manager. Visitors are people who live on a Windows desktop. Date: 2026-12-31. Branch `research/tara-release`.

Voice: a person with a point of view, plain words, short sentences, no hype. The point of view: **the desktop is the best launcher you already own, and it is covered by windows.** Nothing here claims more than the repo, README and team brief support. Every claim that still needs checking is in the ledger at the end.

Rules applied: pre-release stated **once** (the nav chip); no Download button; no Windows 10 claim and no Windows version number at all; no CPU, RAM or speed figures; widget data labelled sample; no buzzwords (banned list at the end).

---

## 1. Hero

**Headline:** Your desktop is a wall. Put the apps on it.
**Promise (one line):** Tara is an app drawer that lives under your windows. Press Alt + Space, type a few letters, go.

Under the fold of the hero, small, as a dateline: *Windows. Built in Rust. One program, no browser engine.*

### Three alternatives (pick one; do not mix)

| # | Headline | Promise |
|---|---|---|
| A | Stop hunting for your apps. | They are already on your desktop, behind your windows. Alt + Space brings them forward. |
| B | The desktop was supposed to be the launcher. | Tara puts your apps back where you left the wallpaper: under everything, ready when you are. |
| C | Your apps, on display. [dropped "Every" and "always": unverified] | Tara sits behind your windows like a wallpaper made of your apps. One key brings it forward. |

(C is Tara's own tagline from the repo README; the most literal, the least opinionated.)

## 2. Navigation

`Tara` (wordmark) · `Features` · `Layouts` · `Widgets` · `About` · chip: `Pre-release`

The chip is the **only** place the site says pre-release. Do not repeat it in the hero, scenes or footer. The About page carries the detail (what is untested) instead of a second label.

## 3. The six scenes

Each: headline, then two lines.

**Scene 1. Under your windows**
Your apps live on the desktop layer, behind every window you open.
Close or move a window and they are there. Nothing to launch first.

**Scene 2. Alt + Space**
One key brings Tara forward. Type, press Enter, and it is gone again.
Alt + Space is the default. You can change the key in Tara's settings.

**Scene 3. Four layouts**
Library, Shelves, Monolith, Ribbon. Same apps, four ways to lay them out.
Switch from the TARA button and keep the one that fits how you sit.

**Scene 4. Eight widgets**
A clock, a calendar, now playing, a focus timer, a countdown and a few more.
They sit beside your apps and use the same glass. Sample data is shown here.

**Scene 5. Type anything**
Type part of a name, its initials, or what you want to do.
Type a web address and Tara opens it in Aki or any browser you choose.

**Scene 6. What Tara keeps**
It reads your Start menu, how often you open each app, and your wallpaper once.
It writes one settings file on your PC. [Confirm network and log wording before publishing: see ledger.]

## 4. Widget captions

Every caption ends with the same small tag: **Sample data**. The product reads real data; the site does not.

| Widget | Caption |
|---|---|
| Now playing | What is playing, with play, pause and skip. Sample data. |
| Day arc | The sun's path across your day, from Tara's own sky. Sample data. |
| Focus | A timer you start and forget. Sample data. |
| Countdown | Days until the thing you are dreading. Sample data. |
| Month | The month at a glance, today circled. Sample data. |
| Most used | The apps you actually open, ranked. Sample data. |
| Clock | The time, set large. Sample data. |
| System glance | A quiet look at how your PC is doing. Sample data. |

(No numbers appear in any caption. If the System glance mock shows percentages, the tag must stay on it.)

## 5. Lines you will reuse

**Keyboard line (Scene 2 footer, About):**
Alt + Space brings Tara forward. That is the default. Change it in settings.

**Browser line (Scene 5):**
Type a URL and Tara opens it in Aki or any browser you choose.

**Where it lives (About):**
Tara is made by [name/handle: confirm], a student at BMS College of Engineering, Bengaluru. [Confirm the CEO wants this in public copy.]

**Get it (section replacing a download button):**
There is no installer yet. You can build Tara from source today: the steps are on GitHub. [Link to the repo once public.]

## 6. Footer

Left: `Tara` wordmark and © line. [Year and name: confirm.]
Middle: `Features · Layouts · Widgets · About · Source`
Right: `Built with Slint` [required badge or attribution only if the Slint Royalty-free licence is chosen: see `tara-release-plan.md` §0 and §7; remove if Tara ships under GPLv3.]

Small print, one paragraph, one size:
Tara is [MIT-licensed / GPLv3: decision pending]. Type set in Geist, Geist Mono and Anton under the SIL Open Font Licence 1.1. Third-party licences are listed in `THIRD-PARTY-NOTICES.html` once generated. [If GSAP is used on the page: "Page animation uses GSAP under its no-charge licence."] Page animation also uses anime.js and three.js (MIT). Not affiliated with Microsoft; Windows is a trademark of Microsoft.

**Aki credit (use only on a page or line that mentions Aki, e.g. in Scene 5's expanded text):**
Aki is a browser based on Zen Browser, which is based on Firefox.
(Do not put this line anywhere Aki is not named.)

## 7. Tone examples (so the Designer and Dev know the register)

- Say: "Alt + Space brings it forward." Not: "Instantly access your apps with a single powerful shortcut."
- Say: "Sample data." Not: "Real-time insights."
- Say: "There is no installer yet." Not: "Coming soon!"

---

## Claims ledger (what must be true before each line ships)

| Line | Needs | Status |
|---|---|---|
| "lives on the desktop layer, behind every window" | works as described | README L5-7; written, **not run by me** |
| "Alt + Space is the default; you can change it" | user-configurable hotkey built and shipped | **Team brief says planned (Dev 1); unverified until built** |
| "Four layouts" | as in README | written, not run |
| "Eight widgets" | built and approved mocks (brief) | **mocks approved; in-app status unverified** |
| "Switch from the TARA button" | brief says the Look button is renamed "TARA" | **source-confirmed at 544845a (ui/app.slint:1233 label "TARA"); not seen running** |
| "initials, or what you want to do" | search ranks both | README L43-44, `search.rs` tests; **intent is a local rules table, not AI** |
| "opens it in Aki or any browser you choose" | browser handoff built | **brief: in progress** |
| "reads your Start menu, how often you open each app, and your wallpaper once" | as in README | README L30-32, L92-93; fine |
| "writes one settings file" | plus `tara.log` if added | adjust when the log ships |
| "Tara makes no network calls" (not used above) | a source audit of dependencies | **not done: do not publish** |
| "Built in Rust. One program, no browser engine" | as in README | README L9-10; the word "small" was dropped because size is unmeasured |
| Windows versions | none claimed | correct |
| Any CPU/RAM/speed number | none | correct |
| "There is no installer yet" | release does not exist | true as of `gh release list` = empty |

Banned words (keep them out of every revision): seamless, powerful, blazing, lightning, effortless, intuitive, smart, AI-powered, revolutionary, next-generation, supercharge, unlock, elevate, "all-in-one", "zero".
