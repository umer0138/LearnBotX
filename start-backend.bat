@echo off
echo.
echo ===================================================
echo     LearnBotX - Backend Server Startup
echo ===================================================
echo.

cd /d "%~dp0server"

echo [1/3] Checking dependencies...
if not exist "node_modules\" (
    echo Installing dependencies...
    call npm install
) else (
    echo Dependencies already installed!
)

echo.
echo [2/3] Checking environment variables...
if not exist ".env" (
    echo WARNING: .env file not found!
    echo Please create .env file from .env.example
    pause
    exit /b 1
)

echo Environment variables found!
echo.
echo [3/3] Starting server...
echo.
echo ===================================================
echo  Server will start at: http://localhost:5000
echo ===================================================
echo.
echo IMPORTANT: Make sure you have:
echo  1. Whitelisted your IP in MongoDB Atlas
echo  2. Valid Gemini API key (or use fallback responses)
echo.
echo Press Ctrl+C to stop the server
echo ===================================================
echo.

call npm start
