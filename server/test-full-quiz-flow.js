import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

async function testFullQuizFlow() {
    console.log('🧪 Starting Full Quiz Flow Test...');
    
    const API_URL = 'http://localhost:5000/api/quiz/generate-from-pdf';
    const filePath = path.join(__dirname, 'sample.pdf');
    
    if (!fs.existsSync(filePath)) {
        console.error('❌ sample.pdf not found!');
        return;
    }

    const formData = new FormData();
    const blob = new Blob([fs.readFileSync(filePath)], { type: 'application/pdf' });
    formData.append('pdf', blob, 'sample.pdf');
    formData.append('tier', 'Easy');

    console.log(`📡 Sending request to ${API_URL}...`);
    
    try {
        const response = await fetch(API_URL, {
            method: 'POST',
            body: formData
        });

        console.log(`📊 Status: ${response.status} ${response.statusText}`);
        
        const data = await response.json();
        
        if (response.ok) {
            console.log('✅ SUCCESS! Received Quiz:');
            console.log(JSON.stringify(data, null, 2));
        } else {
            console.error('❌ FAILURE! Error message:');
            console.log(JSON.stringify(data, null, 2));
        }
    } catch (error) {
        console.error('❌ CONNECTION ERROR:', error.message);
    }
}

testFullQuizFlow();
