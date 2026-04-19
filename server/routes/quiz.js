import express from 'express';
import multer from 'multer';
import { PDFParse } from 'pdf-parse';
import fs from 'fs';
import path from 'path';
import os from 'os';

const router = express.Router();
const upload = multer({ storage: multer.memoryStorage() });

/**
 * LearnBotX Orchestration Agent
 * Coordinates with Qwen-Universal-Teacher Python Flask server
 * 
 * Endpoints:
 * - POST /generate: Generate quiz from PDF using Qwen-Universal-Teacher
 * - POST /check_promotion: Check answer and analyze progress
 * 
 * Base URL: https://untidy-carload-freebie.ngrok-free.dev
 */

const FLASK_API = (process.env.FLASK_API_URL || 'https://untidy-carload-freebie.ngrok-free.dev').replace(/\/$/, '');

// Fallback questions if Flask is completely unavailable
const DEMO_QUESTIONS = {
  easy: [
    {
      question: 'What is the primary purpose of this document?',
      options: ['Educational', 'Marketing', 'Technical Reference', 'Entertainment'],
      correct: 2,
      explanation: 'Based on the document content provided.'
    },
    {
      question: 'Who would benefit most from this information?',
      options: ['Beginners', 'Experts only', 'Everyone equally', 'Developers only'],
      correct: 0,
      explanation: 'This content is designed to be accessible to people starting out.'
    },
    {
      question: 'What is the main topic discussed?',
      options: ['Business strategy', 'Technical concepts', 'Creative writing', 'Sports'],
      correct: 1,
      explanation: 'The document focuses on technical concepts and implementations.'
    }
  ],
  medium: [
    {
      question: 'How would you apply the main concept from this text?',
      options: ['In theory only', 'In practical applications', 'Only in specific domains', 'It has no applications'],
      correct: 1,
      explanation: 'The concepts discussed have practical real-world applications.'
    },
    {
      question: 'What assumptions underlie the presented approach?',
      options: ['No assumptions are made', 'Several key assumptions', 'Only one main assumption', 'The text is assumption-free'],
      correct: 1,
      explanation: 'The approach relies on several foundational assumptions that should be understood.'
    },
    {
      question: 'Which of the following best describes the methodology?',
      options: ['Theoretical only', 'Empirical with evidence', 'Purely anecdotal', 'Undefined'],
      correct: 1,
      explanation: 'The methodology is grounded in empirical evidence and testing.'
    },
    {
      question: 'What is the relationship between the key concepts?',
      options: ['Independent and unrelated', 'Directly causally linked', 'Tangentially related', 'Contradictory'],
      correct: 1,
      explanation: 'The concepts are interconnected and build upon each other.'
    }
  ],
  hard: [
    {
      question: 'What are the potential limitations of the approach described?',
      options: ['No limitations exist', 'Multiple factors could limit effectiveness', 'Cost is the only limitation', 'Unclear from the text'],
      correct: 1,
      explanation: 'Most real-world approaches have inherent limitations and constraints.'
    },
    {
      question: 'How would you critique the underlying assumptions?',
      options: ['They are beyond criticism', 'Valid but need examination', 'Fundamentally flawed', 'Not relevant'],
      correct: 1,
      explanation: 'Critical analysis of assumptions is essential for deeper understanding.'
    },
    {
      question: 'What extensions or improvements could be made?',
      options: ['None, the approach is perfect', 'Theoretical extensions possible', 'Only minor tweaks', 'Complete overhaul needed'],
      correct: 1,
      explanation: 'The approach could be extended and improved in several ways.'
    },
    {
      question: 'How does this concept integrate with related fields?',
      options: ['It exists in isolation', 'It connects with multiple domains', 'Limited integration possible', 'Integration is impossible'],
      correct: 1,
      explanation: 'This concept has significant connections and applications across related disciplines.'
    },
    {
      question: 'What are the future implications of this approach?',
      options: ['No future applications', 'Limited future potential', 'Significant future implications', 'Uncertain'],
      correct: 2,
      explanation: 'The approach has important implications for future developments in the field.'
    }
  ]
};

/**
 * Helper function: Save PDF to temporary file
 * Returns the file path for Flask to process
 */
