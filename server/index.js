import 'dotenv/config';
import dns from 'dns';
dns.setServers(['8.8.8.8', '8.8.4.4']);

import express from 'express';
import cors from 'cors';
import connectDB from './config/db.js';

// Import routes
import authRoutes from './routes/auth.js';
import chatRoutes from './routes/chat.js';
import quizRoutes from './routes/quiz.js';
import notesRoutes from './routes/notes.js';
import progressRoutes from './routes/progress.js';

// Fallback to server/.env if needed (useful when running from root)
if (!process.env.MONGODB_URI) {
    const dotenv = await import('dotenv');
    dotenv.config({ path: 'server/.env' });
}

// Create Express app
const app = express();

// Connect to MongoDB
connectDB();

// Middleware
app.use(cors({
    origin: ['http://localhost:8080', 'http://localhost:8081', 'http://localhost:5173', 'http://localhost:3000'],
    credentials: true
}));
app.use(express.json());

// Serve static files from public folder (HTML, CSS, JS)
app.use(express.static('public'));

// Flask API Proxy endpoint - forwards messages to Flask backend on ngrok
app.post('/send', async (req, res) => {
    try {
        const { message } = req.body;
        
        if (!message) {
            return res.status(400).json({ error: 'Message is required' });
        }

        const FLASK_API = process.env.FLASK_API_URL || 'https://xyz123.ngrok.io/api';
        
        const response = await fetch(FLASK_API, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({ message })
        });

        if (!response.ok) {
            throw new Error(`Flask API error: ${response.status}`);
        }

        const data = await response.json();
        res.json({ reply: data.response || data.message });
    } catch (error) {
        console.error('Error calling Flask API:', error);
        res.status(500).json({ error: error.message || 'Failed to process message' });
    }
});

// Welcome route
app.get('/', (req, res) => {
    res.json({
        message: '🚀 LearnBotX API is running!',
        version: '1.0.0',
        endpoints: {
            auth: '/api/auth',
            chat: '/api/chat',
            notes: '/api/notes',
            progress: '/api/progress'
        }
    });
});

// API Routes
app.use('/api/auth', authRoutes);
app.use('/api/chat', chatRoutes);
app.use('/api/notes', notesRoutes);
app.use('/api/progress', progressRoutes);
app.use('/api/quiz', quizRoutes);

// 404 handler
app.use((req, res) => {
    res.status(404).json({ message: 'Route not found' });
});

// Error handler
app.use((err, req, res, next) => {
    console.error('Server error:', err);
    res.status(500).json({ message: 'Internal server error' });
});

// Start server
const PORT = process.env.PORT || 5000;
app.listen(PORT, () => {
    console.log(`
╔═══════════════════════════════════════════╗
║                                           ║
║   🤖 LearnBotX Server Running!            ║
║                                           ║
║   📍 http://localhost:${PORT}               ║
║                                           ║
║   Available Endpoints:                    ║
║   • POST /api/auth/register               ║
║   • POST /api/auth/login                  ║
║   • POST /api/chat/message                ║
║   • GET  /api/progress                    ║
║   • GET  /api/notes                       ║
║                                           ║
╚═══════════════════════════════════════════╝
  `);
});
