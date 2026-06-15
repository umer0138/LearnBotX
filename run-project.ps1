#!/usr/bin/env pwsh
# LearnBotX - Universal Startup Script
# ONE COMMAND TO RUN EVERYTHING!
# Usage: .\run-project.ps1

Write-Host ""
Write-Host "╔════════════════════════════════════════╗" -ForegroundColor Cyan
Write-Host "║  🚀 LearnBotX - Complete Startup      ║" -ForegroundColor Cyan
Write-Host "╚════════════════════════════════════════╝" -ForegroundColor Cyan
Write-Host ""

# Colors
$colors = @{
    Success = "Green"
    Warning = "Yellow"
    Error = "Red"
    Info = "Cyan"
    Highlight = "Magenta"
}

# Check if running from correct directory
if (-not (Test-Path "package.json")) {
    Write-Host "❌ Please run this script from the LearnBotX project root directory" -ForegroundColor $colors.Error
    exit 1
}

Write-Host "📋 PRE-FLIGHT CHECKS" -ForegroundColor $colors.Info
Write-Host "═══════════════════════════════════════" -ForegroundColor $colors.Info
Write-Host ""

# Check Node.js
Write-Host "Checking Node.js..." -NoNewline
$nodeVersion = node --version 2>$null
if ($LASTEXITCODE -eq 0) {
    Write-Host " ✅ $nodeVersion" -ForegroundColor $colors.Success
} else {
    Write-Host " ❌ Node.js not found!" -ForegroundColor $colors.Error
    exit 1
}

# Check MongoDB
Write-Host "Checking MongoDB..." -NoNewline
try {
    $mongoCheck = mongosh --version 2>$null
    if ($LASTEXITCODE -eq 0) {
        Write-Host " ✅ MongoDB ready" -ForegroundColor $colors.Success
    } else {
        Write-Host " ⚠️  MongoDB CLI not found" -ForegroundColor $colors.Warning
    }
} catch {
    Write-Host " ⚠️  Checking manually..." -ForegroundColor $colors.Warning
}

# Check configuration
Write-Host "Checking configuration..." -NoNewline
$configFile = "project-config.json"

if (-not (Test-Path $configFile)) {
    Write-Host " ⚠️  Not configured" -ForegroundColor $colors.Warning
    Write-Host ""
    Write-Host "🔧 First time setup required!" -ForegroundColor $colors.Highlight
    Write-Host ""
    Write-Host "Would you like to run setup now? (y/n)" -ForegroundColor $colors.Info
    $setupResponse = Read-Host ""
    
    if ($setupResponse -eq 'y') {
        if (Test-Path "setup-config.ps1") {
            & .\setup-config.ps1
            if ($LASTEXITCODE -ne 0) {
                Write-Host "Setup cancelled. Please run setup-config.ps1 manually." -ForegroundColor $colors.Error
                exit 1
            }
        } else {
            Write-Host "⚠️  setup-config.ps1 not found" -ForegroundColor $colors.Warning
            exit 1
        }
    } else {
        Write-Host "Setup skipped. Using default configuration." -ForegroundColor $colors.Warning
    }
} else {
    Write-Host " ✅ Configuration found" -ForegroundColor $colors.Success
    $config = Get-Content $configFile | ConvertFrom-Json
    Write-Host "   ngrok URL: $($config.ngrokUrl)" -ForegroundColor $colors.Info
    Write-Host "   MongoDB: $($config.mongoUri)" -ForegroundColor $colors.Info
}

Write-Host ""
Write-Host "✅ All checks passed!" -ForegroundColor $colors.Success
Write-Host ""

# Load configuration
if (Test-Path $configFile) {
    $config = Get-Content $configFile | ConvertFrom-Json
    $ngrokUrl = $config.ngrokUrl
    $mongoUri = $config.mongoUri
} else {
    $ngrokUrl = "https://untidy-carload-freebie.ngrok-free.dev"
    $mongoUri = "mongodb://localhost:27017/learnbot"
}

# Update .env with latest config
Write-Host "🔄 UPDATING CONFIGURATION" -ForegroundColor $colors.Info
Write-Host "═════════════════════════════════════" -ForegroundColor $colors.Info
Write-Host ""

$envFile = ".env"
if (Test-Path $envFile) {
    $envContent = Get-Content $envFile -Raw
    $envContent = $envContent -replace 'VITE_FLASK_API_URL=.*', "VITE_FLASK_API_URL=$ngrokUrl"
    
    if ($envContent -match 'MONGODB_URI=') {
        $envContent = $envContent -replace 'MONGODB_URI=.*', "MONGODB_URI=$mongoUri"
    } else {
        $envContent += "`nMONGODB_URI=$mongoUri"
    }
    
    $envContent | Out-File -FilePath $envFile -Encoding UTF8 -Force
    Write-Host "✅ .env file updated" -ForegroundColor $colors.Success
}

