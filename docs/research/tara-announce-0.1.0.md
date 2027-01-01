# Tara v0.1.0 announce text (DRAFT for the CEO to post; do not post before the release is live)

Written for: the CEO's own accounts and groups, in the CEO's voice. Built only from `tara-release-notes-ready.md`. Replace `{LINK}` with the Releases page URL (`https://github.com/MithunSidhaarth/tara/releases`) **after** `gh release view v0.1.0` shows it live and the installer hash matches. Until then, no download claim anywhere.
Clean of: never, free, safe, light, small, fast, tiny, zero; no speed/memory/size figures; no Windows 10 claim; no "no network calls". Facts used: Windows only, built and run on Windows 11 (the installer has not had a clean-machine test yet), unsigned, early, no networking code, MIT, source public.

## 1. LinkedIn (long)
```
I built an app drawer for Windows. It's called Tara, and the first version is out today.

Tara sits on your desktop, behind your windows. Press Alt + Space, type a few letters, press Enter, and the app opens. It reads the apps in your Start menu, groups them, and shows them with their real icons over a sky that follows the time of day.

What I want you to know before you try it:
- It's an early version. I built and ran it on Windows 11; I haven't tested Windows 10.
- I haven't tested the installer on a clean Windows 11 machine yet.
- It isn't code-signed yet, so Windows may warn you. The release page lists a SHA-256 so you can check your download is the file I built.
- Tara has no networking code. If you press Enter on text that isn't an app, it hands that text to your browser, and the browser does the networking.
- It's built in Rust with Slint. The code is MIT licensed and the source is public.

Get it, read the source, or tell me what breaks: {LINK}

If you try it, please tell me your Windows version and what you clicked. That's the most useful bug report I can get.
```

## 2. Instagram caption (medium)
```
Tara is out: an app drawer for Windows that sits on your desktop, behind your windows.

Alt + Space, type a few letters, Enter. Your app opens.

Early version. Built and run on Windows 11. Not code-signed yet, so Windows may warn you; the release page has a SHA-256 to check your download. No networking code. Built with Rust and Slint, source is public.

Link in bio: {LINK}
Tell me what breaks.

#rust #slint #windows #opensource #buildinpublic
```
(Instagram links are not clickable in captions: use "link in bio" and put `{LINK}` in the bio only once the release is live.)

## 3. WhatsApp (short)
```
Tara is out. It's an app drawer for Windows: Alt + Space, type a few letters, Enter, and your app opens. Early version, built and run on Windows 11, not code-signed yet (Windows may warn you; check the SHA-256 on the page). Source is public. {LINK}
If it breaks, tell me your Windows version and what you clicked.
```

## 4. Checks before posting (tick)
- [ ] `gh release view v0.1.0 --repo MithunSidhaarth/tara --json isPrerelease,assets` shows the 3 assets and `isPrerelease: true`; the release body is the reviewed text; the hash of the installer matches the page.
- [ ] `{LINK}` replaced; the link opens without login.
- [ ] "out today" / "is out": post only on release day; edit to "is out" without "today" on any later day.
- [ ] If the CEO wants it: mention BMSCE / the tech team, a demo video or the portfolio link (`https://mithunsidhaarth.in/projects/tara/`); none of that is claimed above.
- [ ] No screenshot with personal data; use the sample-data hero (`tara.webp`), labelled sample.
- [ ] Do not add: "free", "safe", "lightweight", "fast", "private by design", "Windows 10 and 11", "no tracking". If asked "is it safe?", reply with FAQ 1.
- [ ] Reply template for the first comments: `tara-support-replies.md`.
