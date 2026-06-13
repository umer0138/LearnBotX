# ============================================
#  LearnBotX - PowerShell Startup Script
#  Complete startup with all services
# ============================================

Write-Host ""
Write-Host "======================================" -ForegroundColor Cyan
Write-Host "   🚀 LearnBotX - Starting Services" -ForegroundColor Cyan
Write-Host "======================================" -ForegroundColor Cyan
Write-Host ""

# Check if processes are already running
Write-Host "[1/3] Checking for running services..." -ForegroundColor Yellow
$nodeProcs = Get-Process node -ErrorAction SilentlyContinue
if ($nodeProcs) {
    Write-Host "⚠️  Node processes found. Stopping them..." -ForegroundColor Yellow
    taskkill /F /IM node.exe 2>$null | Out-Null
    Start-Sleep -Seconds 2
}

# Start Backend
Write-Host "[2/3] Starting Express Backend (Port 5000)..." -ForegroundColor Green
Start-Process powershell -ArgumentList "-NoExit", "-Command", "cd 'c:\Users\umars\Downloads\learn-bot-updated\learn-bot-main\server'; npm start" -WindowStyle Normal
Start-Sleep -Seconds 4

# Start Frontend
Write-Host "[3/3] Starting Vite Frontend (Port 8080)..." -ForegroundColor Green
Start-Process powershell -ArgumentList "-NoExit", "-Command", "cd 'c:\Users\umars\Downloads\learn-bot-updated\learn-bot-main'; npx vite --host 0.0.0.0 --port 8080" -WindowStyle Normal
Start-Sleep -Seconds 4

# Open browser
Write-Host ""
Write-Host "✓ Opening browser..." -ForegroundColor Green
Start-Sleep -Seconds 2
Start-Process "http://localhost:8080"

# Display status
Write-Host ""
Write-Host "======================================" -ForegroundColor Cyan
Write-Host "✅ All services started!" -ForegroundColor Green
Write-Host "======================================" -ForegroundColor Cyan
Write-Host ""
Write-Host "📍 Frontend:    http://localhost:8080" -ForegroundColor Yellow
Write-Host "📍 Backend:     http://localhost:5000" -ForegroundColor Yellow
Write-Host "📍 Qwen API:    Check .env for FLASK_API_URL (from Kaggle Notebook)" -ForegroundColor Yellow
Write-Host ""
Write-Host "✅ Ready to use!" -ForegroundColor Green
Write-Host ""
