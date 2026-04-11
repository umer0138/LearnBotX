// Test script for LearnBotX Backend API
// Run with: node test-api.js

const BASE_URL = 'http://localhost:5000';

// Colors for console output
const colors = {
    green: '\x1b[32m',
    red: '\x1b[31m',
    yellow: '\x1b[33m',
    blue: '\x1b[36m',
    reset: '\x1b[0m'
};

function log(color, message) {
    console.log(`${colors[color]}${message}${colors.reset}`);
}

async function testEndpoint(name, method, endpoint, body = null, token = null) {
    try {
        log('blue', `\n🧪 Testing: ${name}`);
        
        const options = {
            method,
            headers: {
                'Content-Type': 'application/json',
                ...(token && { 'Authorization': `Bearer ${token}` })
            },
            ...(body && { body: JSON.stringify(body) })
        };

        const response = await fetch(`${BASE_URL}${endpoint}`, options);
        const data = await response.json();

        if (response.ok) {
            log('green', `✅ SUCCESS (${response.status})`);
            console.log(JSON.stringify(data, null, 2));
            return { success: true, data };
        } else {
            log('red', `❌ FAILED (${response.status})`);
            console.log(JSON.stringify(data, null, 2));
            return { success: false, data };
        }
    } catch (error) {
        log('red', `❌ ERROR: ${error.message}`);
        return { success: false, error: error.message };
    }
}

async function runTests() {
    log('yellow', '═══════════════════════════════════════════');
    log('yellow', '   🤖 LearnBotX API Test Suite');
    log('yellow', '═══════════════════════════════════════════');

    let token = null;
    const testEmail = `test${Date.now()}@example.com`;

    // Test 1: Server Status
    await testEndpoint('Server Status', 'GET', '/');

    // Test 2: Register User
    const registerResult = await testEndpoint(
        'Register User',
        'POST',
        '/api/auth/register',
        {
            name: 'Test User',
            email: testEmail,
            password: 'password123',
            level: 'beginner'
        }
    );

    if (registerResult.success) {
        token = registerResult.data.token;
        log('green', `\n🔑 Got JWT Token: ${token.substring(0, 20)}...`);
    }

    // Test 3: Login
    await testEndpoint(
        'Login User',
        'POST',
        '/api/auth/login',
        {
            email: testEmail,
            password: 'password123'
        }
    );

    if (!token) {
        log('red', '\n❌ No token available. Stopping tests.');
        return;
    }

    // Test 4: Get Current User
    await testEndpoint('Get Current User', 'GET', '/api/auth/me', null, token);

    // Test 5: Send Chat Message
    const chatResult = await testEndpoint(
        'Send Chat Message',
        'POST',
        '/api/chat/message',
        {
            message: 'What are JavaScript closures?'
        },
        token
    );

    let chatId = null;
    if (chatResult.success) {
        chatId = chatResult.data.chatId;
    }

    // Test 6: Get Chat History
    await testEndpoint('Get Chat History', 'GET', '/api/chat/history', null, token);

    // Test 7: Get Progress
    await testEndpoint('Get User Progress', 'GET', '/api/progress', null, token);

    // Test 8: Get Notes
    await testEndpoint('Get Notes', 'GET', '/api/notes', null, token);

    // Test 9: Create Note
    await testEndpoint(
        'Create Note',
        'POST',
        '/api/notes',
        {
            title: 'Test Note',
            content: 'This is a test note about JavaScript closures.',
            tags: ['javascript', 'closures']
        },
        token
    );

    log('yellow', '\n═══════════════════════════════════════════');
    log('yellow', '   ✅ Test Suite Completed!');
    log('yellow', '═══════════════════════════════════════════\n');
}

// Run tests
log('green', '\n🚀 Starting API tests...\n');
runTests().catch(error => {
    log('red', `\n💥 Test suite failed: ${error.message}`);
    process.exit(1);
});
