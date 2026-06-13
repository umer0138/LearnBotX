# 🚀 LearnBotX - Complete Setup & Run Guide

**Last Updated:** May 30, 2026  
**Project Status:** ✅ **FULLY OPERATIONAL**  
**Backend Platform:** Kaggle Notebook

---

## 📋 **Project Overview**

LearnBotX is an AI-powered learning platform with three integrated components:

1. **Frontend** - React + Vite (Port 8080)
2. **Backend** - Express.js (Port 5000)
3. **AI Model** - Qwen-Universal-Teacher in Kaggle Notebook (via ngrok tunnel)
4. **Database** - MongoDB (local)

---

## 🔧 **Prerequisites**

Before running the project, ensure you have:

- ✅ Node.js (v16+)
- ✅ npm (v7+)
- ✅ MongoDB running locally (port 27017)
- ✅ Git
- ✅ Kaggle Notebook with Qwen-Universal-Teacher model running
- ✅ ngrok tunnel active from Kaggle Notebook

📖 **Setup Kaggle Backend:** See [KAGGLE_BACKEND_SETUP.md](./KAGGLE_BACKEND_SETUP.md)

---

## 📍 **Current Configuration**

### **Flask Backend (Qwen Model in Kaggle Notebook)**
```
ngrok URL: https://untidy-carload-freebie.ngrok-free.dev (Replace with your Kaggle ngrok URL)
Endpoints:
  - POST /generate     → Generate quiz from PDF text
  - POST /check_promotion → Check answer and analyze progress
```

> **⚠️ Note:** Replace the ngrok URL with the one from your Kaggle Notebook. It changes each session.

### **Express Backend**
```
URL: http://localhost:5000
Database: MongoDB (localhost:27017)
```

### **Frontend**
```
URL: http://localhost:8080
```

---

## 🎯 **Quick Start - Run Everything (3 Steps)**

### **Step 1: Start MongoDB**
```powershell
# If MongoDB is installed and set up:
mongod

# OR if using MongoDB Atlas (cloud), ensure connection string is in server/.env
```

### **Step 2: Start Express Backend**
```powershell
cd server
npm start
# Expected output:
# ✅ MongoDB Connected: localhost
# 🤖 LearnBotX Server Running! 📍 http://localhost:5000
```

### **Step 3: Start Frontend (in a new terminal)**
```powershell
cd learn-bot-main
npx vite --host 0.0.0.0 --port 8080
# Expected output:
# VITE v4.5.14  ready in 600 ms
# ➜  Local:   http://localhost:8080/
```

### **Step 4: Open Browser**
Navigate to: **http://localhost:8080**

---

## 📌 **Important Files & Configuration**

### **.env Files**
```
learn-bot-main/.env
├─ VITE_FLASK_API_URL=https://untidy-carload-freebie.ngrok-free.dev
└─ VITE_API_BASE_URL=http://localhost:5000

server/.env
├─ FLASK_API_URL=https://untidy-carload-freebie.ngrok-free.dev
├─ MONGODB_URI=mongodb://localhost:27017/learnbot
├─ GEMINI_API_KEY=your_api_key
└─ PORT=5000
```

### **Key Files Modified for Qwen Integration**

1. **server/routes/quiz.js** - Quiz generation with Flask
   - Parses Qwen model output
   - Handles stringified JSON responses
   - Maps Flask field names to frontend format

2. **src/lib/api.ts** - Frontend API client
   - Communicates with Express backend
   - Passes difficulty and history to Qwen

3. **src/pages/Quiz.tsx** - Quiz component
   - Uploads PDF
   - Displays all questions from Qwen model
   - Handles answer submission

---

## 🔄 **Update ngrok URL (When ngrok tunnel changes)**

Kaggle Notebook ngrok URLs change each session. Update these 2 files:

```powershell
# File 1: server/.env
FLASK_API_URL=https://YOUR_NEW_KAGGLE_NGROK_URL

# File 2: learn-bot-main/.env
VITE_FLASK_API_URL=https://YOUR_NEW_KAGGLE_NGROK_URL
```

