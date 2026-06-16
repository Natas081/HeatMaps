$ErrorActionPreference = "SilentlyContinue"

$root = Split-Path -Parent $MyInvocation.MyCommand.Path
$url = "http://127.0.0.1:5173/?view=dashboard"

$serverRunning = $false
try {
  Invoke-WebRequest -UseBasicParsing $url -TimeoutSec 2 | Out-Null
  $serverRunning = $true
} catch {
  $serverRunning = $false
}

if (-not $serverRunning) {
  $npm = (Get-Command npm.cmd).Source
  Start-Process -FilePath $npm -ArgumentList @("run", "dev", "--", "--port", "5173") -WorkingDirectory $root -WindowStyle Hidden
  Start-Sleep -Seconds 2
}

$chromePaths = @(
  "C:\Program Files\Google\Chrome\Application\chrome.exe",
  "C:\Program Files (x86)\Google\Chrome\Application\chrome.exe",
  "$env:LOCALAPPDATA\Google\Chrome\Application\chrome.exe"
)

$chrome = $chromePaths | Where-Object { Test-Path $_ } | Select-Object -First 1

if ($chrome) {
  Start-Process -FilePath $chrome -ArgumentList @("--new-window", $url)
} else {
  Start-Process $url
}

Write-Host "Dashboard aberto em $url"