# Update server .env if exists
$serverEnvFile = "server\.env"
if (Test-Path $serverEnvFile) {
    $serverEnv = Get-Content $serverEnvFile -Raw
    $serverEnv = $serverEnv -replace 'FLASK_API_URL=.*', "FLASK_API_URL=$ngrokUrl"
    $serverEnv = $serverEnv -replace 'MONGODB_URI=.*', "MONGODB_URI=$mongoUri"
    $serverEnv | Out-File -FilePath $serverEnvFile -Encoding UTF8 -Force
    Write-Host "✅ server/.env updated" -ForegroundColor $colors.Success
}

Write-Host ""
Write-Host "🚀 STARTING SERVICES" -ForegroundColor $colors.Info
Write-Host "═════════════════════════════════════" -ForegroundColor $colors.Info
Write-Host ""

# Install dependencies if needed
Write-Host "📦 Checking dependencies..." -NoNewline
if (-not (Test-Path "node_modules")) {
    Write-Host ""
    Write-Host "Installing npm packages..." -ForegroundColor $colors.Warning
    npm install
} else {
    Write-Host " ✅ Dependencies ready" -ForegroundColor $colors.Success
}

# Check server dependencies
if (Test-Path "server\package.json") {
    Write-Host "📦 Checking server dependencies..." -NoNewline
    if (-not (Test-Path "server\node_modules")) {
        Write-Host ""
        Write-Host "Installing server npm packages..." -ForegroundColor $colors.Warning
        Push-Location "server"
        npm install
        Pop-Location
    } else {
        Write-Host " ✅ Server dependencies ready" -ForegroundColor $colors.Success
    }
}

Write-Host ""
Write-Host "Starting Backend (Express)..." -ForegroundColor $colors.Highlight
Write-Host "Starting Frontend (Vite)..." -ForegroundColor $colors.Highlight
Write-Host ""

# Start backend and frontend in parallel
Write-Host "======================================" -ForegroundColor Cyan
Write-Host "LearnBotX Services Starting..." -ForegroundColor Cyan
Write-Host "======================================" -ForegroundColor Cyan
Write-Host ""

# Start backend in separate window
$backendScript = @"
cd "$PSScriptRoot"
cd server
npm start
"@
$backendScript | Out-File -FilePath "$PSScriptRoot\start-backend-temp.ps1" -Encoding UTF8

Start-Process powershell -ArgumentList "-NoExit -Command & '$PSScriptRoot\start-backend-temp.ps1'" `
    -WindowStyle Normal

Start-Sleep -Seconds 3

# Start frontend in separate window
$frontendScript = @"
cd "$PSScriptRoot"
npm run dev
"@
$frontendScript | Out-File -FilePath "$PSScriptRoot\start-frontend-temp.ps1" -Encoding UTF8

Start-Process powershell -ArgumentList "-NoExit -Command & '$PSScriptRoot\start-frontend-temp.ps1'" `
    -WindowStyle Normal

Write-Host "✅ Backend started (separate window)" -ForegroundColor $colors.Success
Write-Host "✅ Frontend started (separate window)" -ForegroundColor $colors.Success
Write-Host ""
Write-Host "═════════════════════════════════════════" -ForegroundColor Cyan
Write-Host "🎉 LearnBotX is running!" -ForegroundColor $colors.Success
Write-Host "═════════════════════════════════════════" -ForegroundColor Cyan
Write-Host ""
Write-Host "📱 Frontend: http://localhost:8080" -ForegroundColor $colors.Highlight
Write-Host "🔙 Backend:  http://localhost:5000" -ForegroundColor $colors.Highlight
Write-Host "🤖 Qwen API: $ngrokUrl" -ForegroundColor $colors.Highlight
Write-Host "💾 MongoDB: $mongoUri" -ForegroundColor $colors.Highlight
Write-Host ""
Write-Host "📋 Services are running in separate windows" -ForegroundColor $colors.Info
Write-Host "🔄 To restart: Close the windows and run this script again" -ForegroundColor $colors.Info
Write-Host "❌ To stop: Close all windows" -ForegroundColor $colors.Info
Write-Host ""

# Open browser
Write-Host "Opening browser..." -ForegroundColor $colors.Info
Start-Sleep -Seconds 2
Start-Process "http://localhost:8080"

Write-Host ""
Write-Host "Press any key to close this window..." -ForegroundColor $colors.Info
$null = $Host.UI.RawUI.ReadKey("NoEcho,IncludeKeyDown")
