# LearnBotX Backend Setup Guide

## 🚨 Current Issues Fixed

### 1. MongoDB Connection Issue
**Problem:** IP address not whitelisted in MongoDB Atlas

**Solution:**
1. Go to [MongoDB Atlas](https://cloud.mongodb.com/)
2. Navigate to your cluster → Network Access
3. Click "Add IP Address"
4. Either:
   - Add your current IP address
   - Or add `0.0.0.0/0` to allow all IPs (for development only!)

### 2. Gemini AI API
**Fixed:** Changed model from `gemini-2.5-flash` to `gemini-1.5-flash`

**Your Gemini API Key:** `AIzaSyCawPdNGY__3UPshR46UWsSpKnSVmK_BGA`
- Verify it's active at [Google AI Studio](https://makersuite.google.com/app/apikey)

### 3. MongoDB URI
**Fixed:** Added database name and connection parameters
```
mongodb+srv://hussain:HussaiN018@cluster0.lyh7c7d.mongodb.net/learnbotx?retryWrites=true&w=majority
```

## ✅ Quick Start

### Install Dependencies
```bash
cd server
npm install
```

### Start the Server
```bash
npm start
```

Or for development with auto-reload:
```bash
npm run dev
```

### Test the API
```bash
# Test if server is running
curl http://localhost:5000

# Test registration
curl -X POST http://localhost:5000/api/auth/register \
  -H "Content-Type: application/json" \
  -d "{\"name\":\"Test User\",\"email\":\"test@example.com\",\"password\":\"password123\"}"
```

## 📋 Environment Variables (.env)

Your current `.env` file:
```env
MONGODB_URI=mongodb+srv://hussain:HussaiN018@cluster0.lyh7c7d.mongodb.net/learnbotx?retryWrites=true&w=majority
JWT_SECRET=learnbotx-super-secret-jwt-key-2024
GEMINI_API_KEY=AIzaSyCawPdNGY__3UPshR46UWsSpKnSVmK_BGA
PORT=5000
```

## 🧪 Testing Endpoints

### 1. Test Server Status
```bash
curl http://localhost:5000
```

### 2. Register a User
```bash
curl -X POST http://localhost:5000/api/auth/register \
  -H "Content-Type: application/json" \
  -d "{
    \"name\": \"John Doe\",
    \"email\": \"john@example.com\",
    \"password\": \"password123\",
    \"level\": \"beginner\"
  }"
```

### 3. Login
```bash
curl -X POST http://localhost:5000/api/auth/login \
  -H "Content-Type: application/json" \
  -d "{
    \"email\": \"john@example.com\",
    \"password\": \"password123\"
  }"
```

### 4. Test AI Chat (replace TOKEN with your JWT)
```bash
curl -X POST http://localhost:5000/api/chat/message \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer YOUR_JWT_TOKEN" \
  -d "{
    \"message\": \"What are JavaScript closures?\"
  }"
```

## 🔧 Troubleshooting

### MongoDB Connection Fails
1. **IP Not Whitelisted:**
   - Add your IP in MongoDB Atlas → Network Access
   - Or use `0.0.0.0/0` for development

2. **Wrong Credentials:**
   - Verify username: `hussain`
   - Check if password is correct in Atlas

3. **Cluster Paused:**
   - Free clusters pause after inactivity
   - Resume it in MongoDB Atlas dashboard

### Gemini AI Not Working
1. **Invalid API Key:**
   - Get a new key from [Google AI Studio](https://makersuite.google.com/app/apikey)
   - Update in `.env` file

2. **API Quota Exceeded:**
   - Check your quota in Google AI Studio
   - The app has fallback responses

### CORS Errors
- Current allowed origins:
  - http://localhost:8080
  - http://localhost:5173
  - http://localhost:3000

If your frontend runs on a different port, update `server/index.js`:
```javascript
app.use(cors({
    origin: ['http://localhost:YOUR_PORT'],
    credentials: true
}));
```

## 📦 Dependencies

- **express** - Web framework
- **mongoose** - MongoDB ODM
- **bcryptjs** - Password hashing
- **jsonwebtoken** - JWT authentication
- **@google/generative-ai** - Gemini AI SDK
- **dotenv** - Environment variables
- **cors** - Cross-origin requests

## 🚀 Features Implemented

✅ User Authentication (Register/Login)
✅ JWT-based authorization
✅ MongoDB integration
✅ AI Chat with Gemini API
✅ Chat history management
✅ Progress tracking
✅ Notes system
✅ Protected routes

## 📝 API Endpoints

### Auth
- `POST /api/auth/register` - Register new user
- `POST /api/auth/login` - Login user
- `GET /api/auth/me` - Get current user (protected)

### Chat
- `POST /api/chat/message` - Send message to AI (protected)
- `GET /api/chat/history` - Get chat history (protected)
- `GET /api/chat/:chatId` - Get specific chat (protected)
- `DELETE /api/chat/:chatId` - Delete chat (protected)

### Progress
- `GET /api/progress` - Get user progress (protected)
- `PUT /api/progress/step/:stepId` - Update step progress (protected)

### Notes
- `GET /api/notes` - Get all notes (protected)
- `POST /api/notes` - Create note (protected)
- `PUT /api/notes/:noteId` - Update note (protected)
- `DELETE /api/notes/:noteId` - Delete note (protected)

## 🔐 Security Notes

⚠️ **Important for Production:**
1. Change `JWT_SECRET` to a strong random string
2. Don't commit `.env` file to git
3. Use environment-specific configurations
4. Set up proper CORS origins
5. Enable MongoDB Atlas IP whitelist properly
6. Use HTTPS in production

## 💡 Next Steps

1. **Whitelist your IP in MongoDB Atlas** ← Do this first!
2. Test all endpoints with Postman or curl
3. Start the frontend and test integration
4. Monitor server logs for any errors

## 📞 Support

If you encounter issues:
1. Check the error logs in terminal
2. Verify MongoDB connection
3. Test Gemini API key validity
4. Ensure all dependencies are installed
