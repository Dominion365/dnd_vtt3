@echo off
cd /d "%~dp0"
echo ===================================================
echo    DnD VTT - Production Server
echo ===================================================
echo This starts the game server for multiplayer.
echo Players can join via browser at the server URL.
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

:: Check if dist folder exists (frontend build)
if not exist "dist\index.html" (
    echo No frontend build found. Building now...
    call npm run build
    if errorlevel 1 (
        echo.
        echo ERROR: Build failed! Check for errors above.
        pause
        exit /b 1
    )
    echo Build complete!
    echo.
) else (
    echo Frontend build found in dist/
    echo To rebuild, run: npm run build
    echo.
)

echo Choose server mode:
echo   1. Local Network only (LAN)
echo   2. Online (Internet via Cloudflare tunnel)
echo.
set /p MODE="Enter choice (1 or 2): "

echo.
echo ===================================================
if "%MODE%"=="2" (
    echo Starting server with ONLINE mode...
    echo A public URL will be generated for remote players.
    echo ===================================================
    echo.
    node server/server.js --online
) else (
    echo Starting server in LOCAL mode...
    echo Players on your network can join at:
    echo   http://YOUR_IP:8080
    echo ===================================================
    echo.
    node server/server.js
)

pause