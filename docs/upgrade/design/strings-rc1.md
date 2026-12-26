# RC1 strings

Designer, 2026-12-20. One table of the words RC1 shows, for Dev 1 (desktop) and Dev 2 (Android). These are the wording to ship; ask before changing a word.

**House rules.** en-GB spelling. Sentence case. Full forms, no contractions ("does not", "cannot"): they read plainly for second-language readers and translate cleanly. No exclamation marks. No "seamless", "powerful", "oops". A button says what happens when pressed. Every count names its source. Use plural resources (`getQuantityString`, Fluent plurals); never build "request(s)". `{host}` is the site's host name, shown as plain text. Group digits by the user's locale (en-IN gives 12,04,000) and use tabular figures.

**Honesty rules these strings carry.** Never "ad-free", never "zero ads", never "nothing can track you". Say what is blocked and by what. Tracking protection stays on when uBlock Origin is off; say so.

## 1. Desktop: welcome, ad-block step

Keys are the existing ones in `zen-welcome.ftl`; wording changes, structure stays.

| Key | String |
|---|---|
| `zen-welcome-block-ads-title` | Block ads and trackers? |
| `zen-welcome-block-ads-description` | Aki comes with uBlock Origin. It stops ads and trackers before they load, in every window, including private windows. You can change this any time in Settings. |
| `zen-welcome-block-ads-yes` | Yes, block ads and trackers |
| `zen-welcome-block-ads-no` | No, let everything load |
| `zen-welcome-block-ads-no-note` (new, shown only after choosing No) | Tracking protection stays on. |

Yes is preselected. The old shouted "YES" and "NO" in bold capitals are gone.

## 2. Desktop: ad-block panel and Settings

