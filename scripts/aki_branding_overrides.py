# This Source Code Form is subject to the terms of the Mozilla Public
# License, v. 2.0. If a copy of the MPL was not distributed with this
# file, You can obtain one at http://mozilla.org/MPL/2.0/.

"""Rewrite the Zen URLs that Surfer hardcodes into generated branding.

Surfer (the build tool shared with Zen Browser) writes
engine/browser/branding/<brand>/pref/firefox-branding.js with links to
zen-browser.app for the welcome page, "What's new", release notes and the
manual download page, and regenerates that file on import, so hand edits do
not stick. npm runs this script as `postimport`, right after `npm run import`,
to point those prefs at AkiBrowser's own pages or turn them off.

The script is idempotent and exits non-zero if a branding file still
mentions zen-browser.app afterwards.
"""

import re
import sys
from pathlib import Path

REPO = "https://github.com/MithunSidhaarth/akibrowser"

# pref name -> new value. An empty string turns the page off.
OVERRIDES = {
    "startup.homepage_override_url": "",
    "startup.homepage_welcome_url": "",
    "startup.homepage_welcome_url.additional": "",
    "app.update.url.manual": f"{REPO}/releases/latest",
    "app.update.url.details": f"{REPO}/releases",
    "app.releaseNotesURL": f"{REPO}/releases",
    "app.releaseNotesURL.aboutDialog": f"{REPO}/releases",
    "app.releaseNotesURL.prompt": f"{REPO}/releases",
}

PREF_RE = re.compile(r'^pref\("(?P<name>[^"]+)",\s*"(?P<value>[^"]*)"\);\s*$')


def rewrite(text: str) -> str:
    out = []
    for line in text.splitlines():
        m = PREF_RE.match(line)
        if m and m.group("name") in OVERRIDES:
            line = f'pref("{m.group("name")}", "{OVERRIDES[m.group("name")]}");'
        out.append(line)
    return "\n".join(out) + "\n"


def main(argv: list[str]) -> int:
    root = Path(argv[1]) if len(argv) > 1 else Path(__file__).resolve().parent.parent
    files = sorted((root / "engine" / "browser" / "branding").glob("*/pref/firefox-branding.js"))
    if not files:
        print("aki_branding_overrides: no generated branding found; run surfer import first", file=sys.stderr)
        return 1
    status = 0
    for path in files:
        new = rewrite(path.read_text())
        path.write_text(new)
        if "zen-browser.app" in new:
            print(f"aki_branding_overrides: {path} still links to zen-browser.app", file=sys.stderr)
            status = 1
        else:
            print(f"aki_branding_overrides: updated {path}")
    return status


if __name__ == "__main__":
    sys.exit(main(sys.argv))
