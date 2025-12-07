@echo off
echo Starting Neon Strikers...
echo.
start "Neon Strikers Server" cmd /k "npm run dev"
timeout /t 3 /nobreak >nul
start http://localhost:5173
echo Server started and browser opened!
echo.
echo Close the server window to stop the game.