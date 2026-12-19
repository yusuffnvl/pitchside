@echo off
start "Pitchside Backend" cmd /k "cd /d C:\Users\abuze\Downloads\pitchside\backend && .venv\Scripts\uvicorn.exe app.main:app --host 127.0.0.1 --port 8000"
start "Pitchside Frontend" cmd /k "cd /d C:\Users\abuze\Downloads\pitchside\frontend && npm.cmd run dev"
timeout /t 4 >nul
start "" "http://localhost:3000"