Five panel states, from `desktop/panels.html`. The link reads "Blocker settings" while uBlock Origin runs (it opens its dashboard) and "Settings" when it is off or not running (it opens Aki's Settings page).

| State | Header | Body | Rows | Button |
|---|---|---|---|---|
| On | Ad blocking is on | {n} requests blocked on this page by uBlock Origin (plural: "1 request blocked...") | Trackers stopped, last 7 days: {n}. Filter lists: Updated today, {time}. Private windows: Included | Pause on this site |
| Paused on one site | Paused on {host} | Ads and trackers can load on this site until you resume. | Other sites: Still protected | Resume on this site |
| Turned off by you | Ad blocking is off | You turned it off. Ads and trackers can load on every site. Tracking protection is still on. | Tracking protection: Still on | Turn on |
| Lists out of date | Filter lists are out of date | {n} requests blocked on this page by uBlock Origin | Last update: {n} days ago. Blocking: Still on, using the last good lists | Update now |
| Not running (a fault) | uBlock Origin is not running | Ads may load on this page. Tracking protection is still on. | Cause: The blocker did not start. Tracking protection: Still on | Repair |

"Turned off by you" is a choice: neutral colour, one button, no warning. "Not running" is a fault: danger colour. Hide the page count if Aki cannot read it; never estimate it.

Settings, Ad blocking and privacy:

| Where | String |
|---|---|
| Hero, on | Ads and trackers are blocked / uBlock Origin is running in every window, including private windows. |
| Hero, off | Ad blocking is off / You turned it off. You can turn it on again whenever you like. |
| Switch label | Block ads and trackers |
| Switch, on | Ads and trackers are blocked before they load, in every window, including private windows. |
| Switch, off | Ads and trackers can load on every site, in every window. Tracking protection still blocks known trackers. |
| Rows (on only) | Filter lists: Updated today, {time}. Aki checks once a day. [Check now]. Paused sites: {n} sites. Ads can load there. [Manage] |
| Secure DNS | Your DNS lookups go to Quad9 over HTTPS, so your network cannot read them. Quad9 can. You can choose another provider. [Change] |

## 3. Android: ad blocking

Final wording sent to Dev 2 on 2026-12-20, restated for one source.

| Where | String |
|---|---|
| Sheet title | Ad blocking |
| Count, this page | {n} requests blocked on this page by tracking protection (forms for 0, 1, many) |
| Settings, under status | Tracking protection has blocked {n} requests so far. / has blocked 1 request so far. / has not blocked any requests yet. |
| uBlock Origin, on | uBlock Origin {version} is on. The requests it blocks are not counted above. |
| uBlock Origin, starting | uBlock Origin is starting. |
| uBlock Origin, on but not in private tabs | uBlock Origin {version} is on, but not in private tabs |
| uBlock Origin, not running | uBlock Origin is not running: it could not be installed. / ...: it could not be turned on. Only tracking protection is on. [Try again] |
| Installed from the store, not bundled | Installed from addons.mozilla.org, not the bundled copy. |
| Late-start reload | uBlock Origin was still starting, so Aki reloaded this page. / ...reloaded {n} pages. |
| Switch off, consequence | Ads and trackers can load on every site. Tracking protection still blocks known trackers. |
| Home labels | Lite: "Sun 20 Dec". Dock: "Home". No count (no room to name its source). |

## 4. Android: page dialogs

| Dialog | Title | Body | Buttons |
|---|---|---|---|
| Alert | {host} says | {message from the page} | OK |
| Confirm | {host} says | {message} | OK, Cancel |
| Prompt | {host} says | {message} + the text field | OK, Cancel |
| Leave page | Leave this page? | Changes you made may not be saved. | Leave, Stay |
| Sign in (HTTP auth) | Sign in to {host} | Your username and password will be sent to {host}. (over plain http, add: This connection is not encrypted.) | Sign in, Cancel; fields: Username, Password |
| Choose (select, date, colour) | the system control | no Aki wording | system |
| File | the Android file picker | no Aki wording | system |

## 5. Android: permission sheets

One sheet per request, bottom sheet, 48 dp targets. The first button is the safe one to leave: "Don't allow".

| Request | Title | Buttons |
|---|---|---|
| Camera | {host} wants to use your camera | Allow, Don't allow |
| Microphone | {host} wants to use your microphone | Allow, Don't allow |
| Camera and microphone | {host} wants to use your camera and microphone | Allow, Don't allow |
| Location | {host} wants to know your location | Allow, Don't allow |
| Notifications | {host} wants to send you notifications | Allow, Don't allow |
| Private tab, add under any sheet | In a private tab, this choice is forgotten when you close the tab. | (needs a build to confirm) |
| Android blocks it | Aki cannot use your {camera / microphone / location} because Android is blocking it. | Open Android settings, Not now |

Wording note: "Don't allow" is the one contraction kept, because it is the Android system's own label and users know it by sight.

## 6. Android: downloads

| Where | String |
|---|---|
| Notification, running | {filename} / Downloading, {percent}% / action: Cancel |
| Notification, done | {filename} / Download complete / action: Open |
| Notification, failed | {filename} / Download failed / action: Try again |
| Downloads screen title | Downloads |
| Row meta | {size} · {host} |
| Empty | Nothing downloaded yet. Files you download show here. |
| Installable app file | This file can install apps. Open it only if you trust {host}. [Open anyway] [Delete] |
| Delete | Delete this file? [Delete] [Cancel] |

## 7. Android: private tabs, links, secure connection

| Where | String |
|---|---|
| Private home or tab switcher banner, title | Private tabs |
| Private banner, body | Aki does not save history, cookies or form entries from private tabs. Downloads and bookmarks you make are kept. Your network and the sites you visit can still see what you do. |
| Desktop private-window card (narrow sidebar), body | Private tabs are forgotten when you close them. Sites and your network can still see you. |
| Private tab, short label | Private |
| Screenshots in private tabs (only if shown) | Screenshots are off in private tabs. |
| Open another app, title | Open another app? |
| Open another app, body | {host} wants to open {app name}. |
| Open payment app, body | This link opens a payment app. Check the amount and who you are paying before you confirm. |
| Open another app, buttons | Open, Stay in Aki |
| Not secure, title | This site is not secure |
| Not secure, body | {host} does not support HTTPS. Anyone on your network could read or change what you send and receive. |
| Not secure, buttons | Go back (primary), Continue to site |

## Not in RC1

Start-page strings (Quiet, Launchpad, Columns, Ledger, Workbench) are written in `features/start.html`; they ship with the new start themes, not RC1.
