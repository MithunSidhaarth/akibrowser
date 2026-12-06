# This Source Code Form is subject to the terms of the Mozilla Public
# License, v. 2.0. If a copy of the MPL was not distributed with this
# file, You can obtain one at http://mozilla.org/MPL/2.0/.

"""Regenerate AkiBrowser's branding icons from the master SVGs.

The master art lives in branding-src/ (the "Dawn arc" mark: a single-story
lowercase "a" in a sunrise gradient, #ff9e7a -> #ff7eb0 -> #8d7bff). This
script renders every raster and SVG branding file in configs/branding/<brand>/
from those masters, keeping each file's original pixel dimensions and format
(multi-size .ico and .icns included). Run it whenever the master art changes.

    python3 tools/branding/generate-branding-icons.py

Requires cairosvg and Pillow:  pip install cairosvg Pillow

The mapping of branding file -> master:
  logo*.png, logo.png, logo-mac.png, *Browsing*, VisualElements*  -> app icon (squircle)
  content/about-logo*            -> bare gradient mark
  content/about-logo-private*    -> white mark
  *.ico / *.icns                 -> app icon (squircle)
  wizWatermark.bmp               -> white mark on dark

The app icon is the glossy "3D" version: branding-src/aki-icon-3d.png, a
1024px render of aki-icon-3d.svg (re-render with render-3d-icon.sh after
editing the SVG; cairosvg can't do its blur filters). Sizes of 16px and
below use the flat aki-icon.svg, which stays crisper that small.
"""

import io
import os
import sys

try:
    import cairosvg
    from PIL import Image
except ImportError as e:
    sys.exit(f"generate-branding-icons: missing dependency ({e}). Run: pip install cairosvg Pillow")

ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
SRC = os.path.join(ROOT, "branding-src")

ICON = os.path.join(SRC, "aki-icon.svg")        # squircle app icon
MARK = os.path.join(SRC, "aki-logo.svg")         # bare gradient mark
MARK_WHITE = os.path.join(SRC, "aki-logo-white.svg")
ICON_3D = os.path.join(SRC, "aki-icon-3d.png")   # glossy app icon, 1024px
FLAT_MAX = 16  # at or below this size, use the flat icon

_icon_3d = None


def render_icon(w, h):
    """App icon at w x h: glossy 3D master, flat SVG for tiny sizes."""
    global _icon_3d
    if max(w, h) <= FLAT_MAX or not os.path.exists(ICON_3D):
        return render(ICON, w, h)
    if _icon_3d is None:
        _icon_3d = Image.open(ICON_3D).convert("RGBA")
    return _icon_3d.resize((w, h), Image.LANCZOS)


def render(svg_path, w, h):
    data = cairosvg.svg2png(url=svg_path, output_width=w, output_height=h)
    return Image.open(io.BytesIO(data)).convert("RGBA")


def master_for(name):
    n = name.lower()
    if "about-logo-private" in n:
        return MARK_WHITE
    if "about-logo" in n:
        return MARK
    return ICON


def regen_brand(brand):
    base = os.path.join(ROOT, "configs", "branding", brand)
    if not os.path.isdir(base):
        return 0
    count = 0
    for dirpath, _, files in os.walk(base):
        for f in files:
            p = os.path.join(dirpath, f)
            ext = f.rsplit(".", 1)[-1].lower()
            if ext == "png":
                w, h = Image.open(p).size
                m = master_for(f)
                img = render_icon(w, h) if m == ICON else render(m, w, h)
                img.save(p)
            elif ext == "ico":
                sizes = sorted(Image.open(p).info["sizes"])
                imgs = [render_icon(w, w) for (w, _h) in sizes]
                imgs[-1].save(p, format="ICO", sizes=sizes, append_images=imgs[:-1])
            elif ext == "icns":
                render_icon(1024, 1024).save(p, format="ICNS")
            elif ext == "bmp":
                w, h = Image.open(p).size
                im = Image.new("RGBA", (w, h), (12, 11, 16, 255))
                s = min(w, h) - 20
                mk = render(MARK_WHITE, s, s)
                im.alpha_composite(mk, ((w - s) // 2, (h - s) // 2))
                im.convert("RGB").save(p, format="BMP")
            else:
                continue
            count += 1
    return count


def main():
    total = 0
    for brand in ("release", "twilight"):
        n = regen_brand(brand)
        print(f"{brand}: regenerated {n} raster branding files")
        total += n
    print(f"Done. {total} files. SVG branding files are maintained by hand in "
          f"configs/branding/*/content and from branding-src/.")
    return 0


if __name__ == "__main__":
    sys.exit(main())
