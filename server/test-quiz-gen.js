import { GoogleGenerativeAI } from '@google/generative-ai';
import dotenv from 'dotenv';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

dotenv.config({ path: path.join(__dirname, '.env') });

async function testQuizGen() {
    const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY);
    
    // Try different model identifiers
    const modelsToTry = ['gemini-1.5-flash', 'gemini-1.5-flash-latest', 'gemini-pro'];
    
    for (const modelName of modelsToTry) {
        console.log(`\n🧪 Testing model: ${modelName}`);
        try {
            const model = genAI.getGenerativeModel({ 
                model: modelName,
                generationConfig: {
                    responseMimeType: "application/json",
                }
            });
            
            const difficulty = 'Hard';
            const textContext = "React is a JavaScript library for building user interfaces.";
            const prompt = `Generate 1 MCQ about React in JSON format: [{"question":"string", "options":["a","b","c","d"], "correct":0, "explanation":"string"}]`;

            const result = await model.generateContent([prompt, `CONTEXT: ${textContext}`]);
            console.log(`✅ ${modelName} works with JSON mode!`);
            const responseText = result.response.text();
            console.log(responseText);
            
            const quizArray = JSON.parse(responseText);
            console.log('📦 Parsed Successfully');
            return; // Success
        } catch (e) {
            console.error(`❌ ${modelName} failed:`, e.message);
        }
    }
}

testQuizGen();
