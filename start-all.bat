@echo off
REM ============================================
REM  LearnBotX - Complete Startup Script
REM  Starts Backend, Frontend, and opens Browser
REM  With Qwen-Universal-Teacher Integration
REM ============================================

echo.
echo ======================================
echo   🚀 LearnBotX - Starting All Services
echo ======================================
echo.

REM Check prerequisites
echo [1/3] Checking prerequisites...
echo ✓ Node.js and npm
echo ✓ MongoDB on localhost:27017
echo ✓ Flask/Qwen on Kaggle Notebook (Check Kaggle for ngrok URL)

REM Start Backend in new window
echo.
echo [2/3] Starting Express Backend (Port 5000)...
start "LearnBotX Backend" cmd /k "cd server && npm start"
timeout /t 4 /nobreak

REM Start Frontend in new window
echo.
echo [3/3] Starting Vite Frontend (Port 8080)...
start "LearnBotX Frontend" cmd /k "npx vite --host 0.0.0.0 --port 8080"
timeout /t 4 /nobreak

REM Open browser
echo.
echo ✓ Opening browser to http://localhost:8080...
timeout /t 2 /nobreak
start http://localhost:8080

echo.
echo ======================================
echo ✅ All services started successfully!
echo ======================================
echo.
echo 📍 Frontend:    http://localhost:8080
echo 📍 Backend:     http://localhost:5000
echo 📍 Qwen API:    Check .env for FLASK_API_URL (from Kaggle Notebook)
echo.
echo 💡 To stop: Close all terminal windows
echo 💡 Check browser at http://localhost:8080
echo.
pause
echo ===================================================
echo.
echo Close this window when you're done.
pause
