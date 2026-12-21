# Aki QA scripts

Two Node scripts that drive a **running Aki build** over Marionette (Firefox's
remote-automation protocol) and check it without a human clicking around. They
need a real build — they can't verify anything on their own.

- **`smoke.mjs`** — whole-browser smoke pass: screenshots (startup, new tab, the
  four start themes, light/dark, Settings, a private window), the facts worth
  having when hunting a bug (app info, startup timing, tabs, workspaces,
  add-ons, Aki/Zen console errors), and an **ad-block gate**. The gate exits
  **nonzero** (fails the run) if uBlock Origin is off or disabled, not allowed
  in private windows, the filter lists didn't load (< 20k network filters),
  any of the four ad hosts is reachable, the control host is unreachable, uBO
  wasn't ready before the first load, or an ad appears in Aki's own UI — so the
  pass can be trusted as ad-block sign-off. The pass/fail logic is pure
  (`adblock-verdict.mjs`) and unit-tested (`tools/aki/tests/adblock-verdict.test.mjs`).
  Not covered: filter-list auto-update over time (a behavioural/time test, not a
  one-shot smoke check).
- **`rail-check.mjs`** — focused checks for the v2 Rail (`aki.v2.rail`): the
  toggle, folded/expanded widths, motion frame-times, the 1440px breakpoint,
  reduced motion.

Both are self-contained (Node's stdlib only, no `npm install`), write a folder
of output plus a `summary.json`, and keep going when one step fails.

---

## 1. What you need

- A built `aki.exe` (from CI, or Dev 3's local runner at `v12x\core\aki.exe`).
- Node.js 18+ (`node --version`).
- Nothing else. The Marionette client is built into the scripts.

## 2. How it works (read this once)

Marionette is a little automation server **inside the browser**. You start Aki
with two things:

- the command-line flag **`-marionette`** — turns the server on (TCP port 2828);
- the environment variable **`MOZ_REMOTE_ALLOW_SYSTEM_ACCESS=1`** — lets the
  script run privileged "chrome" code (read prefs, take screenshots of the UI).

Then the Node script connects to port 2828 and tells the browser what to do.

**Always use a throwaway profile** (`-profile <some empty folder>`). Never point
it at your real profile — the scripts change prefs and open windows, and the
smoke pass quits the browser at the end.

## 3. Run it by hand (any OS)

```sh
# 1. Launch the build (leave this running):
MOZ_REMOTE_ALLOW_SYSTEM_ACCESS=1 \
  /path/to/aki.exe --headless -marionette -no-remote \
  -profile /tmp/aki-qa-profile --window-size=1366,768

# 2. In another terminal, run a script:
node tools/aki/qa/smoke.mjs --out aki-smoke
node tools/aki/qa/rail-check.mjs --out aki-rail-qa
```

`--headless` runs with no visible window (screenshots still work). Drop it if you
want to watch. `--out` is where the folder goes; `--port` overrides 2828.

`smoke.mjs` quits the browser itself when it's done. `rail-check.mjs` leaves it
running (it only sets prefs), so you stop that one yourself.

Check the output:

```sh
cat aki-smoke/summary.json      # steps (pass/fail), facts, ad-block result
open aki-smoke                  # the screenshots
```

## 4. Windows launcher (kills only its own process)

Save as `qa-run.ps1` next to the scripts, or anywhere. It makes a throwaway
profile, launches the build, waits for the port, runs the script, then **kills
only the process it started** (by PID — never other Aki windows you have open)
and deletes the profile.

```powershell
# Usage: powershell -File qa-run.ps1 -ExePath C:\path\to\aki.exe -Script smoke [-OutDir out] [-Css userChrome.css]
param(
  [Parameter(Mandatory=$true)][string]$ExePath,
  [ValidateSet("smoke","rail-check")][string]$Script = "smoke",
  [string]$OutDir = "aki-qa-out",
  [string]$Css = ""
)
$here = Split-Path -Parent $MyInvocation.MyCommand.Path
$prof = Join-Path $env:TEMP ("aki-qa-" + [guid]::NewGuid().ToString("n").Substring(0,6))
New-Item -ItemType Directory "$prof\chrome" -Force | Out-Null

# A throwaway profile. If you pass -Css, load it as userChrome.css.
$prefs = 'user_pref("browser.cache.disk.enable", false);'
if ($Css) {
  Copy-Item $Css "$prof\chrome\userChrome.css"
  $prefs += 'user_pref("toolkit.legacyUserProfileCustomizations.stylesheets", true);'
}
Set-Content -Encoding ascii "$prof\user.js" $prefs

$env:MOZ_REMOTE_ALLOW_SYSTEM_ACCESS = "1"
$proc = Start-Process $ExePath -PassThru -ArgumentList @(
  "--headless","-marionette","-no-remote","-profile","`"$prof`"","--window-size=1366,768")

# Wait (up to 30s) for the Marionette port to open.
for ($i = 0; $i -lt 60; $i++) {
  Start-Sleep -Milliseconds 500
  try { (New-Object Net.Sockets.TcpClient("127.0.0.1",2828)).Close(); break } catch {}
}

node "$here\$Script.mjs" --out $OutDir

# Stop ONLY the build we started, by its PID and children (/T). Never a bare
# taskkill by image name — that would kill every other Aki process too.
Start-Sleep 2
taskkill /T /F /PID $proc.Id 2>$null | Out-Null
Remove-Item -Recurse -Force $prof -ErrorAction SilentlyContinue
```

```powershell
# Example:
powershell -File qa-run.ps1 -ExePath C:\builds\aki\aki.exe -Script smoke -OutDir aki-smoke
```

**Why PID, not name:** `taskkill /IM aki.exe` would close every Aki window on the
machine, including your own. `/PID $proc.Id` closes only the one this script
launched; `/T` also closes the content processes it spawned.

## 5. Reading the ad-block result

`summary.json` → `ad.requests` is the page's view: each ad host is `REACHED`
(not blocked) or `blocked`; the `control` (jsdelivr) should be `REACHED`. We
test with `fetch()` reachability, **not** `<script onload>`, on purpose: uBlock
often answers a blocked ad script with a harmless stand-in so the page still
works, and that stand-in fires `onload` — so `onload` reports "loaded" even when
the real ad was stopped. A request the blocker cancels makes `fetch()` reject,
so it's the honest signal. `ad.ublock` is uBlock's own state (running, allowed
in private windows).

`ad.filters` is read off uBlock's dashboard: `networkFilters` and
`cosmeticFilters`. A healthy install carries ~100k+ network filters; the step
prints a `WARN` and sets `ad.filters.low` if it's under that — a sign the filter
lists didn't load, even though the extension is "running".

## 6. If it won't connect

- "failed to connect" → the build isn't running, or not with `-marionette`.
- chrome-script errors → you forgot `MOZ_REMOTE_ALLOW_SYSTEM_ACCESS=1`.
- Port busy → an old run is still up; close it (see §4) or pass `--port`.
