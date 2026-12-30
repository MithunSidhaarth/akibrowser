# Tara licence: one decision for the CEO

**Reply with one line: "B" or "A".** I recommend **B**.

## The situation
Tara's interface is built with Slint. Slint is free, but only under conditions. You pick one of three, and the pick decides how Tara itself is licensed.

## Option B: Tara stays MIT (recommended)
- Slint is used under its "Royalty-free" licence. No fee, no account, no registration.
- The price is a credit: an **About screen with the Slint widget** in the app, and the **Slint badge** on the Tara download page. Slint's notice is kept in the licence list.
- Tara's code stays MIT. Anyone can fork it. They must give Slint credit too.
- Work: one About screen (Dev 1), one badge and a footer line (Designer).
- Risk: SignPath (free code signing) may refuse a project whose toolkit is not a standard open-source licence. This is untested. If so, switch to A later; you are the only copyright holder, so you can.

## Option A: Tara becomes GPL-3.0
- Slint is used under GPL. Tara's shipped program must then be GPL, and every download must offer the source.
- Every fork must also be GPL. No badge needed.
- Simplest for SignPath. Less friendly if the club ever wants closed-source parts.

## Option C: paid Slint licence
- Paid seat per developer, plus audits. Not for a student project. No.

## Why B
It keeps your code MIT, costs two small credits and gives up nothing today. A is the fallback.

## What happens after you answer
- **B:** Dev 1 adds the About screen. The Designer adds the badge and licence line. Dev 2's installer shows the MIT licence plus the notices file. The README line is "Tara is MIT. It uses the Slint toolkit under the Slint Royalty-free licence."
- **A:** The README says "Tara is licensed under GPL-3.0". The installer shows the GPL text. The `LICENSE` file changes. I redo the notices.

Details and sources: `tara-licence-decision.md` (checked against the Slint 1.19.1 licence texts). Notices draft: `tara-notices/THIRD-PARTY-NOTICES-draft.txt`.

## Checked against the shipped fonts (2857b5c)
The fonts (Geist, Bricolage Grotesque Condensed, Outfit if kept) are all SIL OFL. They don't affect A versus B. They need their licence text in the notices, which is done for Geist and Bricolage. Outfit is pending, and so is Geist Mono (not in the font folder yet).