async function savePdfTempFile(buffer) {
    const tempDir = os.tmpdir();
    const filename = `pdf_${Date.now()}_${Math.random().toString(36).substr(2, 9)}.pdf`;
    const filePath = path.join(tempDir, filename);
    
    return new Promise((resolve, reject) => {
        fs.writeFile(filePath, buffer, (err) => {
            if (err) reject(err);
            else resolve(filePath);
        });
    });
}

/**
 * Helper function: Clean up temporary file
 */
function cleanupTempFile(filePath) {
    fs.unlink(filePath, (err) => {
        if (err) console.warn(`Failed to cleanup temp file: ${filePath}`);
    });
}

/**
 * ROUTE 1: Generate Quiz from PDF
 * Uses Qwen-Universal-Teacher via Flask backend
 * 
 * Request: POST /api/quiz/generate-from-pdf
 * Body: PDF file + tier (difficulty)
 * 
 * Forwards to Flask: POST /generate
 * With params: text (extracted from PDF), difficulty, history
 */
router.post('/generate-from-pdf', upload.single('pdf'), async (req, res) => {
    if (!req.file) {
        return res.status(400).json({ message: 'No PDF file provided.' });
    }

    const difficulty = (req.body.tier || 'medium').toLowerCase();
    const history = req.body.history || ''; // Student progress history
    let tempFilePath = null;

    try {
        console.log(`📄 Processing PDF with difficulty: ${difficulty}`);
        
        // Save PDF temporarily
        tempFilePath = await savePdfTempFile(req.file.buffer);
        console.log(`💾 Saved temp PDF to: ${tempFilePath}`);

        // Extract text from PDF
        let textContent = '';
        try {
            const uint8Array = new Uint8Array(req.file.buffer);
            const pdfInstance = new PDFParse(uint8Array);
            pdfInstance.onError = (err) => {
                if (!err.message?.includes('standardFontDataUrl')) {
                    console.warn('PDF Parse Warning:', err.message);
                }
            };
            await pdfInstance.load();
            const textResult = await pdfInstance.getText();
            textContent = textResult.text.substring(0, 50000); // Limit to 50k chars
            console.log(`📖 Extracted ${textContent.length} characters from PDF`);
        } catch (pdfErr) {
            console.error('PDF Parsing Error:', pdfErr.message);
            return res.status(400).json({ message: 'Failed to extract text from PDF.' });
        }

        if (!textContent.trim() || textContent.length < 100) {
            return res.status(400).json({ message: 'The PDF document appears to be too short to generate a quiz.' });
        }

        // Prepare request to Qwen-Universal-Teacher via Flask
        const flaskUrl = `${FLASK_API}/generate`;
        console.log(`🚀 Forwarding to Qwen backend at: ${flaskUrl}`);

        const response = await fetch(flaskUrl, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'ngrok-skip-browser-warning': 'true'
            },
            body: JSON.stringify({
                text: textContent,
                difficulty: difficulty,
                history: history
            }),
            timeout: 45000 // Colab can be slow
        });

        console.log(`📊 Flask Response Status: ${response.status}`);
        
        const data = await response.json();

        if (!response.ok) {
            console.warn(`⚠️ Qwen backend failed with status ${response.status}`);
            console.warn(`Response: ${JSON.stringify(data)}`);
            throw new Error(`Qwen backend error: ${data.message || response.statusText}`);
        }

        console.log('✅ Qwen backend generated quiz successfully!');
        console.log('📥 Raw Flask Response:', JSON.stringify(data).substring(0, 300));
        
        // Parse stringified JSON if needed
        let parsedData = data;
        if (typeof data === 'string') {
            console.log('🔍 Response is a string, attempting to parse...');
            try {
                parsedData = JSON.parse(data);
                console.log('✅ Successfully parsed stringified response');
            } catch (parseErr) {
                console.error('❌ Failed to parse response:', parseErr.message);
                throw new Error('Invalid JSON response from Flask');
            }
        }
        
        // Normalize quiz data from Flask - handle multiple possible formats
        let quizData = parsedData.quiz || parsedData.questions || parsedData.qestions || parsedData || [];
        
        // Check if quiz field is stringified JSON
        if (typeof quizData === 'string') {
            console.log('🔍 Quiz field is a string, attempting to parse...');
            try {
                quizData = JSON.parse(quizData);
                console.log('✅ Successfully parsed quiz field');
            } catch (parseErr) {
                console.error('❌ Initial parse failed:', parseErr.message);
                
                // Try to fix common malformed JSON issues
                let fixedJson = quizData;
                
                // Strategy 1: Extract JSON array from the middle of text
                const arrayMatch = fixedJson.match(/\[\s*{[\s\S]*}\s*\]/);
                if (arrayMatch) {
                    console.log('🔧 Attempting to extract JSON array from text...');
                    fixedJson = arrayMatch[0];
                }
                
                // Strategy 2: Fix unquoted values (answer: value → answer: "value")
                fixedJson = fixedJson.replace(/:\s*([A-D])\s*([,\}])/g, ': "$1"$2');
                fixedJson = fixedJson.replace(/:\s*([a-z]\w*)\s*([,\}])/g, (match, key, sep) => {
                    if (['true', 'false', 'null'].includes(key)) return match;
                    return `: "${key}"${sep}`;
                });
                
                // Strategy 3: Try parsing the fixed version
                try {
                    quizData = JSON.parse(fixedJson);
                    console.log('✅ Successfully parsed quiz field after fixing');
                } catch (secondErr) {
                    console.error('❌ Failed to parse even after fixing:', secondErr.message);
                    console.error('📋 Raw string (first 500 chars):', quizData.substring(0, 500));
                    quizData = [];
                }
            }
        }
        
        // If the entire response is an array, use it
        if (Array.isArray(parsedData)) {
            quizData = parsedData;
            console.log('📊 Response is an array directly');
        }
        
        // If we got an object that's not an array, convert it
        if (!Array.isArray(quizData) && typeof quizData === 'object' && quizData !== null) {
            // Check if it's an object with question data directly
            if (quizData.question || quizData.q || quizData.text) {
                quizData = [quizData];
            } else {
                // Try to extract array from nested properties
                for (const key of ['questions', 'quiz', 'items', 'data', 'results']) {
                    if (Array.isArray(quizData[key])) {
                        quizData = quizData[key];
                        console.log(`📊 Extracted array from key: ${key}`);
                        break;
                    }
                }
            }
        }
        
        // Final fallback: ensure it's an array
        if (!Array.isArray(quizData)) {
            console.warn(`⚠️ Quiz data is not an array (${typeof quizData}), attempting extraction...`);
            quizData = Object.values(quizData || {}).filter(item => item && typeof item === 'object');
        }
        
        console.log(`📊 Quiz data: ${quizData.length} questions found`);
        if (quizData.length > 0) {
            console.log(`📄 First question structure:`, JSON.stringify(quizData[0], null, 2).substring(0, 300));
        }
        
        // Validate and normalize each question - handle Flask field names
        const normalizedQuiz = quizData.map((q, idx) => {
            // Handle different possible field names for question text
            const questionText = q.question || q.text || q.Q || q.q || q.prompt || `Question ${idx + 1}`;
            
            // Handle different possible field names for options
            const optionsArray = q.options || q.choices || q.answers || q.A || q.opts || [];
            
            // Handle different possible field names for correct answer
            let correctAnswer = q.correct !== undefined ? q.correct : 
                               q.correct_index !== undefined ? q.correct_index : 
                               q.correctIndex !== undefined ? q.correctIndex :
                               q.answer !== undefined ? q.answer : 
                               q.ans !== undefined ? q.ans : 0;
            
            // If answer is a string (from Flask), find its index in options
            if (typeof correctAnswer === 'string' && Array.isArray(optionsArray)) {
                const foundIndex = optionsArray.indexOf(correctAnswer);
                if (foundIndex !== -1) {
                    correctAnswer = foundIndex;
                    console.log(`🔄 Converted string answer "${correctAnswer}" to index ${foundIndex}`);
                } else {
                    console.warn(`⚠️ Answer "${correctAnswer}" not found in options`, optionsArray);
                    correctAnswer = 0;
                }
            }
            
            // Handle different possible field names for explanation
            const explanationText = q.explanation || q.answer_explanation || q.exp || q.reason || '';
            
            console.log(`Question ${idx + 1}:`, {
                question: String(questionText).substring(0, 50),
                optionsCount: Array.isArray(optionsArray) ? optionsArray.length : 0,
                correct: correctAnswer
            });
            
            return {
                question: questionText,
                options: Array.isArray(optionsArray) ? optionsArray : [],
                correct: typeof correctAnswer === 'number' ? correctAnswer : 0,
                explanation: explanationText
            };
        });
        
        console.log(`✅ Normalized to ${normalizedQuiz.length} questions for frontend`);
        
        // Return clean JSON response
        return res.json({
            quiz: normalizedQuiz,
            source: 'qwen',
            model: data.model || 'Qwen-Universal-Teacher-v1'
        });

    } catch (error) {
        console.error('❌ Qwen Backend Error:', error.message);
        console.warn('⚠️ Falling back to demo questions...');

        // Fallback: Return demo questions
        const diffKey = difficulty.toLowerCase() === 'hard' ? 'hard' : 
                        difficulty.toLowerCase() === 'medium' ? 'medium' : 'easy';
        
        return res.json({
            quiz: DEMO_QUESTIONS[diffKey] || DEMO_QUESTIONS.medium,
            source: 'fallback',
            error: error.message,
            message: 'Using fallback questions - Flask server unavailable. Make sure to visit the ngrok URL in a browser first to bypass security warning.'
        });

    } finally {
        // Clean up temp file
        if (tempFilePath) {
            cleanupTempFile(tempFilePath);
        }
    }
});

