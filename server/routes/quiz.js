import express from 'express';
import multer from 'multer';
import { PDFParse } from 'pdf-parse';
import fs from 'fs';
import path from 'path';
import os from 'os';

const router = express.Router();
const upload = multer({ storage: multer.memoryStorage() });

/**
 * Generate a fallback learning path structure when Gemini/API fails
 * Creates a basic learning path with structured steps based on quiz content
 * Now includes ACTUAL QUIZ QUESTIONS in each module
 */
function generateFallbackLearningPath(quizQuestions) {
  if (!quizQuestions || quizQuestions.length === 0) {
    return null;
  }

  const numSteps = Math.min(5, Math.max(3, Math.ceil(quizQuestions.length / 2)));
  const stepsPerUnit = Math.ceil(quizQuestions.length / numSteps);
  
  const steps = [];
  for (let i = 0; i < numSteps; i++) {
    const startIdx = i * stepsPerUnit;
    const endIdx = Math.min(startIdx + stepsPerUnit, quizQuestions.length);
    const topicQuestions = quizQuestions.slice(startIdx, endIdx);
    
    steps.push({
      step_number: i + 1,
      title: `Topic Module ${i + 1}`,
      description: `Master the core concepts from questions ${startIdx + 1}-${endIdx}`,
      topics: topicQuestions.map((q, idx) => ({
        topic_name: `Concept ${idx + 1}`,
        description: q.question ? q.question.substring(0, 60) + '...' : 'Learn key concepts'
      })),
      difficulty: 'Intermediate',
      estimated_hours: 0.5 + (topicQuestions.length * 0.25),
      progress_percent: 0,
      status: i === 0 ? 'in_progress' : (i > 0 ? 'locked' : 'completed'),
      xp_reward: 100 * (i + 1),
      // **IMPORTANT: Include actual quiz questions in the module**
      questions: topicQuestions.map((q, idx) => ({
        question_number: startIdx + idx + 1,
        question: q.question,
        options: q.options,
        correct_answer: q.correct,
        explanation: q.explanation
      })),
      tips: [
        'Review the concept carefully',
        'Take notes while learning',
        'Practice with similar problems'
      ]
    });
  }

  return {
    overall_progress: {
      total_steps: numSteps,
      completed_steps: 0,
      in_progress_steps: 1,
      locked_steps: numSteps - 1,
      total_xp: steps.reduce((sum, s) => sum + s.xp_reward, 0),
      xp_earned: 0,
      completion_percentage: 0,
      current_level: 1
    },
    steps: steps,
    generated_at: new Date().toISOString(),
    source: 'fallback'
  };
}

/**
 * LearnBotX Orchestration Agent
 * Coordinates with Qwen-Universal-Teacher Python Flask server (Kaggle Notebook)
 * 
 * Endpoints:
 * - POST /generate: Generate quiz from PDF using Qwen-Universal-Teacher
 * - POST /check_promotion: Check answer and analyze progress
 */

const FLASK_API = (process.env.FLASK_API_URL || 'https://untidy-carload-freebie.ngrok-free.dev').replace(/\/$/, '');

