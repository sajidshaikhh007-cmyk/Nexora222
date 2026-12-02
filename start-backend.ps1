# Nexora Backend Startup Script
Write-Host "=====================================" -ForegroundColor Cyan
Write-Host "  Nexora Backend - FastAPI Server" -ForegroundColor Cyan
Write-Host "=====================================" -ForegroundColor Cyan

Set-Location "$PSScriptRoot\backend"

$PythonExe = "$env:LOCALAPPDATA\Programs\Python\Python310\python.exe"
if (-not (Test-Path $PythonExe)) {
    $PythonExe = "python"
}

# Create virtual environment if it doesn't exist
if (-not (Test-Path "venv\Scripts\python.exe")) {
    Write-Host "`n[1/2] Creating Python virtual environment..." -ForegroundColor Yellow
    & $PythonExe -m venv venv
}

# Install dependencies if uvicorn is missing
if (-not (Test-Path "venv\Scripts\uvicorn.exe")) {
    Write-Host "`n[2/2] Installing dependencies..." -ForegroundColor Yellow
    & ".\venv\Scripts\python.exe" -m pip install -r requirements.txt --quiet
}

Write-Host "`nStarting FastAPI server on http://localhost:8000" -ForegroundColor Green
Write-Host "API docs available at http://localhost:8000/docs`n" -ForegroundColor Green

& ".\venv\Scripts\uvicorn.exe" main:app --reload --host 0.0.0.0 --port 8000
