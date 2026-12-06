#!/usr/bin/env python3
# This Source Code Form is subject to the terms of the Mozilla Public
# License, v. 2.0. If a copy of the MPL was not distributed with this
# file, You can obtain one at http://mozilla.org/MPL/2.0/.
"""Wrap Aki's full installer into the Dawn Line setup exe.

    wrap-installer.py <aki-setup.exe> <full-installer.exe> <out.exe>

Output layout (read by src/logic.rs read_payload):
    [aki-setup.exe][full installer][installer_len u64 LE][core_bytes u64 LE]["AKISETUP"]

core_bytes is the uncompressed size of the installer's core/ folder (Aki's
files), read with `7z l -slt`. It turns bytes written into real progress.
"""
import os
import struct
import subprocess
import sys

MAGIC = b"AKISETUP"


def core_bytes(installer):
    out = subprocess.run(
        ["7z", "l", "-slt", installer], check=True, capture_output=True, text=True
    ).stdout
    total = 0
    path, size, is_dir = None, None, False
    for line in out.splitlines() + [""]:
        if not line.strip():
            if path is not None and size is not None and not is_dir:
                p = path.replace("\\", "/")
                if p.startswith("core/"):
                    total += size
            path, size, is_dir = None, None, False
            continue
        k, _, v = line.partition(" = ")
        if k == "Path":
            path = v
        elif k == "Size" and v.isdigit():
            size = int(v)
        elif k == "Folder":
            is_dir = v.strip() == "+"
        elif k == "Attributes" and v.startswith("D"):
            is_dir = True
    return total


def main():
    if len(sys.argv) != 4:
        sys.exit(__doc__)
    app, installer, out = sys.argv[1:]
    with open(app, "rb") as f:
        app_bytes = f.read()
    if app_bytes[:2] != b"MZ":
        sys.exit(f"{app} is not a Windows exe")
    with open(installer, "rb") as f:
        inst = f.read()
    core = core_bytes(installer)
    if core < 10 * 1024 * 1024:
        sys.exit(f"core/ in {installer} is only {core} bytes; is this the full installer?")
    with open(out, "wb") as f:
        f.write(app_bytes)
        f.write(inst)
        f.write(struct.pack("<QQ", len(inst), core))
        f.write(MAGIC)
    print(f"{out}: setup app {len(app_bytes):,} B + installer {len(inst):,} B, core {core:,} B")


if __name__ == "__main__":
    main()
