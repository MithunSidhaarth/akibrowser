# First-run welcome copy for 0.1.1 (LATER VERSION: not in RC2; no claims; draft)

Written for: Dev 2 (strings) and the Designer (checks against `v5-audience/first-run.html`). Plain words, short. Source of truth for layout: the Designer's mock. Marker: everything here is **later version, not RC2**, and nothing in it is built or seen in the app. Do not put any of it on the public site or Releases page until it has run in a build and the Reviewer has passed it.

## Card 1: first time (needs nothing new except a "seen" flag in `config.json`)
- Title: **Open any app from the keyboard**
- Body: Press Alt + Space, type a few letters, then press Enter.
- Button: **Got it**
- Behaviour to build and verify: shown once, on the first start after install; "Got it" closes it and saves a "seen" flag; Esc also closes it; it never reappears unless the user chooses "Replay welcome" (that pill already exists in the TARA panel). If the config file is missing or unreadable, show it again rather than skip.

Change from the mock: the mock says "Press this anywhere"; "anywhere" is a promise Tara cannot keep (another app may hold the keys, and games can block it). Use the plain sentence above, with the keys written out.

## Card 1b: the keys are taken (works without a hotkey setting; closes the gap that today Tara shows nothing)
**Decision (CEO via the Manager, 2026-12-31):** shown on **every launch where `RegisterHotKey` fails, once per launch**, not only at first run. "Got it" closes it; **nothing is persisted** (no flag, no counter). At first run it **replaces** the welcome card (card 1). Reason: otherwise Tara looks dead to someone whose key was taken later. Mock and spec: `tara/v5-audience/first-run-taken.html`.
- Title: **Alt + Space is already in use**
- Body: Another app is using Alt + Space, so Tara can't open from the keyboard. You can still open Tara by clicking it on your desktop.
- Button: **Got it**
Card text unchanged. Needs the registration result passed from `platform/windows.rs` to the UI (today it only prints to a hidden console). Verify on a machine where PowerToys Run holds Alt + Space. Because nothing is stored, a first-run user who sees card 1b will see card 1 on a later launch once the key is free (card 1's "seen" flag is only set by "Got it" on card 1 itself).

## Cards 2-4: only after the hotkey setting exists (mock states 2-4; keep the mock's words, with one fix)
- State 2, title **Press the keys you want**: "Hold a key like Alt, Ctrl or Shift, then press another key." Button **Press now…**, link **Cancel**. Hint: "Listening. Escape cancels. Keys with no Alt, Ctrl or Shift are not accepted."
- State 3, title **Try other keys**: "Alt + Space is already used by another app, so Tara can't use it." Buttons **Use these**, **Pick other keys**. Also used when Windows keeps the keys (for example Win + L): say "Windows keeps those keys. Try other keys."
- State 4, title **All set**: "Press these keys to open Tara." (drop "anywhere"). Add: "You can change them in the TARA panel." The app has no "Settings" screen today (the controls are in the TARA button's panel); use "Settings" only if a Settings screen is built.

## Rules for every string
- No "never", "free", "safe", "fast", "light", "small"; no "anywhere"; no promise that the keys always work.
- Write the keys as words, "Alt + Space", not symbols only.
- Reduced motion: no animation on the card when Windows "Show animations" is off (Tara already reads that setting).
- Keyboard: the card gets focus; Enter and Esc both close it; screen-reader name = the title.
- Same card must not be shown on every start, and must not block the desktop for more than one keypress.

## To update when Dev 2's README/About fixes land
- FAQ and support reply 4: once card 1b exists, replace "Tara shows no message when the key is taken" with "Tara tells you each time it starts and can't use the keys" and the exact card text; if the card ships only in 0.1.1, say so in the version notes, not before.
- The two Low items (group names in README, About "a DuckDuckGo search" wording): no change to my FAQ/replies is needed today (my texts already say "a DuckDuckGo search"); re-check after the fixes branch lands.
