# upgrade-run.ps1 — end-to-end default-space-fill upgrade test across two builds.
#
# Launches the OLD (pre-migration) build on a throwaway profile, seeds the old
# 0.35 dawn fill on Job/Work/Home + one custom space, quits it CLEANLY (so the
# store flushes), copies that profile, launches the NEW build on the copy, and
# asserts the migration ran. Kills ONLY the processes it starts, by PID. Cleans
# up every profile it makes (disk is tight).
#
# Usage:
#   powershell -File upgrade-run.ps1 -NewExe C:\path\to\new\aki.exe `
#     [-OldExe C:\...\v12x\core\aki.exe] [-OutDir aki-upgrade-qa]
param(
  [Parameter(Mandatory=$true)][string]$NewExe,
  [string]$OldExe = "C:\Users\Mithun Sidhaarth AM\AppData\Local\Temp\claude\s\681096143318\scratchpad\v12x\core\aki.exe",
  [string]$OutDir = "aki-upgrade-qa",
  [int]$Port = 2828
)
$ErrorActionPreference = "Stop"
$here = Split-Path -Parent $MyInvocation.MyCommand.Path

foreach ($p in @($OldExe, $NewExe)) {
  if (-not (Test-Path $p)) { Write-Error "build not found: $p"; exit 2 }
}

$seedProf = Join-Path $env:TEMP ("aki-up-seed-" + [guid]::NewGuid().ToString("n").Substring(0,6))
$newProf  = Join-Path $env:TEMP ("aki-up-new-"  + [guid]::NewGuid().ToString("n").Substring(0,6))
New-Item -ItemType Directory $seedProf -Force | Out-Null
Set-Content -Encoding ascii "$seedProf\user.js" 'user_pref("browser.cache.disk.enable", false);'

$env:MOZ_REMOTE_ALLOW_SYSTEM_ACCESS = "1"

# Launch a build headless with Marionette and wait (<=30s) for the port.
function Start-Build([string]$Exe, [string]$Profile) {
  $proc = Start-Process $Exe -PassThru -ArgumentList @(
    "--headless","-marionette","-no-remote","-profile","`"$Profile`"","--window-size=1366,768")
  for ($i = 0; $i -lt 60; $i++) {
    Start-Sleep -Milliseconds 500
    try { (New-Object Net.Sockets.TcpClient("127.0.0.1",$Port)).Close(); return $proc } catch {}
  }
  throw "Marionette port $Port never opened for $Exe"
}

# Stop ONLY the build we started, by its PID and children (/T). Never by image
# name — that would close every other Aki window on the machine.
function Stop-Build($proc) {
  if ($proc -and -not $proc.HasExited) {
    taskkill /T /F /PID $proc.Id 2>$null | Out-Null
  }
}

$old = $null; $new = $null
try {
  # --- Phase 1: seed on the OLD build, which then quits itself cleanly. ---
  Write-Host "== seeding on OLD build: $OldExe =="
  $old = Start-Build $OldExe $seedProf
  node "$here\upgrade-check.mjs" --phase seed --out $OutDir --port $Port
  if ($LASTEXITCODE -ne 0) { throw "seed phase failed (exit $LASTEXITCODE)" }
  # The script quits the browser cleanly; give it a moment, then ensure it's gone.
  Start-Sleep 3
  Stop-Build $old

  # --- Copy the seeded profile; the new build migrates the COPY. ---
  Write-Host "== copying seeded profile =="
  Copy-Item -Recurse -Force $seedProf $newProf
  # A fresh lock/port state for the copy.
  Remove-Item -Force "$newProf\parent.lock","$newProf\.parentlock","$newProf\lock" -ErrorAction SilentlyContinue

  # --- Phase 2: assert on the NEW build. ---
  Write-Host "== asserting on NEW build: $NewExe =="
  $new = Start-Build $NewExe $newProf
  node "$here\upgrade-check.mjs" --phase assert --out $OutDir --port $Port
  $assertExit = $LASTEXITCODE
  Start-Sleep 2
  Stop-Build $new

  Write-Host "== done -> $OutDir\summary.json =="
  exit $assertExit
}
finally {
  Stop-Build $old
  Stop-Build $new
  Remove-Item -Recurse -Force $seedProf -ErrorAction SilentlyContinue
  Remove-Item -Recurse -Force $newProf  -ErrorAction SilentlyContinue
}
