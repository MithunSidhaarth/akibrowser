<#
.SYNOPSIS
  Extract an Aki installer .exe to a throwaway folder and print the path to
  core\aki.exe, so QA can run smoke.mjs / rail-check.mjs against a build on
  verification day.

.DESCRIPTION
  The installer is a 7-Zip self-extracting stub, so 7-Zip can READ it without
  executing it. This script:
    - never RUNS the installer (no install, no registry, no shortcuts);
    - never writes to the real install location (C:\Program Files\AkiBrowser) —
      it refuses if the output dir is there or under it;
    - warns when free disk is under 1 GB (the extracted build is ~430 MB).

.PARAMETER Installer
  Path to the installer .exe (e.g. the CI artifact).

.PARAMETER OutDir
  A throwaway folder to extract into. Created if missing.

.EXAMPLE
  .\extract-installer.ps1 -Installer .\aki-setup.exe -OutDir C:\aki-qa\build
  node tools\aki\qa\smoke.mjs --out aki-smoke   # using the printed aki.exe
#>
[CmdletBinding()]
param(
  [Parameter(Mandatory = $true)][string]$Installer,
  [Parameter(Mandatory = $true)][string]$OutDir
)

$ErrorActionPreference = 'Stop'

$SevenZip     = 'C:\Program Files\7-Zip\7z.exe'
$Protected    = 'C:\Program Files\AkiBrowser'
$MinFreeBytes = 1GB

# --- checks ---------------------------------------------------------------
if (-not (Test-Path -LiteralPath $Installer -PathType Leaf)) {
  throw "Installer not found: $Installer"
}
if (-not (Test-Path -LiteralPath $SevenZip -PathType Leaf)) {
  throw "7-Zip not found at $SevenZip. Install 7-Zip, or edit `$SevenZip in this script."
}
$resolvedInstaller = (Resolve-Path -LiteralPath $Installer).Path

# Refuse to write into (or under) the real install location.
$fullOut       = [System.IO.Path]::GetFullPath($OutDir).TrimEnd('\')
$protectedFull = [System.IO.Path]::GetFullPath($Protected).TrimEnd('\')
if ($fullOut -ieq $protectedFull -or
    $fullOut.StartsWith($protectedFull + '\', [System.StringComparison]::OrdinalIgnoreCase)) {
  throw "Refusing to extract into the real install location ($Protected). Choose a throwaway folder."
}

New-Item -ItemType Directory -Force -Path $fullOut | Out-Null

# Warn on low disk (the extracted build is ~430 MB).
try {
  $drive = New-Object System.IO.DriveInfo ([System.IO.Path]::GetPathRoot($fullOut))
  if ($drive.AvailableFreeSpace -lt $MinFreeBytes) {
    $freeMB = [math]::Round($drive.AvailableFreeSpace / 1MB)
    Write-Warning "Only $freeMB MB free on $($drive.Name) - the extracted build is ~430 MB. Free up space first."
  }
} catch {
  Write-Warning "Could not check free disk space: $($_.Exception.Message)"
}

# --- extract (reads the stub, does NOT run it) ----------------------------
Write-Host "Extracting $resolvedInstaller"
Write-Host "       to $fullOut"
& $SevenZip x $resolvedInstaller "-o$fullOut" -y | Out-Null
if ($LASTEXITCODE -ne 0) {
  throw "7-Zip failed (exit $LASTEXITCODE). Is this a 7-Zip/SFX installer?"
}

# --- find core\aki.exe ----------------------------------------------------
$all = Get-ChildItem -LiteralPath $fullOut -Recurse -Filter 'aki.exe' -File -ErrorAction SilentlyContinue
$aki = $all | Where-Object { $_.DirectoryName -match '(^|\\)core$' } | Select-Object -First 1
if (-not $aki) { $aki = $all | Select-Object -First 1 }
if (-not $aki) {
  throw "Extracted, but no aki.exe found under $fullOut. Check the installer contents."
}

Write-Host ""
Write-Host "aki.exe: $($aki.FullName)"
Write-Host "Launch it headless for QA with MOZ_REMOTE_ALLOW_SYSTEM_ACCESS=1 and"
Write-Host "-marionette -no-remote -profile <empty dir>, then run smoke.mjs (see README.md)."
