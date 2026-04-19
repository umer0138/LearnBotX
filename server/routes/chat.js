import express from 'express';
import { GoogleGenerativeAI } from '@google/generative-ai';
import Chat from '../models/Chat.js';
import { protect } from '../middleware/auth.js';

const router = express.Router();

// Initialize Gemini AI
let genAI;
let model;
let geminiFailed = false;

const initializeGemini = () => {
    if (genAI || geminiFailed) return; // Already initialized or failed before
    
    if (!process.env.GEMINI_API_KEY) {
        console.error('❌ GEMINI_API_KEY not found in environment');
        geminiFailed = true;
        return;
    }

    if (process.env.GEMINI_API_KEY === 'your-gemini-api-key-here') {
        console.warn('⚠️  GEMINI_API_KEY is placeholder - please set a valid key');
        geminiFailed = true;
        return;
    }

    try {
        console.log('🤖 Initializing Gemini AI with key:', process.env.GEMINI_API_KEY.substring(0, 10) + '***');
        genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY);
        model = genAI.getGenerativeModel({ model: 'gemini-2.5-flash' });
        console.log('✅ Gemini AI initialized successfully!');
        console.log('📊 Model: Gemini 2.5 Flash');
        console.log('🔑 API Key: ' + process.env.GEMINI_API_KEY.substring(0, 15) + '...');
    } catch (error) {
        console.error('❌ Gemini initialization failed:', error.message);
        console.error('Full error:', error);
        geminiFailed = true;
        genAI = null;
        model = null;
    }
};

// Initialize Gemini when route module loads
initializeGemini();

// System prompt for LearnBotX AI
const SYSTEM_PROMPT = `You are LearnBotX, an expert AI learning assistant specialized in web development and programming education. 

Your personality:
- Friendly, encouraging, and patient
- You celebrate progress and motivate learners
- You use emojis occasionally to keep things engaging 🚀
- You explain concepts clearly with examples

Your expertise includes:
- JavaScript (ES6+), TypeScript
- React, Vue, Angular
- Node.js, Express
- HTML, CSS, Tailwind
- Git, GitHub
- Data structures and algorithms
- Web development best practices

When helping users:
1. Break down complex topics into digestible chunks
2. Provide code examples when relevant (use markdown code blocks)
3. Suggest practice exercises
4. Connect concepts to real-world applications
5. Encourage questions and curiosity

Keep responses concise but informative. If asked about topics outside programming/web development, politely redirect to learning topics.`;

// @route   POST /api/chat/message
// @desc    Send a message and get AI response
// @access  Private
router.post('/message', protect, async (req, res) => {
    try {
        const { message, chatId } = req.body;

        if (!message || !message.trim()) {
            return res.status(400).json({ message: 'Message is required' });
        }

        let chat;

        // Find or create chat
        if (chatId) {
            chat = await Chat.findOne({ _id: chatId, user: req.user._id });
        }

        if (!chat) {
            chat = new Chat({
                user: req.user._id,
                title: message.substring(0, 50) + (message.length > 50 ? '...' : ''),
                messages: []
            });
        }

        // Add user message
        chat.messages.push({
            role: 'user',
            content: message
        });

        let aiResponse;

        // Check if Gemini is configured and initialized
        if (!model || geminiFailed) {
            return res.status(503).json({ 
                message: 'AI service is not available. Please ensure GEMINI_API_KEY is properly configured.' 
            });
        }

        try {
            console.log('📨 Sending message to Gemini:', message.substring(0, 50) + '...');
            
            // Build conversation history for context
            const conversationHistory = chat.messages.map(m =>
                `${m.role === 'user' ? 'User' : 'LearnBotX'}: ${m.content}`
            ).join('\n\n');

            const prompt = `${SYSTEM_PROMPT}\n\nConversation so far:\n${conversationHistory}\n\nRespond to the user's latest message as LearnBotX:`;

            const startTime = Date.now();
            const result = await model.generateContent(prompt);
            const duration = Date.now() - startTime;
            
            aiResponse = result.response.text();
            console.log(`✅ Gemini responded in ${duration}ms`);
        } catch (aiError) {
            console.error('❌ Gemini API error:', aiError.message);
            console.error('Error details:', aiError);
            return res.status(500).json({ 
                message: 'AI service error: ' + aiError.message 
            });
        }

        // Add AI response
        chat.messages.push({
            role: 'assistant',
            content: aiResponse
        });

        await chat.save();

        res.json({
            chatId: chat._id,
            message: {
                role: 'assistant',
                content: aiResponse,
                timestamp: new Date()
            }
        });
    } catch (error) {
        console.error('❌ Chat route error:', error);
        res.status(500).json({ message: 'Error processing chat message' });
    }
});

// @route   GET /api/chat/history
// @desc    Get user's chat history
// @access  Private
router.get('/history', protect, async (req, res) => {
    try {
        const chats = await Chat.find({ user: req.user._id })
            .sort({ updatedAt: -1 })
            .select('_id title updatedAt messages')
            .limit(20);

        res.json(chats);
    } catch (error) {
        console.error('Get chat history error:', error);
        res.status(500).json({ message: 'Error fetching chat history' });
    }
});

// @route   GET /api/chat/:chatId
// @desc    Get a specific chat
// @access  Private
router.get('/:chatId', protect, async (req, res) => {
    try {
        const chat = await Chat.findOne({
            _id: req.params.chatId,
            user: req.user._id
        });

        if (!chat) {
            return res.status(404).json({ message: 'Chat not found' });
        }

        res.json(chat);
    } catch (error) {
        console.error('Get chat error:', error);
        res.status(500).json({ message: 'Error fetching chat' });
    }
});

// @route   DELETE /api/chat/:chatId
// @desc    Delete a chat
// @access  Private
router.delete('/:chatId', protect, async (req, res) => {
    try {
        const chat = await Chat.findOneAndDelete({
            _id: req.params.chatId,
            user: req.user._id
        });

        if (!chat) {
            return res.status(404).json({ message: 'Chat not found' });
        }

        res.json({ message: 'Chat deleted successfully' });
    } catch (error) {
        console.error('Delete chat error:', error);
        res.status(500).json({ message: 'Error deleting chat' });
    }
});

export default router;
