# 🚀 LearnBotX - Quick Start Guide

## ONE COMMAND TO RUN EVERYTHING

### First Time Setup (Run Once)

```powershell
.\setup-config.ps1
```

This will:
1. ✅ Ask for your ngrok URL from Kaggle Notebook
2. ✅ Ask for MongoDB connection (local or Atlas)
3. ✅ Update all configuration files automatically
4. ✅ Save configuration for future use

---

### Start The Project (Every Time)

```powershell
.\run-project.ps1
```

OR simply double-click:
```
run-project.bat
```

This will automatically:
- 🔍 Check all prerequisites (Node.js, MongoDB)
- 🔄 Update ngrok URL from saved configuration
- 🔄 Update MongoDB URI from saved configuration
- 📦 Install dependencies if needed
- 🚀 Start Backend (Express on port 5000)
- 🚀 Start Frontend (Vite on port 8080)
- 🌐 Open browser to http://localhost:8080

---

## Configuration Files

### `project-config.json` (Your Settings)
Stores your persistent configuration:
```json
{
  "ngrokUrl": "https://your-ngrok-url.ngrok-free.dev",
  "mongoUri": "mongodb://localhost:27017/learnbot"
}
```

Edit manually if needed:
```powershell
notepad project-config.json
```

---

## Getting Your ngrok URL

1. Open your **Kaggle Notebook Flask Server**
2. Look for ngrok output (example):
   ```
   https://abc-123-xyz.ngrok-free.dev
   ```
3. Copy the URL (without /api)
4. Run setup script OR update `project-config.json`

---

## Setting Up MongoDB

### Option 1: Local MongoDB (Default)
```
mongodb://localhost:27017/learnbot
```
Requires MongoDB installed locally.

### Option 2: MongoDB Atlas Cloud
1. Go to https://cloud.mongodb.com
2. Create cluster
3. Click Connect → Drivers → Node.js
4. Copy connection string
5. Use in setup script

---

## Troubleshooting

### "Backend not connecting"
- Check `.env` file has correct ngrok URL
- Make sure Kaggle Flask server is running
- Run setup script again to update URL

### "MongoDB connection failed"
- For local: Ensure MongoDB service is running
- For Atlas: Verify connection string is correct
- Check firewall/network settings

### "Port already in use"
Kill existing processes:
```powershell
# Kill port 5000 (backend)
netstat -ano | findstr :5000
taskkill /PID <PID> /F

# Kill port 8080 (frontend)
netstat -ano | findstr :8080
taskkill /PID <PID> /F
```

---

## File Structure

```
learn-bot-main/
├── run-project.ps1          ← PowerShell startup script (MAIN)
├── run-project.bat          ← Batch file shortcut (MAIN)
├── setup-config.ps1         ← Configuration wizard (ONE-TIME)
├── project-config.json      ← Your saved settings
├── .env                      ← Frontend config (auto-updated)
├── server/
│   └── .env                  ← Backend config (auto-updated)
├── src/
└── ...
```

---

## Quick Reference

| Command | Purpose |
|---------|---------|
| `.\setup-config.ps1` | Configure ngrok & MongoDB (first time only) |
| `.\run-project.ps1` | Start everything (every time) |
| `run-project.bat` | Click to start (double-click icon) |
| `notepad project-config.json` | Manually edit configuration |

---

## What Gets Updated Automatically

Every time you run `run-project.ps1`:
- ✅ `.env` - ngrok URL for frontend
- ✅ `server/.env` - ngrok URL & MongoDB URI for backend
- ✅ All dependencies checked/installed
- ✅ Backend & frontend started in separate windows
- ✅ Browser opened to localhost:8080

---

## Service Endpoints

After startup, your services are available at:

| Service | URL |
|---------|-----|
| Frontend (React) | http://localhost:8080 |
| Backend (Express) | http://localhost:5000 |
| API | http://localhost:5000/api |
| Qwen (Flask) | https://your-ngrok-url.ngrok-free.dev |
| MongoDB | mongodb://localhost:27017/learnbot |

---

## Environment Variables

### Frontend (.env)
```
VITE_API_URL=http://localhost:5000/api
VITE_FLASK_API_URL=https://your-ngrok-url.ngrok-free.dev
```

### Backend (server/.env)
```
FLASK_API_URL=https://your-ngrok-url.ngrok-free.dev
MONGODB_URI=mongodb://localhost:27017/learnbot
```

---

## Advanced: Manual Configuration

If you prefer not to use the setup wizard:

1. **Edit `project-config.json`:**
   ```json
   {
     "ngrokUrl": "YOUR_NGROK_URL",
     "mongoUri": "YOUR_MONGO_URI"
   }
   ```

2. **Edit `.env`:**
   ```
   VITE_FLASK_API_URL=YOUR_NGROK_URL
   ```

3. **Edit `server/.env`:**
   ```
   FLASK_API_URL=YOUR_NGROK_URL
   MONGODB_URI=YOUR_MONGO_URI
   ```

4. **Run:**
   ```powershell
   .\run-project.ps1
   ```

---

## Next Time You Open Project

Just run:
```powershell
.\run-project.ps1
```

It will:
- Load your saved config from `project-config.json`
- Update all URLs automatically
- Start both backend and frontend
- Open your browser

**That's it! One command, everything works.** ✨

---

## Support

If something doesn't work:
1. Check the error messages in the terminal windows
2. Run `setup-config.ps1` to reconfigure
3. Verify ngrok URL is current
4. Make sure MongoDB is running
5. Check firewall/antivirus blocking ports

---

**Happy Learning! 🚀**
