$ErrorActionPreference = "Stop"
$RootDir = Split-Path -Parent $MyInvocation.MyCommand.Path

Write-Host "[Pitchside] Backend hazırlanıyor..." -ForegroundColor Green
Set-Location "$RootDir\backend"
if (-not (Test-Path ".venv")) {
    python -m venv .venv
}
& ".\.venv\Scripts\pip.exe" install -q -r requirements.txt

Write-Host "[Pitchside] FastAPI arka planda başlatılıyor (http://localhost:8000)..." -ForegroundColor Green
$backendProc = Start-Process -FilePath ".\.venv\Scripts\uvicorn.exe" `
    -ArgumentList "app.main:app --host 127.0.0.1 --port 8000 --reload" `
    -PassThru

try {
    Write-Host "[Pitchside] Frontend kontrol ediliyor..." -ForegroundColor Green
    Set-Location "$RootDir\frontend"
    if (-not (Test-Path "node_modules")) {
        npm install
    }
    $env:NEXT_PUBLIC_API_URL = "http://localhost:8000"
    Write-Host "[Pitchside] Next.js başlatılıyor (http://localhost:3000)..." -ForegroundColor Green
    npm run dev
}
finally {
    Write-Host "[Pitchside] Backend kapatılıyor..." -ForegroundColor Yellow
    if ($backendProc -and -not $backendProc.HasExited) {
        Stop-Process -Id $backendProc.Id -Force
    }
}
