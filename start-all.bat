mongodb+srv://umer:umer123@cluster0.2jetsmz.mongodb.net/learnbotx?retryWrites=true&w=majority&appName=Cluster0@echo off
echo.
echo ===================================================
echo     LearnBotX - Full Application Startup
echo ===================================================
echo.

echo Starting Backend Server...
start "LearnBotX Backend" cmd /k "%~dp0start-backend.bat"

timeout /t 3 >nul

echo Starting Frontend...
start "LearnBotX Frontend" cmd /k "cd /d %~dp0 && npm run dev"

echo.
echo ===================================================
echo  Both servers are starting!
echo  Backend:  http://localhost:5000
echo  Frontend: http://localhost:5173 (check terminal)
echo ===================================================
echo.
echo Close this window when you're done.
pause
