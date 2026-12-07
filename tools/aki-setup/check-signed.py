#!/usr/bin/env python3
# This Source Code Form is subject to the terms of the Mozilla Public
# License, v. 2.0. If a copy of the MPL was not distributed with this
# file, You can obtain one at http://mozilla.org/MPL/2.0/.
"""Fail unless each given Windows exe carries an Authenticode signature.

    check-signed.py <file.exe> [...]

Reads the PE security directory (data directory 4): a signed exe has a
certificate table there that runs to the end of the file. This checks that a
signature is present, not who signed it; Windows checks the chain.
"""
import struct
import sys


def signature(path):
    with open(path, "rb") as f:
        data = f.read()
    if data[:2] != b"MZ":
        return None
    pe = struct.unpack_from("<I", data, 0x3C)[0]
    if data[pe:pe + 4] != b"PE\0\0":
        return None
    opt = pe + 24
    magic = struct.unpack_from("<H", data, opt)[0]
    base = {0x20B: 112, 0x10B: 96}.get(magic)
    if base is None:
        return None
    at, size = struct.unpack_from("<II", data, opt + base + 4 * 8)
    if at == 0 or size == 0 or at + size != len(data):
        return None
    return at, size


def main():
    if len(sys.argv) < 2:
        sys.exit(__doc__)
    bad = 0
    for p in sys.argv[1:]:
        s = signature(p)
        if s:
            print(f"{p}: signed (certificate table {s[1]:,} bytes at {s[0]:,})")
        else:
            print(f"{p}: NOT signed", file=sys.stderr)
            bad += 1
    sys.exit(1 if bad else 0)


if __name__ == "__main__":
    main()
