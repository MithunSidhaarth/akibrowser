# Building the AkiBrowser Windows installer (native, MozillaBuild)

A complete, start-to-finish guide to build **AkiBrowser for Windows x64** on a
Windows PC and produce the installer. This builds natively (not cross-compiled),
which is the fastest wall-clock way if the machine is decent.

> Hand this whole file to whoever is building. Everything they need is here.

## Before you start — what the machine needs

- **Windows 10 or 11, 64-bit.**
- **Disk:** ~40 GB free (the Firefox source + build objects are large).
- **RAM:** 16 GB minimum, 32 GB recommended. **Time:** 1–3 hours for the first
  build depending on CPU.
- A fast internet connection (the source download is several GB).

Install these first, in this order:

1. **Visual Studio 2022** (Community is free) with the **"Desktop development
   with C++"** workload. In the installer also tick, under Individual
   Components:
   - Windows 11 SDK (latest)
   - C++ ATL for latest build tools
   - C++ Clang tools for Windows
   Reference: <https://firefox-source-docs.mozilla.org/setup/windows_build.html>

2. **MozillaBuild** — download and install from
   <https://ftp.mozilla.org/pub/mozilla.org/mozilla/libraries/win32/MozillaBuildSetup-Latest.exe>
   Install to the default `C:\mozilla-build\`.

3. **Rust** — install from <https://rustup.rs>. After install, open a normal
   Command Prompt and run:
   ```
   rustup toolchain install 1.95.0
   rustup default 1.95.0
   rustup target add x86_64-pc-windows-msvc
   ```
   (1.95.0 is the version this repo pins in `rust-toolchain.toml`.)

4. **Node.js 22** — install from <https://nodejs.org> (the "22 LTS" line; the
   repo pins major version 22 in `.nvmrc`).

5. **Git** — <https://git-scm.com/download/win> (if not already installed).

Python 3.11 comes bundled with MozillaBuild, so you do **not** need to install
Python separately — just use the MozillaBuild shell for every command below.

## Build steps — run all of these in the MozillaBuild shell

Open **`C:\mozilla-build\start-shell.bat`** (this is the MozillaBuild shell — a
bash prompt). Run these commands one block at a time. Lines starting with `#`
are comments; don't type them.

```sh
# 1. Go somewhere with space and get the code.
cd /c/
git clone https://github.com/MithunSidhaarth/akibrowser.git
cd akibrowser

# 2. Install the Node tooling (Surfer, the build manager).
npm install

# 3. Download the Firefox source, apply AkiBrowser's patches, bootstrap.
#    This downloads several GB and takes a while. Answer "y" if asked to
#    install build dependencies.
npm run init

# 4. Build. This is the long step (1–3 hours the first time).
npm run build

# 5. Package into an installer + portable zip.
npm run package
```

## Where the installer is

After `npm run package` finishes, look in the `dist/` folder:

```sh
ls dist/
```

You'll see:
- **`aki.installer.exe`** — the installer. This is the file to share/run.
- **`aki-*.win64.zip`** (or similar) — a portable build, no install needed.

The built app installs/runs as **AkiBrowser 1.0**, stores its profile in
`%APPDATA%\aki`, and will not auto-update (the update server is a deliberate
placeholder).

## If something goes wrong

- **`npm run init` fails downloading the source:** re-run it; it resumes.
- **"command not found" for cargo/node:** make sure Rust and Node are installed
  and that you opened a **new** MozillaBuild shell after installing them.
- **Linker or SDK errors during `npm run build`:** the Visual Studio C++
  workload or Windows SDK is missing/incomplete — re-run the VS installer and
  confirm the components listed above are ticked.
- **Out of disk space:** the `engine/` folder is large; free up space and
  re-run `npm run build` (it resumes).
- **Clean restart of just the build:** `cd engine && ./mach build` from the
  MozillaBuild shell, or `npm run build` again.

Unsigned build note: this installer is **not code-signed**, so Windows
SmartScreen will warn on first run ("Windows protected your PC" → More info →
Run anyway). That's expected for a self-built browser.

## Faster alternative: let GitHub build it

If you'd rather not build locally, the repo has a **"Windows installer (manual
build)"** GitHub Actions workflow (Actions tab → run it → download the
`windows-installer` artifact). It cross-compiles on a cloud runner and takes a
few hours.
