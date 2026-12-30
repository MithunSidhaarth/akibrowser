<#
.SYNOPSIS
  Runtime check for the claim "Tara makes no network calls".

.DESCRIPTION
  Starts tara.exe (or attaches to a running one), watches every TCP connection and UDP
  endpoint owned by its process for N minutes, and prints PASS or FAIL.
  Optional -Block adds a temporary Windows Firewall rule that blocks ALL outbound traffic
  from tara.exe, so you can also confirm Tara still works with the network cut
  (needs an elevated PowerShell). The rule is always removed in the finally block.

  Not run by the author: this was written and syntax-checked only. Run it yourself on a
  Windows test machine with a real build, and use Tara normally while it watches
  (open it with Alt+Space, search, launch an app, switch layouts/looks, play music so
  Now playing is active, then leave it idle for a few minutes).

  What it can and cannot see:
   - It sees sockets owned by the tara.exe process (Get-NetTCPConnection / Get-NetUDPEndpoint).
   - It does NOT see traffic that Windows makes on Tara's behalf from another process,
     or a browser that Tara launches (a separate process, which is expected).
   - A 2-second sampling interval can miss a very short connection. The firewall block
     (-Block) plus the Windows Filtering Platform drop log (see NOTES) closes that gap.

.PARAMETER ExePath
  Full path to tara.exe. Required unless Tara is already running (then use -Attach).

.PARAMETER Minutes
  How long to watch. Default 10.

.PARAMETER Block
  Add a temporary outbound block rule for ExePath (requires admin).

.PARAMETER Attach
  Watch an already-running tara.exe instead of starting one.

.EXAMPLE
  .\tara-network-test.ps1 -ExePath "C:\Tara\tara.exe" -Minutes 10
  .\tara-network-test.ps1 -ExePath "C:\Tara\tara.exe" -Minutes 10 -Block   # elevated

.NOTES
  Extra evidence, optional:
   - TCPView (Sysinternals): filter on "tara", leave it open during the run.
   - Drop log for the block rule: `auditpol /set /subcategory:"Filtering Platform Connection" /failure:enable`,
     then look for Event ID 5157 mentioning tara.exe in the Security log. Turn it back off after.
  Record in your report: Windows build (winver), Tara commit/version, duration, what you did.
#>
[CmdletBinding()]
param(
    [string]$ExePath,
    [int]$Minutes = 10,
    [switch]$Block,
    [switch]$Attach
)

$ErrorActionPreference = 'Stop'
$ruleName = 'TARA-NETWORK-TEST (temporary)'
$started  = $null
$hits     = New-Object System.Collections.Generic.List[string]

function Test-Admin {
    $id = [Security.Principal.WindowsIdentity]::GetCurrent()
    (New-Object Security.Principal.WindowsPrincipal($id)).IsInRole([Security.Principal.WindowsBuiltInRole]::Administrator)
}

if (-not $Attach) {
    if (-not $ExePath -or -not (Test-Path -LiteralPath $ExePath)) { throw "Give -ExePath to an existing tara.exe, or use -Attach." }
    $ExePath = (Resolve-Path -LiteralPath $ExePath).Path
}
if ($Block -and -not (Test-Admin)) { throw "-Block needs an elevated (Run as administrator) PowerShell." }
if ($Block -and -not $ExePath) { throw "-Block needs -ExePath (the firewall rule is per program)." }

Write-Host ("Windows: " + [Environment]::OSVersion.VersionString + "  |  " + (Get-Date -Format s))
try {
    if ($Block) {
        New-NetFirewallRule -DisplayName $ruleName -Direction Outbound -Action Block -Program $ExePath -Profile Any | Out-Null
        Write-Host "Firewall: outbound traffic from $ExePath is BLOCKED for this run."
    }

    if ($Attach) {
        $procs = @(Get-Process -Name tara -ErrorAction SilentlyContinue)
        if ($procs.Count -eq 0) { throw "No running tara.exe to attach to." }
    } else {
        $started = Start-Process -FilePath $ExePath -PassThru
        Start-Sleep -Seconds 3
        $procs = @(Get-Process -Id $started.Id -ErrorAction SilentlyContinue)
        if ($procs.Count -eq 0) { throw "tara.exe exited right after start (crash?). Check %APPDATA%\Tara." }
    }
    $pids = @($procs | ForEach-Object { $_.Id })
    Write-Host ("Watching PID(s): " + ($pids -join ', ') + " for $Minutes minute(s). Use Tara normally now.")

    $end = (Get-Date).AddMinutes($Minutes)
    $seen = @{}
    while ((Get-Date) -lt $end) {
        $alive = @($pids | Where-Object { Get-Process -Id $_ -ErrorAction SilentlyContinue })
        if ($alive.Count -eq 0) { $hits.Add("PROCESS EXITED during the run (crash or quit): not a network result."); break }
        foreach ($p in $alive) {
            Get-NetTCPConnection -OwningProcess $p -ErrorAction SilentlyContinue | ForEach-Object {
                $k = "TCP $($_.State) $($_.LocalAddress):$($_.LocalPort) -> $($_.RemoteAddress):$($_.RemotePort)"
                if (-not $seen.ContainsKey($k)) { $seen[$k] = $true; $hits.Add($k) }
            }
            Get-NetUDPEndpoint -OwningProcess $p -ErrorAction SilentlyContinue | ForEach-Object {
                $k = "UDP $($_.LocalAddress):$($_.LocalPort)"
                if (-not $seen.ContainsKey($k)) { $seen[$k] = $true; $hits.Add($k) }
            }
        }
        Start-Sleep -Seconds 2
    }
}
finally {
    if ($started -and -not $started.HasExited) { try { $started.CloseMainWindow() | Out-Null; Start-Sleep 1; if (-not $started.HasExited) { $started.Kill() } } catch {} }
    if ($Block) { Get-NetFirewallRule -DisplayName $ruleName -ErrorAction SilentlyContinue | Remove-NetFirewallRule; Write-Host "Firewall rule removed." }
}

Write-Host ''
if ($hits.Count -eq 0) {
    Write-Host "PASS: no TCP connection or UDP endpoint was owned by tara.exe during the run." -ForegroundColor Green
    Write-Host "(Evidence level: sampled every 2 s from the process's own sockets. Add the TCPView screenshot and, with -Block, confirm Tara worked fully.)"
    exit 0
} else {
    Write-Host "FAIL or REVIEW: sockets or events seen:" -ForegroundColor Red
    $hits | ForEach-Object { Write-Host "  $_" }
    Write-Host "A local-only UDP endpoint (127.0.0.1) may be a framework detail; any remote address is a network call and must be explained."
    exit 1
}
