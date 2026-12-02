# Nexora Frontend Startup Script
Write-Host "=====================================" -ForegroundColor Magenta
Write-Host "  Nexora Frontend - React + Vite" -ForegroundColor Magenta
Write-Host "=====================================" -ForegroundColor Magenta

Set-Location "$PSScriptRoot\frontend"

# Check if node_modules exists
if (-not (Test-Path "node_modules")) {
    Write-Host "`n[1/2] Installing npm packages..." -ForegroundColor Yellow
    npm install
}

Write-Host "`n Starting Vite dev server on http://localhost:3000`n" -ForegroundColor Green
npm run dev
