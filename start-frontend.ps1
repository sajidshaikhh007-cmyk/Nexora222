# Nexora Frontend Startup Script
Write-Host "=====================================" -ForegroundColor Magenta
Write-Host "  Nexora Frontend - React + Vite" -ForegroundColor Magenta
Write-Host "=====================================" -ForegroundColor Magenta

$NodeDir = "$env:LOCALAPPDATA\Programs\nodejs"
if (Test-Path $NodeDir) {
    $env:Path = "$NodeDir;$env:Path"
}

Set-Location "$PSScriptRoot\frontend"

# Check if node_modules exists
if (-not (Test-Path "node_modules")) {
    Write-Host "`n[1/2] Installing npm packages..." -ForegroundColor Yellow
    npm.cmd install
}

Write-Host "`nStarting Vite dev server on http://localhost:3000`n" -ForegroundColor Green
npm.cmd run dev -- --host 0.0.0.0 --port 3000
