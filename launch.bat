@echo off
cd /d "%~dp0"
echo ===================================================
echo    DnD VTT - Development Mode
echo ===================================================
echo This launches the Vite dev server + WebSocket server.
echo Frontend: http://localhost:5173
echo Server:   ws://localhost:8080
echo ===================================================
echo.

:: Check if node_modules exists
if not exist "node_modules" (
    echo Installing main dependencies...
    call npm install
    echo.
)
if not exist "server\node_modules" (
    echo Installing server dependencies...
    cd server && call npm install && cd ..
    echo.
)

echo Starting dev server + WebSocket server...
start "D&D VTT Dev" cmd /k "npm run dev"
timeout /t 4 /nobreak >nul
start http://localhost:5173
echo.
echo Dev server started and browser opened!
echo Close the server window to stop.