/**
 * ROUTE 2: Check Answer and Analyze Progress
 * Uses Qwen-Universal-Teacher to evaluate and track progress
 * 
 * Request: POST /api/quiz/check-answer
 * Body: question_obj, user_choice, context
 * 
 * Forwards to Flask: POST /check_promotion
 * With params: text (question context), difficulty, history
 */
router.post('/check-answer', async (req, res) => {
    const { question_obj, user_choice, context, difficulty, history } = req.body;

    // Validate required fields
    if (!question_obj || user_choice === undefined) {
        return res.status(400).json({ 
            message: 'Missing required fields: question_obj, user_choice' 
        });
    }

    try {
        console.log(`📝 Checking answer with Qwen backend...`);
        
        // Prepare request to Qwen backend for progress analysis
        const flaskUrl = `${FLASK_API}/check_promotion`;
        console.log(`🚀 Forwarding to Qwen backend progress analyzer at: ${flaskUrl}`);

        const response = await fetch(flaskUrl, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'ngrok-skip-browser-warning': 'true'
            },
            body: JSON.stringify({
                text: context || question_obj.explanation || '',
                difficulty: difficulty || 'medium',
                history: history || ''
            }),
            timeout: 30000
        });

        console.log(`📊 Flask Response Status: ${response.status}`);
        const data = await response.json();

        if (!response.ok) {
            console.warn(`⚠️ Qwen backend progress check failed with status ${response.status}`);
            throw new Error(`Progress check error: ${data.message || response.statusText}`);
        }

        console.log('✅ Qwen backend progress analysis completed!');

        // Determine if answer is correct by comparing with question object
        const isCorrect = user_choice === question_obj.correct;

        // Return clean JSON response with grading result
        return res.json({
            is_correct: isCorrect,
            feedback: isCorrect ? 'Correct!' : 'Incorrect',
            explanation: question_obj.explanation || 'See question details',
            progress: data.progress || {},
            promotion_status: data.promotion_status || 'continue',
            model: 'Qwen-Universal-Teacher-v1'
        });

    } catch (error) {
        console.error('❌ Qwen Backend Progress Check Error:', error.message);

        // Fallback: Simple local grading
        const isCorrect = user_choice === question_obj.correct;
        
        return res.json({
            is_correct: isCorrect,
            feedback: isCorrect ? 'Correct!' : 'Incorrect',
            explanation: question_obj.explanation || 'See question details',
            error: error.message,
            message: 'Using local grading - Flask server unavailable'
        });
    }
});

export default router;
