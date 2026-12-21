# Ad-blocking device test (owner, real PC and real phone)

This is the test that decides plan gate condition 3. CI cannot replace it.
Fill one copy per build. Tick a box only for what you saw yourself. If a step can't be done, write why in Notes and leave the box empty.

## 0. Build under test
| | PC (Windows) | Phone (Android) |
|---|---|---|
| Aki version (Settings → About) | | |
| Build commit SHA (release notes) | | |
| Installer / APK SHA-256 (release notes) | | |
| uBlock Origin version (PC: about:addons / phone: Settings line) | | |
| uBO filter lists last updated (uBO dashboard → Filter lists, "last updated") | | |
| Device + OS version | | |
| Network (home Wi-Fi / mobile data; VPN yes/no) | | |
| Signed in to YouTube? (yes/no; Premium must be **no**) | | |
| Date and time of test | | |

## 1. Fresh install
| Step | Expected | PC | Phone |
|---|---|---|---|
| 1.1 Install on a clean profile (uninstall the old one first; PC: also delete the old profile folder) | Installs without errors | ☐ | ☐ |
| 1.2 First launch: open https://example.com as the very first page | Page loads; no "add-on install" prompt appears | ☐ | ☐ |
| 1.3 PC: about:addons. Phone: Settings, ad-blocking line | uBlock Origin is listed and **on**, with the version above | ☐ | ☐ |
| 1.4 PC: about:addons → uBlock Origin → "Run in Private Windows" | Set to **Allow** without you changing it | ☐ | n/a |

## 2. General web (should pass)
| Step | Expected | PC | Phone |
|---|---|---|---|
| 2.1 Open a news site you know shows banner ads (write which in Notes) | No banner ads; page layout not broken | ☐ | ☐ |
| 2.2 Same site in a **private** window/tab | Same result as 2.1 | ☐ | ☐ |
| 2.3 Open uBO's popup / shield on that page | Shows a blocked count > 0 | ☐ | ☐ |

## 3. YouTube (record honestly, pass or fail)
Use the browser, not the YouTube app. Watch each video for at least 2 minutes, scrubbing once into the middle.
| Step | Expected | PC | Phone |
|---|---|---|---|
| 3.1 youtube.com home page | No promoted/ad tiles in the grid | ☐ pass ☐ fail | ☐ pass ☐ fail |
| 3.2 A popular music video (paste URL in Notes) | No pre-roll ad | ☐ pass ☐ fail | ☐ pass ☐ fail |
| 3.3 Same video: mid-roll after scrubbing | No mid-roll ad | ☐ pass ☐ fail | ☐ pass ☐ fail |
| 3.4 A long video (> 20 min, paste URL) | No pre-roll and no mid-roll | ☐ pass ☐ fail | ☐ pass ☐ fail |
| 3.5 Any "ad blockers are not allowed" warning? | None | ☐ none ☐ shown | ☐ none ☐ shown |
| 3.6 Same as 3.2 in a private window/tab | No pre-roll ad | ☐ pass ☐ fail | ☐ pass ☐ fail |
| 3.7 Sponsored segment read by the creator inside the video | **Not blocked by design** (part of the video itself). Just note it | ☐ seen ☐ not seen | ☐ seen ☐ not seen |

If an ad played: write the video URL, the time, and whether it was skippable. A screenshot or screen recording is best.

## 4. Updates
| Step | Expected | PC | Phone |
|---|---|---|---|
| 4.1 uBO dashboard → Filter lists → "Update now" (PC) / reopen the app after 12 h (phone) | Lists update; "last updated" time changes | ☐ | ☐ |
| 4.2 Repeat 3.2 after the update | Same result as before | ☐ | ☐ |

## 5. Aki's own UI (must pass: plan gate condition 5)
| Step | Expected | PC | Phone |
|---|---|---|---|
| 5.1 New tab / start page, home screen, Settings, welcome screens | No ads, no sponsored tiles, no affiliate links | ☐ | ☐ |

## Result
- General web blocked (section 2): ☐ yes ☐ no
- YouTube in the browser (section 3): ☐ no ads seen ☐ some ads seen ☐ mostly ads
- Aki UI clean (section 5): ☐ yes ☐ no

**Wording allowed on the website for this build** (decision E: the default is "blocks ads across the web, including most on YouTube"):
☐ default wording holds ☐ weaker wording needed (write it): ______________________

Known ceilings to state publicly whatever the result: server-side inserted ads, sponsored segments read by creators, and the YouTube app are not covered.

Notes:

Tested by: ____________  Date: ____________
