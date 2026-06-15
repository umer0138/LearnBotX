import 'dotenv/config';
import dns from 'dns';
dns.setServers(['8.8.8.8', '8.8.4.4']);

import express from 'express';
import cors from 'cors';
import multer from 'multer';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import connectDB from './config/db.js';
import { GoogleGenerativeAI } from '@google/generative-ai';
import { PDFParse } from 'pdf-parse';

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

// Wrap everything in an async IIFE to properly handle async database connection
(async () => {
    // Connect to MongoDB (with fallback to in-memory)
    await connectDB();

    // Setup multer for file uploads
const upload = multer({ storage: multer.memoryStorage() });

// Initialize Gemini AI
const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY);
const model = genAI.getGenerativeModel({ model: 'gemini-2.5-flash' });

// Middleware
app.use(cors({
    origin: ['http://localhost:8080', 'http://localhost:8081', 'http://localhost:5173', 'http://localhost:5174', 'http://localhost:3000'],
    credentials: true
}));
app.use(express.json());

// Serve static files from public folder (HTML, CSS, JS)
app.use(express.static('public'));

// Setup path variables for serving built frontend from dist folder (production)
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const distPath = path.join(__dirname, '..', 'dist');
app.use(express.static(distPath));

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

// Generate Learning Path endpoint
app.post('/api/generate_learning_path', upload.single('pdf'), async (req, res) => {
    try {
        // Check if file was uploaded
        if (!req.file) {
            return res.status(400).json({ 
                status: 'error',
                message: 'No PDF file uploaded' 
            });
        }

        console.log('📄 Parsing PDF...');
        let pdfText = '';
        try {
            const parser = new PDFParse({ buffer: req.file.buffer });
            const pdfData = await parser.getText();
            pdfText = pdfData.text;
        } catch (pdfError) {
            console.error('PDF parse error:', pdfError);
            return res.status(400).json({
                status: 'error',
                message: 'Failed to parse PDF file'
            });
        }

        if (!pdfText || pdfText.trim().length === 0) {
            return res.status(400).json({
                status: 'error',
                message: 'PDF file is empty'
            });
        }

        console.log('🤖 Generating learning path with Gemini AI...');
        const prompt = `Analyze this educational content and create a structured learning path with 5-7 steps. 

Content:
${pdfText.substring(0, 3000)}

Return ONLY valid JSON (no markdown, no code blocks) with this exact structure:
{
  "steps": [
    {
      "step_number": 1,
      "title": "Step Title",
      "status": "in_progress",
      "description": "What to learn in this step",
      "duration_hours": 2,
      "lessons_count": 3,
      "xp": 50,
      "progress_percent": 0
    }
  ]
}

Important:
- For step 1: set status to "in_progress", progress_percent: 0
- For steps 2+: set status to "locked", progress_percent: 0
- Each step should take 1-3 hours
- Include 2-4 lessons per step
- XP ranges from 50-150 per step
- Return ONLY the JSON object, nothing else`;

        const result = await model.generateContent(prompt);
        const responseText = result.response.text();

        let parsedResponse;
        try {
            parsedResponse = JSON.parse(responseText);
        } catch (parseError) {
            console.error('JSON parse error:', parseError);
            console.error('Response text:', responseText);
            return res.status(500).json({
                status: 'error',
                message: 'Failed to parse AI response'
            });
        }

        // Calculate overall progress
        const totalSteps = parsedResponse.steps.length;
        const completedSteps = parsedResponse.steps.filter(s => s.status === 'completed').length;
        const totalXP = parsedResponse.steps.reduce((sum, step) => sum + (step.xp || 0), 0);

        const response_data = {
            status: 'success',
            learning_path: {
                overall_progress: {
                    total_steps: totalSteps,
                    completed_steps: completedSteps,
                    xp_earned: 0,
                    percent_complete: 0
                },
                steps: parsedResponse.steps
            }
        };

        console.log('✅ Learning path generated successfully');
        res.json(response_data);
    } catch (error) {
        console.error('Generate learning path error:', error);
        res.status(500).json({
            status: 'error',
            message: error.message || 'Failed to generate learning path'
        });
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

// 404 handler - serve React app for SPA routing
app.use((req, res) => {
    // Only serve index.html for non-API routes
    if (!req.path.startsWith('/api')) {
        const indexPath = path.join(distPath, 'index.html');
        if (fs.existsSync(indexPath)) {
            res.sendFile(indexPath);
        } else {
            res.status(404).json({ message: 'React app not found. Build frontend with: npm run build' });
        }
    } else {
        res.status(404).json({ message: 'Route not found' });
    }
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
})();