// ⚠️ PRODUCTION MODE: NO DEMO QUESTIONS
// All quiz generation must come from Qwen backend or return errors to frontend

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
                'ngrok-skip-browser-warning': '69420'
            },
            body: JSON.stringify({
                text: textContent,
                difficulty: difficulty,
                history: history
            }),
            timeout: 45000 // Kaggle notebook can take time for processing
        });

        console.log(`📊 Flask Response Status: ${response.status}`);
        
        const data = await response.json();

        // Handle Flask response format: {status: "success", quiz: [...]}
        if (data.status === 'error') {
            console.warn(`⚠️ Flask backend error: ${data.message}`);
            throw new Error(`Flask error: ${data.message}`);
        }

        if (!response.ok) {
            console.warn(`⚠️ Flask backend failed with status ${response.status}`);
            throw new Error(`HTTP ${response.status}: ${data.message || response.statusText}`);
        }

        console.log('✅ Qwen backend generated quiz successfully!');
        console.log('📥 Raw Flask Response:', JSON.stringify(data).substring(0, 500));
        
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
        
        // Normalize quiz data from Flask - Flask returns {status: "success", quiz: [...]}
        let quizData = parsedData.quiz || parsedData.questions || [];
        console.log(`📊 Quiz data type: ${typeof quizData}, is array: ${Array.isArray(quizData)}`);
        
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
        
        // Extract learning path from Flask response (can be null if Gemini failed)
        let learningPath = data.learning_path || null;
        
        // If learning path is not in response, generate a basic one from quiz structure
        if (!learningPath && data.quiz && Array.isArray(data.quiz)) {
          console.log('⚠️ No learning path from Gemini - generating fallback learning path structure');
          learningPath = generateFallbackLearningPath(data.quiz);
        }
        
        console.log(`📚 Learning path included:`, learningPath ? 'yes' : 'no (Gemini failed, no fallback generated)');
        
        // Return clean JSON response with both quiz and learning_path
        return res.json({
            quiz: normalizedQuiz,
            learning_path: learningPath,
            source: 'qwen',
            model: data.model || 'Qwen-Universal-Teacher-v1'
        });

    } catch (error) {
        console.error('❌ Flask Backend Connection Failed:', error.message);
        console.error('Full Error:', error);
        
        // Build detailed error message
        let errorReason = 'Unknown error occurred';
        
        if (error.message.includes('ECONNREFUSED')) {
            errorReason = `Connection refused. Flask backend is not running on ${FLASK_API}. Make sure your Kaggle Notebook Flask app is running.`;
        } else if (error.message.includes('ENOTFOUND') || error.message.includes('getaddrinfo')) {
            errorReason = `Cannot resolve host. Check your ngrok URL: ${FLASK_API}. The URL may have expired or be incorrect.`;
        } else if (error.message.includes('ETIMEDOUT')) {
            errorReason = `Connection timeout. The Flask backend at ${FLASK_API} is not responding. Check if the Kaggle Notebook is still running.`;
        } else if (error.message.includes('401') || error.message.includes('403')) {
            errorReason = `Access denied. The Flask backend is rejecting requests. Check CORS configuration and ngrok settings.`;
        } else if (error.message.includes('500') || error.message.includes('502') || error.message.includes('503')) {
            errorReason = `Flask backend error (${error.message}). Check the Kaggle Notebook logs for details.`;
        } else {
            errorReason = error.message;
        }
        
        console.error(`📍 Flask API URL: ${FLASK_API}`);
        console.error(`🔗 Error Reason: ${errorReason}`);
        
        // Return error response instead of demo questions
        return res.status(503).json({
            error: 'Backend Disconnected',
            message: '❌ Your backend is disconnected. Quiz generation is currently unavailable.',
            reason: errorReason,
            details: {
                flask_api_url: FLASK_API,
                error_type: error.code || error.name,
                timestamp: new Date().toISOString()
            },
            troubleshooting: [
                '1. Make sure your Kaggle Notebook Flask app is running',
                '2. Verify the ngrok URL is correct in server/.env (FLASK_API_URL)',
                `3. Current ngrok URL: ${FLASK_API}`,
                '4. Check Kaggle Notebook logs for any errors',
                '5. Restart the Kaggle Flask app and update the ngrok URL in .env if it changed'
            ]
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
                'ngrok-skip-browser-warning': '69420'
            },
            body: JSON.stringify({
                text: context || question_obj.explanation || '',
                difficulty: difficulty || 'medium',
                history: Array.isArray(history) ? history : []
            }),
            timeout: 30000
        });

        console.log(`📊 Flask Response Status: ${response.status}`);
        const data = await response.json();

        // Handle Flask response format
        if (data.status === 'error') {
            console.warn(`⚠️ Flask progress check error: ${data.message}`);
            throw new Error(`Flask error: ${data.message}`);
        }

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
