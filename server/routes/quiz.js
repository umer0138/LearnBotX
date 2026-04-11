import express from 'express';
import multer from 'multer';
import { PDFParse } from 'pdf-parse';
import { GoogleGenerativeAI, SchemaType } from '@google/generative-ai';

const router = express.Router();
const upload = multer({ storage: multer.memoryStorage() });

/**
 * Strategy:
 * 1. Attempt to use the External Flask Council (if FLASK_API_URL is set)
 * 2. Fallback to Gemini Direct if Flask fails or is not configured
 */
router.post('/generate-from-pdf', upload.single('pdf'), async (req, res) => {
    try {
        // Initialize Gemini AI inside the handler to ensure latest .env is used
        const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY);
        const model = genAI.getGenerativeModel({ 
            model: "gemini-2.0-flash",
            generationConfig: {
                responseMimeType: "application/json",
            }
        });
        if (!req.file) {
            return res.status(400).json({ message: 'No PDF file provided.' });
        }

        const difficulty = req.body.tier || 'Medium';

        // --- OPTION 1: EXTERNAL FLASK COUNCIL ---
        let FLASK_URL = (process.env.FLASK_API_URL || '').trim();
        // Clean trailing slashes
        FLASK_URL = FLASK_URL.replace(/\/+$/, '');
        
        if (FLASK_URL && !FLASK_URL.includes('your-ngrok-url')) {
            // Automatically ensure the /api path is present for the council
            const councilApiEndpoint = FLASK_URL.endsWith('/api') ? `${FLASK_URL}/generate-quiz` : `${FLASK_URL}/api/generate-quiz`;
            
            console.log(`🚀 Forwarding PDF to AI Council at: ${councilApiEndpoint}`);
            try {
                const formData = new FormData();
                const blob = new Blob([req.file.buffer], { type: 'application/pdf' });
                formData.append('pdf', blob, req.file.originalname);
                formData.append('tier', difficulty);

                const flaskResponse = await fetch(councilApiEndpoint, {
                    method: 'POST',
                    headers: {
                        'ngrok-skip-browser-warning': 'true'
                    },
                    body: formData
                });

                if (flaskResponse.ok) {
                    const data = await flaskResponse.json();
                    console.log('✅ AI Council raw response:', JSON.stringify(data, null, 2));
                    console.log('✅ AI Council generated the quiz!');
                    
                    if (!data.quiz || !Array.isArray(data.quiz)) {
                        console.error('❌ AI Council returned invalid quiz format:', data);
                        throw new Error('Invalid quiz format from AI Council');
                    }
                    const normalizedQuiz = data.quiz.map(q => {
                        let correctIdx = 0;
                        if (q.answer) {
                            // Convert "A", "B", "C", "D" to 0, 1, 2, 3
                            const charCode = q.answer.toString().toUpperCase().charCodeAt(0);
                            if (charCode >= 65 && charCode <= 68) {
                                correctIdx = charCode - 65;
                            } else if (!isNaN(parseInt(q.answer))) {
                                correctIdx = parseInt(q.answer);
                            }
                        }
                        
                        return {
                            question: q.question,
                            options: q.options,
                            correct: q.correct !== undefined ? q.correct : correctIdx,
                            explanation: q.explanation || `The correct answer is ${q.options[q.correct !== undefined ? q.correct : correctIdx]}`
                        };
                    });

                    return res.json({ quiz: normalizedQuiz, source: 'Council' });
                } else {
                    console.warn('⚠️ AI Council failed, falling back to Gemini...');
                }
            } catch (flaskErr) {
                console.error('❌ AI Council Connection Error:', flaskErr.message);
                console.warn('⚠️ Falling back to Gemini...');
            }
        }

        // --- OPTION 2: GEMINI DIRECT (FALLBACK) ---
        // 1. Parse PDF locally
        const uint8Array = new Uint8Array(req.file.buffer);
        const pdfInstance = new PDFParse(uint8Array);
        await pdfInstance.load();
        const textResult = await pdfInstance.getText();
        const textContext = textResult.text.substring(0, 30000); // Limit to ~30k chars

        if (!textContext.trim() || textContext.length < 50) {
            return res.status(400).json({ message: 'The PDF document appears to be empty or too short to generate a quiz.' });
        }

        // Determine dynamic question count based on text length
        let questionCount = 5;
        if (textContext.length > 15000) questionCount = 10;
        else if (textContext.length > 5000) questionCount = 7;

        // 2. Generate Quiz using Gemini AI
        const prompt = `Analyze this text and identify the core subject matter.
Generate exactly ${questionCount} Multiple Choice Questions at ${difficulty} difficulty level based ONLY on the context provided.
Return a JSON array of objects with this structure:
[
  {
    "question": "string",
    "options": ["string", "string", "string", "string"],
    "correct": number,
    "explanation": "string"
  }
]
Note: "correct" must be the 0-based index of the correct answer in the options array.`;

        const result = await model.generateContent([prompt, `CONTEXT: ${textContext}`]);
        const responseText = result.response.text();

        // 3. Parse JSON
        let quizArray;
        try {
            quizArray = JSON.parse(responseText);
            // Ensure it's an array even if Gemini wraps it in an object
            if (!Array.isArray(quizArray) && quizArray.quiz) {
                quizArray = quizArray.quiz;
            } else if (!Array.isArray(quizArray)) {
                quizArray = [quizArray];
            }
        } catch (parseError) {
            console.error('JSON Parse Error:', responseText);
            throw new Error("Failed to parse AI response as JSON.");
        }

        res.json({ quiz: quizArray });

    } catch (error) {
        console.error('PDF Quiz Error:', error);
        res.status(500).json({ message: 'Failed to generate quiz from PDF.', error: error.message });
    }
});

export default router;
