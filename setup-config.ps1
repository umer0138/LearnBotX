# LearnBotX Setup Configuration Script
# This script helps you configure ngrok URL and MongoDB connection
# Run this ONCE when you set up the project

Write-Host "================================" -ForegroundColor Cyan
Write-Host "  LearnBotX Setup Configuration" -ForegroundColor Cyan
Write-Host "================================" -ForegroundColor Cyan
Write-Host ""

# Check if config file exists
$configFile = "$PSScriptRoot\project-config.json"

if (Test-Path $configFile) {
    Write-Host "Existing configuration found. Do you want to update it?" -ForegroundColor Yellow
    $response = Read-Host "Press 'y' to update or any key to skip"
    if ($response -ne 'y') {
        Write-Host "Using existing configuration." -ForegroundColor Green
        exit 0
    }
}

Write-Host ""
Write-Host "📝 STEP 1: Configure ngrok URL" -ForegroundColor Cyan
Write-Host "================================" -ForegroundColor Cyan
Write-Host ""
Write-Host "1. Go to your Kaggle Notebook Flask server" -ForegroundColor White
Write-Host "2. Find the ngrok URL (looks like: https://xxx-xxx.ngrok-free.dev)" -ForegroundColor White
Write-Host "3. Copy the URL (without /api or trailing slash)" -ForegroundColor White
Write-Host ""

$ngrokUrl = Read-Host "Enter your ngrok URL"

if ([string]::IsNullOrWhiteSpace($ngrokUrl)) {
    Write-Host "❌ ngrok URL is required!" -ForegroundColor Red
    exit 1
}

# Validate ngrok URL format
if (-not ($ngrokUrl -match "https?://.*ngrok")) {
    Write-Host "⚠️  WARNING: This doesn't look like a valid ngrok URL" -ForegroundColor Yellow
    $confirm = Read-Host "Continue anyway? (y/n)"
    if ($confirm -ne 'y') {
        exit 1
    }
}

$ngrokUrl = $ngrokUrl.TrimEnd('/')

Write-Host "✅ ngrok URL set: $ngrokUrl" -ForegroundColor Green
Write-Host ""

Write-Host "📝 STEP 2: Configure MongoDB" -ForegroundColor Cyan
Write-Host "================================" -ForegroundColor Cyan
Write-Host ""
Write-Host "MongoDB Connection Options:" -ForegroundColor White
Write-Host "1. Local (localhost:27017) - Default" -ForegroundColor White
Write-Host "2. MongoDB Atlas Cloud - Enter connection string" -ForegroundColor White
Write-Host ""

$mongoChoice = Read-Host "Select option (1 or 2)"

if ($mongoChoice -eq '2') {
    Write-Host ""
    Write-Host "Get your MongoDB Atlas connection string:" -ForegroundColor White
    Write-Host "1. Go to https://cloud.mongodb.com" -ForegroundColor White
    Write-Host "2. Select your cluster" -ForegroundColor White
    Write-Host "3. Click 'Connect' > 'Drivers' > 'Node.js'" -ForegroundColor White
    Write-Host "4. Copy the connection string" -ForegroundColor White
    Write-Host ""
    
    $mongoUri = Read-Host "Enter MongoDB Atlas connection string"
    
    if ([string]::IsNullOrWhiteSpace($mongoUri)) {
        Write-Host "Using default local MongoDB" -ForegroundColor Yellow
        $mongoUri = "mongodb://localhost:27017/learnbot"
    }
} else {
    $mongoUri = "mongodb://localhost:27017/learnbot"
}

Write-Host "✅ MongoDB configured: $mongoUri" -ForegroundColor Green
Write-Host ""

# Create config object
$config = @{
    ngrokUrl = $ngrokUrl
    mongoUri = $mongoUri
    configuredAt = Get-Date -Format "yyyy-MM-dd HH:mm:ss"
    version = "1.0"
} | ConvertTo-Json

# Save config
$config | Out-File -FilePath $configFile -Encoding UTF8 -Force
Write-Host "✅ Configuration saved to project-config.json" -ForegroundColor Green
Write-Host ""

# Update .env file
Write-Host "📝 STEP 3: Updating .env file" -ForegroundColor Cyan
Write-Host "================================" -ForegroundColor Cyan
Write-Host ""

$envFile = "$PSScriptRoot\.env"

if (Test-Path $envFile) {
    $envContent = Get-Content $envFile -Raw
    
    # Update ngrok URL
    $envContent = $envContent -replace 'VITE_FLASK_API_URL=.*', "VITE_FLASK_API_URL=$ngrokUrl"
    
    # Update MongoDB URI if in .env (backend might use it)
    if ($envContent -match 'MONGODB_URI=') {
        $envContent = $envContent -replace 'MONGODB_URI=.*', "MONGODB_URI=$mongoUri"
    } else {
        $envContent += "`nMONGODB_URI=$mongoUri"
    }
    
    $envContent | Out-File -FilePath $envFile -Encoding UTF8 -Force
    Write-Host "✅ .env file updated with ngrok URL and MongoDB URI" -ForegroundColor Green
} else {
    Write-Host "⚠️  .env file not found, creating new one..." -ForegroundColor Yellow
    $envTemplate = @"
VITE_API_URL=http://localhost:5000/api
VITE_FLASK_API_URL=$ngrokUrl
MONGODB_URI=$mongoUri
"@
    $envTemplate | Out-File -FilePath $envFile -Encoding UTF8 -Force
    Write-Host "✅ .env file created" -ForegroundColor Green
}

Write-Host ""
Write-Host "✨ Setup Complete! ✨" -ForegroundColor Green
Write-Host ""
Write-Host "Next steps:" -ForegroundColor Cyan
Write-Host "1. Make sure MongoDB is running" -ForegroundColor White
Write-Host "2. Make sure your Kaggle Flask server is running (check ngrok URL)" -ForegroundColor White
Write-Host "3. Run: .\run-project.ps1" -ForegroundColor Yellow
Write-Host ""
Write-Host "To update configuration later, run this script again." -ForegroundColor White
Write-Host ""

Read-Host "Press Enter to close this window"