**Steps:**
1. Run Kaggle Flask app
2. Copy ngrok URL from output
3. Update `.env` files
4. Restart Express backend: `npm start` in `server/` folder
5. Restart React frontend: `npm run dev`

---

## 🔧 **Troubleshooting**

### **Issue: "No questions were generated"**
- **Check:** Is Flask backend running in Kaggle Notebook?
- **Check:** Is ngrok tunnel active?
- **Check:** Is the ngrok URL correct in `.env`?

### **Issue: "Failed to connect to backend"**
- **Check:** Is Express running on port 5000?
- **Check:** Is MongoDB running?

### **Issue: "Only Question 1 appears"**
- **Check:** Flask is returning valid JSON array
- **Check:** Browser console for errors (F12)

### **Issue: "ngrok browser warning"**
- Visit your ngrok URL in browser first to bypass security warning

---

## 📊 **Data Flow**

```
User uploads PDF in Browser
        ↓
Frontend sends PDF → Express Backend (localhost:5000)
        ↓
Express extracts text → Sends to Kaggle Flask (ngrok URL)
        ↓
Qwen model in Kaggle generates quiz → Flask returns JSON
        ↓
Express parses & normalizes → Sends to Frontend
        ↓
Frontend displays questions → User takes quiz
        ↓
Answer submitted → Kaggle Flask evaluates → Sends feedback
        ↓
Frontend displays results
```

---

## 🎮 **Using the Application**

### **Quiz Generation**
1. Go to **Quiz** page
2. Click **PDF Upload** or select topic
3. Choose difficulty (Easy/Medium/Hard)
4. Questions auto-generate from Qwen model
5. Select answers and submit

### **Chat**
- Ask questions about document content
- Uses Gemini AI for responses

### **Progress Tracking**
- View completed quizzes
- Track improvement over time

---

## 🛠️ **Development**

### **Install Dependencies**
```powershell
# Frontend
npm install

# Backend
cd server
npm install
```

### **Build for Production**
```powershell
npm run build
```

### **Check All Systems**
```powershell
# Test backend is running
curl http://localhost:5000

# Test MongoDB
mongosh

# Test Flask/Qwen (Replace with your Kaggle ngrok URL)
curl -H "ngrok-skip-browser-warning: true" https://your-kaggle-ngrok-url.ngrok-free.dev
```

---

## 📝 **Environment Variables Reference**

| Variable | Value | Purpose |
|----------|-------|---------|
| `FLASK_API_URL` | `https://your-kaggle-ngrok-url.ngrok-free.dev` | Kaggle Qwen model endpoint |
| `MONGODB_URI` | `mongodb://localhost:27017/learnbot` | Database connection |
| `GEMINI_API_KEY` | Your API key | Chat AI |
| `PORT` | `5000` | Express server port |
| `VITE_API_BASE_URL` | `http://localhost:5000` | Backend API URL |
| `VITE_FLASK_API_URL` | `https://your-kaggle-ngrok-url.ngrok-free.dev` | Frontend to Flask URL |

---

## ✅ **Verified Working**

- ✅ PDF upload and text extraction
- ✅ Quiz generation with Qwen model
- ✅ Multiple questions display
- ✅ Answer submission and grading
- ✅ Chat with document context
- ✅ Progress tracking
- ✅ MongoDB integration

---

## 📞 **Support**

If issues occur:

1. Check Express backend logs (terminal where Express is running)
2. Check browser console (F12 → Console tab)
3. Verify ngrok URL is active from Kaggle Notebook
4. Verify ngrok URL is correctly set in `.env` files
5. Restart servers: `taskkill /F /IM node.exe` then restart

**Kaggle Setup Issues?** See [KAGGLE_BACKEND_SETUP.md](./KAGGLE_BACKEND_SETUP.md)  
**Using Old Colab?** See [COLAB_DEPRECATED.md](./COLAB_DEPRECATED.md) for migration guide

---

## 🎉 **You're All Set!**

The project is fully configured and ready to use. All changes have been saved to git.

**Happy Learning! 🚀**
