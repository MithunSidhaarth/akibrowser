#!/usr/bin/env bash
# This Source Code Form is subject to the terms of the Mozilla Public
# License, v. 2.0. If a copy of the MPL was not distributed with this
# file, You can obtain one at http://mozilla.org/MPL/2.0/.
#
# CI: build aki-setup.exe (Dawn Line) on Linux and wrap the full installer.
#   tools/aki-setup/ci-build.sh <full-installer.exe> <out.exe>
# Needs: rustup, clang-cl + lld-link + llvm-rc on PATH (apt clang lld llvm),
# 7z (apt p7zip-full). cargo-xwin fetches the MSVC CRT and Windows SDK.
set -euo pipefail
here="$(cd "$(dirname "$0")" && pwd)"
installer="$(realpath "$1")"
out="$(realpath -m "$2")"
cd "$here"
# Mozilla's toolchain (from ./mach bootstrap) has clang-cl, lld-link, llvm-rc.
if [ -d "$HOME/.mozbuild/clang/bin" ]; then export PATH="$HOME/.mozbuild/clang/bin:$PATH"; fi
if ! command -v clang-cl >/dev/null && command -v clang >/dev/null; then
  mkdir -p "$HOME/.local/bin" && ln -sf "$(command -v clang)" "$HOME/.local/bin/clang-cl"
  export PATH="$HOME/.local/bin:$PATH"
fi
rustup target add x86_64-pc-windows-msvc
command -v cargo-xwin >/dev/null || cargo install --locked cargo-xwin
cargo test --release
cargo xwin build --release --target x86_64-pc-windows-msvc
exe="$here/target/x86_64-pc-windows-msvc/release/aki-setup.exe"
# One file: the WebView2 loader must be linked in, not a DLL beside the exe.
objdump="$(command -v llvm-objdump || ls /usr/bin/llvm-objdump-* 2>/dev/null | head -1 || true)"
if [ -z "$objdump" ]; then echo "llvm-objdump not found" >&2; exit 1; fi
echo "aki-setup.exe imports:"; "$objdump" -p "$exe" | grep -i "DLL Name" | sort -u
# Only DLLs every Windows 10/11 has: no WebView2 loader, no VC++ runtime.
if "$objdump" -p "$exe" | grep -qiE "WebView2Loader\.dll|VCRUNTIME|MSVCP"; then
  echo "aki-setup.exe needs a DLL that isn't on every Windows; it would not run on its own" >&2
  exit 1
fi
python3 "$here/wrap-installer.py" "$exe" "$installer" "$out"
