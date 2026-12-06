#!/bin/sh
# This Source Code Form is subject to the terms of the Mozilla Public
# License, v. 2.0. If a copy of the MPL was not distributed with this
# file, You can obtain one at http://mozilla.org/MPL/2.0/.
#
# Render branding-src/aki-icon-3d.svg (glossy app icon) to the 1024px master
# PNG that generate-branding-icons.py scales down. Uses headless Chrome
# because cairosvg does not support the SVG blur filters the 3D look needs.
# Run it after editing aki-icon-3d.svg, then run generate-branding-icons.py.
set -e
ROOT=$(cd "$(dirname "$0")/../.." && pwd)
CHROME=${CHROME:-google-chrome}
"$CHROME" --headless --no-sandbox --disable-gpu --hide-scrollbars \
  --default-background-color=00000000 --window-size=1024,1024 \
  --screenshot="$ROOT/branding-src/aki-icon-3d.png" \
  "file://$ROOT/branding-src/aki-icon-3d.svg"
echo "Wrote branding-src/aki-icon-3d.png"
