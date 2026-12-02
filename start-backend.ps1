# Nexora Backend Startup Script
Write-Host "=====================================" -ForegroundColor Cyan
Write-Host "  Nexora Backend - FastAPI Server" -ForegroundColor Cyan
Write-Host "=====================================" -ForegroundColor Cyan

Set-Location "$PSScriptRoot\backend"

# Create virtual environment if it doesn't exist
if (-not (Test-Path "venv")) {
    Write-Host "`n[1/3] Creating Python virtual environment..." -ForegroundColor Yellow
    python -m venv venv
}

# Activate venv
Write-Host "`n[2/3] Activating virtual environment..." -ForegroundColor Yellow
& ".\venv\Scripts\Activate.ps1"

# Install dependencies
Write-Host "`n[3/3] Installing dependencies..." -ForegroundColor Yellow
pip install -r requirements.txt --quiet

Write-Host "`n Starting FastAPI server on http://localhost:8000" -ForegroundColor Green
Write-Host " API docs available at http://localhost:8000/docs`n" -ForegroundColor Green

uvicorn main:app --reload --host 0.0.0.0 --port 8000
