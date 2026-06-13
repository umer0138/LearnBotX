# LearnBotX Kaggle Notebook Backend Setup Guide

## Overview
This guide explains how to set up the Flask backend for quiz generation using a Kaggle Notebook with ngrok tunneling.

## Prerequisites
- Kaggle account
- ngrok account with auth token
- Basic Python knowledge

## Step 1: Create Kaggle Notebook

1. Go to [Kaggle.com](https://www.kaggle.com)
2. Click on "Code" → "New Notebook"
3. Add a title: "LearnBotX Quiz Generation Engine"
4. Make it public (for easier access)

## Step 2: Set Up Kaggle Secrets

Add these secrets to your Kaggle Notebook:

1. **NGROK_AUTH_TOKEN**
   - Get from [ngrok dashboard](https://dashboard.ngrok.com/auth/your-authtoken)
   - Click "Secrets" icon in notebook sidebar
   - Add the token

2. **AI API Keys** (optional, for advanced quiz generation)
   - GEMINI_API_KEY
   - OPENROUTER_API_KEY
   - HF_TOKEN

## Step 3: Kaggle Notebook Code

Add these cells to your notebook:

### Cell 1: Install Dependencies
```python
!pip install flask flask-cors pyngrok
!pip install google-genai openai pypdf python-dotenv
```

### Cell 2: Initialize Flask with ngrok
```python
import os
from pyngrok import ngrok
from flask import Flask, request, jsonify
from flask_cors import CORS

# Set ngrok auth token from Kaggle secrets
NGROK_AUTH_TOKEN = os.environ.get('NGROK_AUTH_TOKEN')
if not NGROK_AUTH_TOKEN:
    raise ValueError("❌ NGROK_AUTH_TOKEN not found in Kaggle Secrets!")

ngrok.set_auth_token(NGROK_AUTH_TOKEN)

# Create Flask app
app = Flask(__name__)
CORS(app)

@app.route('/')
def home():
    return jsonify({"message": "✅ LearnBotX Flask Backend is running!"})

@app.route('/generate', methods=['POST'])
def generate_quiz():
    """Generate quiz from PDF text"""
    try:
        data = request.json
        text = data.get("text", "")
        difficulty = data.get("difficulty", "medium")
        
        # Your quiz generation logic here
        quiz = generate_quiz_from_text(text, difficulty)
        return jsonify({"quiz": quiz})
    except Exception as e:
        return jsonify({"error": str(e)}), 500

# Launch server
if __name__ == '__main__':
    public_url = ngrok.connect(5000)
    print(f"🚀 API IS LIVE AT: {public_url}")
    print(f"📝 Copy this URL to server/.env FLASK_API_URL")
    app.run(port=5000)
```

### Cell 3: Quiz Generation Logic
```python
def generate_quiz_from_text(text, difficulty="medium"):
    """
    Generate quiz questions from text
    Implement your AI/LLM integration here
    """
    # Example: Using Google Gemini
    from google import genai
    
    questions = []
    
    # Your quiz generation logic here
    # This can use Gemini, OpenAI, Qwen, etc.
    
    return questions
```

## Step 4: Copy the ngrok URL

When the Flask app runs, you'll see output like:
```
🚀 API IS LIVE AT: https://xxxx-yyyy-zzzz.ngrok-free.dev
📝 Copy this URL to server/.env FLASK_API_URL
```

**Copy the URL from the first line**

## Step 5: Update Frontend & Backend Configuration

### Option A: Using .env file

Edit `server/.env`:
```
FLASK_API_URL=https://xxxx-yyyy-zzzz.ngrok-free.dev
```

### Option B: Update without stopping

If the ngrok URL changes, just update the `.env` file and restart the Express backend:
```bash
cd server
npm start
```

## Step 6: Start the Stack

### Terminal 1: Express Backend
```bash
cd server
npm install
npm start
```

### Terminal 2: Frontend
```bash
npm install
npm run dev
```

### Keep Kaggle Notebook Running
- The Flask app must remain active in the Kaggle Notebook
- Kaggle keeps notebooks alive for several hours

## API Flow

```
Frontend (React)
     ↓
Express Backend (localhost:5000)
     ↓
Kaggle Flask Backend (ngrok URL)
     ↓
PDF Processing + LLM (Gemini/Qwen/etc)
     ↓
Quiz JSON Response
     ↓
Backend Normalization
     ↓
Frontend Display
```

## Key Endpoints

### Express Backend (localhost:5000/api)
- `POST /auth/login` - User authentication
- `POST /quiz/generate-from-pdf` - Receive PDF, forward to Flask

### Kaggle Flask Backend (ngrok URL)
- `GET /` - Health check
- `POST /generate` - Generate quiz from text

## Troubleshooting

### "Connection refused" error
- ✅ Check Kaggle Flask is running
- ✅ Verify ngrok URL is correct in `.env`
- ✅ Check FLASK_API_URL in `server/.env`

### ngrok URL keeps changing
- ✅ Use Kaggle static ngrok URLs if available
- ✅ Update `.env` with new URL each session
- ✅ Consider upgrading ngrok for permanent URLs

### CORS errors
- ✅ Ensure CORS is enabled in Flask: `CORS(app)`
- ✅ Check that `ngrok-skip-browser-warning` header is set
- ✅ Express backend already handles this

### Kaggle Notebook timeout
- ✅ Kaggle keeps notebooks alive for several hours
- ✅ If timeout occurs, restart the Flask app
- ✅ Copy new ngrok URL to `.env`

## Environment Variables

### server/.env
```
MONGODB_URI=mongodb://localhost:27017/learnbotx
JWT_SECRET=learnbotx-super-secret-jwt-key-2024
GEMINI_API_KEY=your_key_here
PORT=5000
FLASK_API_URL=https://xxxx-yyyy-zzzz.ngrok-free.dev
```

### Frontend .env
```
VITE_API_URL=http://localhost:5000/api
VITE_FLASK_API_URL=https://xxxx-yyyy-zzzz.ngrok-free.dev
```

## Security Notes
- ⚠️ Keep ngrok URLs private (anyone with URL can access Flask)
- ⚠️ Don't commit real API keys to git
- ⚠️ Use Kaggle Secrets for sensitive data
- ⚠️ Enable authentication on Express backend

## Testing Quiz Generation

1. Start all services (Kaggle Flask, Express Backend, React Frontend)
2. Navigate to Quiz section in UI
3. Upload a PDF file
4. System will:
   - Extract text from PDF
   - Send to Flask backend via ngrok
   - Generate quiz using your AI model
   - Display questions and options

## Performance Tips
- ⚡ Limit PDF size to 50MB for faster processing
- ⚡ Use "medium" difficulty for faster generation
- ⚡ Keep Kaggle notebook in free tier resources
- ⚡ Consider async processing for large PDFs

## Next Steps
- Implement full quiz generation logic
- Add multiple AI model support
- Deploy Express backend to cloud
- Set up production ngrok URLs

---
**Backend Platform:** Kaggle Notebook
**Frontend:** React + Vite
**Server:** Express.js
**Database:** MongoDB
**Tunnel:** ngrok
