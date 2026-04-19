# Quiz Generation Troubleshooting Guide

## Problem: "Failed to generate the quiz" Error

This guide helps you diagnose and fix quiz generation issues.

---

## Common Issues & Solutions

### Issue 1: Flask Backend Not Responding ⚠️
**Error Message:** `AI Council failed, falling back to Gemini...` in server logs

**Root Causes:**
- Flask server is not running on the ngrok URL
- ngrok URL in `.env` is incorrect or expired
- Firewall blocking ngrok connection

**Solutions:**
1. **Verify Flask is running:**
   ```bash
   # Check if Flask backend is accessible
   curl -H "ngrok-skip-browser-warning: true" https://untried-unexpectingly-evelia.ngrok-free.dev
   ```

2. **Check ngrok URL in server/.env:**
   ```
   FLASK_API_URL=https://untried-unexpectingly-evelia.ngrok-free.dev
   ```
   - Make sure there's NO trailing slash
   - Verify the URL is correct (ngrok URLs change each tunnel restart)

3. **Restart ngrok if expired:**
   - ngrok URLs are temporary
   - If Flask endpoint won't respond, restart the Flask server with ngrok
   - Update the URL in `.env`

---

### Issue 2: Gemini API Quota Exceeded 🚫
**Error Message:** `[429 Too Many Requests] You exceeded your current quota`

**Root Cause:**
- Free tier Gemini API limit exhausted
- System made too many API calls

**Solutions:**

#### Option A: Use Fallback Questions (Recommended for now)
The system now automatically falls back to demo questions when Gemini quota is exceeded:
```
✅ System will show: "Quiz generated from fallback questions"
✅ Users can still take quizzes
⚠️ Questions are generic, not PDF-specific
```

#### Option B: Upgrade Gemini API
1. Go to [Google AI Studio](https://aistudio.google.com/app/apikey)
2. Create a paid billing account
3. Update `GEMINI_API_KEY` in `server/.env` to a key with a paid plan

#### Option C: Wait for Rate Limit Reset
- Free tier resets after a certain period (usually 1 minute)
- Current limit: 60 requests per minute
- Wait ~26 seconds as shown in error message

---

### Issue 3: Invalid PDF or Empty Content 📄
**Error Message:** `The PDF document appears to be empty or too short to generate a quiz`

**Solutions:**
1. **Use a valid PDF:**
   - Ensure PDF is not corrupted
   - Try a different PDF file
   - Minimum 50 characters of extractable text required

2. **Check PDF content:**
   - Scanned images may not have extractable text
   - Use a text-based PDF, not image-based

---

### Issue 4: Backend Server Not Running 🖥️
**Error Message:** `Backend server is not responding`

**Solutions:**
```bash
# Check if backend is running on port 5000
netstat -ano | findstr :5000

# If not running, start it:
cd server
npm start
```

**Verify:**
- Server should log: `🤖 LearnBotX Server Running! 📍 http://localhost:5000`
- MongoDB should be connected: `✅ MongoDB Connected: localhost`

---

## Current System Flow

```
User uploads PDF
        ↓
[Backend] POST /api/quiz/generate-from-pdf
        ↓
Attempt 1: Try Flask via ngrok
        ├─ Success → Return AI-generated quiz ✅
        └─ Fail → Attempt 2
                ↓
                Attempt 2: Try Gemini API
                ├─ Success → Return AI-generated quiz ✅
                └─ Fail (Quota) → Attempt 3
                        ↓
                        Attempt 3: Use Fallback Demo Questions
                        └─ Return basic questions ✅
```

---

## Testing Steps

### Test 1: Verify Backend is Running
```bash
# Terminal 1: Start Backend
cd server
npm start
# Look for: "🤖 LearnBotX Server Running!"
```

### Test 2: Verify Flask Connection
```bash
# Terminal 2: Test Flask endpoint
curl -H "ngrok-skip-browser-warning: true" \
  https://untried-unexpectingly-evelia.ngrok-free.dev
```

### Test 3: Try Quiz Generation
1. Start Frontend: `npm run dev`
2. Go to Quiz section
3. Upload a PDF
4. Check browser console for errors
5. Check server terminal for logs

---

## What to Check in Logs

### Frontend (Browser Console)
```javascript
// Error: Failed to fetch
// → Backend not running or connection refused

// Error: quota exceeded
// → Gemini API rate limit hit (will use fallback)

// Error: Connection to authentication server failed
// → Backend not responding to auth requests
```

### Backend (Server Terminal)
```
🚀 Forwarding PDF to AI Council at: https://...
├─ ✅ AI Council generated the quiz! → Flask working
├─ ⚠️ AI Council failed, falling back to Gemini... → Flask not responding
└─ PDF Quiz Error: [429 Too Many Requests] → Gemini quota exceeded
```

---

## Quick Checklist

- [ ] Backend is running: `http://localhost:5000`
- [ ] MongoDB is running on localhost:27017
- [ ] Flask URL is correct in `server/.env`
- [ ] Flask backend is running on the ngrok URL
- [ ] Gemini API key is valid (if using Gemini fallback)
- [ ] PDF file is valid and has extractable text
- [ ] Frontend is configured to use `http://localhost:5000/api`

---

## Environment Variables

### server/.env
```
MONGODB_URI=mongodb://localhost:27017/learnbotx
JWT_SECRET=learnbotx-super-secret-jwt-key-2024
GEMINI_API_KEY=AIzaSyCFOPZ2Qdf77S-Bk8gVLcNxXkrKcardJng
PORT=5000
FLASK_API_URL=https://untried-unexpectingly-evelia.ngrok-free.dev
```

### .env (Frontend)
```
VITE_API_URL=http://localhost:5000/api
```

---

## Still Having Issues?

1. **Check server logs for details** - they show exact error messages
2. **Verify all services are running:**
   - MongoDB: `netstat -ano | findstr :27017`
   - Backend: `netstat -ano | findstr :5000`
   - Flask: Visit the ngrok URL in browser
3. **Try a different PDF** - some PDFs may have parsing issues
4. **Clear browser cache** and reload
5. **Restart all services** - sometimes helps

---

**Last Updated:** April 19, 2026  
**System Status:** ✅ Multi-fallback system in place
