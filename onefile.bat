@echo off
setlocal EnableExtensions
title Skillvantage launcher
cd /d "%~dp0"

rem ==============================================================
rem  Skillvantage - one-click start
rem    onefile.bat          start backend + frontend, open browser
rem    onefile.bat reset    also restore the fresh demo data first
rem  Set SV_UNATTENDED=1 to skip opening the browser and the pause.
rem ==============================================================

echo.
echo   Skillvantage - Exchange skills. Gain an advantage.
echo   --------------------------------------------------
echo.

rem --- 1. Node.js -----------------------------------------------
where node >nul 2>nul
if errorlevel 1 (
  echo [X] Node.js is not installed. Install Node 20+ from https://nodejs.org and run this again.
  goto :fail
)
for /f "delims=" %%v in ('node -v') do echo [OK] Node.js %%v

rem --- 2. Dependencies (first run only) --------------------------
if not exist "backend\node_modules" (
  echo [..] Installing backend dependencies...
  pushd backend
  call npm install --no-audit --no-fund
  if errorlevel 1 ( popd & echo [X] Backend install failed. & goto :fail )
  popd
)
if not exist "frontend\node_modules" (
  echo [..] Installing frontend dependencies...
  pushd frontend
  call npm install --no-audit --no-fund
  if errorlevel 1 ( popd & echo [X] Frontend install failed. & goto :fail )
  popd
)
echo [OK] Dependencies installed

rem --- 3. Backend .env -------------------------------------------
if not exist "backend\.env" (
  copy /y "backend\.env.example" "backend\.env" >nul
  echo [!!] Created backend\.env - add your OPENROUTER_API_KEY there for AI features.
  echo      The app still works without it; AI features use smart fallbacks.
) else (
  echo [OK] backend\.env found
)

rem --- 4. Free ports 5000 / 5173 (only if held by Node) ----------
for %%p in (5000 5173) do (
  powershell -NoProfile -Command "$c = Get-NetTCPConnection -LocalPort %%p -State Listen -ErrorAction SilentlyContinue | Select-Object -First 1; if ($c) { $pr = Get-Process -Id $c.OwningProcess -ErrorAction SilentlyContinue; if ($pr -and $pr.ProcessName -eq 'node') { Stop-Process -Id $pr.Id -Force; Write-Host '[OK] Stopped old server on port %%p' } else { Write-Host '[!!] Port %%p is used by another program:' $pr.ProcessName } }"
)

rem --- 5. Optional demo reset ------------------------------------
if /i "%~1"=="reset" (
  echo [..] Restoring fresh demo data...
  pushd backend
  call npm run seed --silent
  popd
)

rem --- 6. Start servers in their own windows ---------------------
echo [..] Starting backend  on http://localhost:5000
start "Skillvantage API (port 5000)" /d "%~dp0backend" cmd /k "npm start"
echo [..] Starting frontend on http://localhost:5173
start "Skillvantage Web (port 5173)" /d "%~dp0frontend" cmd /k "npm run dev"

rem --- 7. Wait until both respond --------------------------------
echo [..] Waiting for servers to come online...
powershell -NoProfile -Command "$urls = 'http://localhost:5000/api/health','http://localhost:5173/'; foreach ($u in $urls) { $ok = $false; for ($i = 0; $i -lt 60 -and -not $ok; $i++) { try { Invoke-WebRequest -Uri $u -UseBasicParsing -TimeoutSec 2 | Out-Null; $ok = $true } catch { Start-Sleep -Seconds 1 } }; if (-not $ok) { Write-Host ('[X] No response from ' + $u); exit 1 } }; exit 0"
if errorlevel 1 (
  echo [X] A server did not start. Check the two server windows for errors.
  goto :fail
)

echo [OK] Backend  online: http://localhost:5000/api/health
echo [OK] Frontend online: http://localhost:5173
echo.
echo   Demo accounts: Login page - "Continue as Ayesha" / "Continue as Hamza"
echo   To stop: close the two server windows.
echo.

if not "%SV_UNATTENDED%"=="1" (
  start "" "http://localhost:5173"
  pause
)
exit /b 0

:fail
echo.
if not "%SV_UNATTENDED%"=="1" pause
exit /b 1
