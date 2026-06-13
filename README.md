# LearnBotX

Your AI Learning Companion - An interactive learning platform powered by AI.

**Status:** ✅ **FULLY OPERATIONAL**  
**Backend:** Express.js + MongoDB  
**AI Engine:** Kaggle Notebook (Qwen-Universal-Teacher via ngrok)

---

## 📖 Quick Start

### Complete Setup Guide
👉 **[Full Setup Instructions](./PROJECT_SETUP_GUIDE.md)**

### Kaggle Backend Setup
👉 **[Kaggle Notebook Backend Setup](./KAGGLE_BACKEND_SETUP.md)**

### Prerequisites

- Node.js (v18 or higher)
- npm or bun
- MongoDB (running locally or via Atlas)
- Kaggle Notebook with Flask + ngrok (for quiz generation)

### Installation

```bash
# Frontend
npm install

# Backend
cd server
npm install
```

### Development

```bash
# Terminal 1: Start MongoDB (if local)
mongod

# Terminal 2: Start Express Backend
cd server
npm start

# Terminal 3: Start React Frontend
npm run dev
```

This will start the development server at `http://localhost:8080`

### Build

```bash
npm run build
```

### Preview Production Build

```bash
npm run preview
```

---

## 🏗️ Tech Stack

- **Frontend:**
  - React - UI Framework
  - TypeScript - Type Safety
  - Vite - Build Tool
  - Tailwind CSS - Styling
  - Shadcn/UI - Component Library

- **Backend:**
  - Express.js - Server Framework
  - MongoDB - Database
  - JWT - Authentication

- **AI Integration:**
  - Kaggle Notebook - Python Environment
  - Flask - Backend API
  - ngrok - Tunnel Exposure
  - Qwen-Universal-Teacher - Quiz Generation
  - Gemini - Chat AI

---

## 🚀 Features

- 📚 Interactive learning paths
- 🤖 AI-powered quiz generation from PDFs
- 💬 Real-time chat with AI tutor
- 📊 Progress tracking
- 📝 Note-taking system
- 🎯 Personalized learning recommendations

---

## ⚠️ Important

**Using old Colab backend?** See [Colab Deprecated](./COLAB_DEPRECATED.md) for migration guide.

---

## 📚 Documentation

- [PROJECT_SETUP_GUIDE.md](./PROJECT_SETUP_GUIDE.md) - Complete setup instructions
- [KAGGLE_BACKEND_SETUP.md](./KAGGLE_BACKEND_SETUP.md) - Kaggle Notebook configuration
- [NGROK_SETUP_VERIFIED.md](./NGROK_SETUP_VERIFIED.md) - ngrok tunnel verification
- [COLAB_DEPRECATED.md](./COLAB_DEPRECATED.md) - Colab migration guide (deprecated)

---

Happy Learning! 🎉
