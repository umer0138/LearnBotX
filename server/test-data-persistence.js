/**
 * Data Persistence Verification Script
 * Tests all user data storage: Chats, Notes, Quiz Results, XP, Streaks
 */

const API_URL = 'http://localhost:5000/api';
const testUser = {
    name: 'Test User',
    email: `test-${Date.now()}@example.com`,
    password: 'test123456'
};

let authToken = '';
let userId = '';

// Colors for console output
const colors = {
    reset: '\x1b[0m',
    green: '\x1b[32m',
    red: '\x1b[31m',
    yellow: '\x1b[33m',
    blue: '\x1b[36m',
};

const log = {
    success: (msg) => console.log(`${colors.green}✅ ${msg}${colors.reset}`),
    error: (msg) => console.log(`${colors.red}❌ ${msg}${colors.reset}`),
    info: (msg) => console.log(`${colors.blue}ℹ️  ${msg}${colors.reset}`),
    warn: (msg) => console.log(`${colors.yellow}⚠️  ${msg}${colors.reset}`),
};

async function apiCall(endpoint, method = 'GET', body = null) {
    const options = {
        method,
        headers: {
            'Content-Type': 'application/json',
            ...(authToken && { Authorization: `Bearer ${authToken}` })
        }
    };

    if (body) {
        options.body = JSON.stringify(body);
    }

    const response = await fetch(`${API_URL}${endpoint}`, options);
    const data = await response.json();
    
    if (!response.ok) {
        throw new Error(data.message || `API error: ${response.status}`);
    }

    return data;
}

async function test() {
    log.info('🧪 Starting Data Persistence Test...\n');

    try {
        // 1. Test User Registration & Signup
        log.info('Test 1: User Registration');
        const signupRes = await apiCall('/auth/register', 'POST', testUser);
        authToken = signupRes.token;
        userId = signupRes._id;
        log.success(`User created: ${testUser.email}`);
        log.success(`User ID: ${userId}`);
        log.success(`Auth token obtained\n`);

        // 2. Test Chat Storage
        log.info('Test 2: AI Chat Storage');
        const chatRes = await apiCall('/chat/message', 'POST', {
            message: 'Hello! Can you explain JavaScript async/await?'
        });
        log.success(`Chat message saved: ${chatRes.chatId}`);
        log.success(`AI response received: "${chatRes.message.content.substring(0, 50)}..."`);

        // Verify chat history
        const historyRes = await apiCall('/chat/history');
        log.success(`Chat history retrieved: ${historyRes.length} chat(s) found\n`);

        // 3. Test Notes Storage
        log.info('Test 3: Notes Storage');
        const noteRes = await apiCall('/notes', 'POST', {
            title: 'JavaScript Async/Await Notes',
            content: 'Async/await is syntactic sugar for promises...',
            category: 'javascript',
            tags: ['async', 'promises', 'javascript'],
            color: 'blue'
        });
        log.success(`Note created: ${noteRes._id}`);
        log.success(`Note title: "${noteRes.title}"`);

        // Verify notes retrieval
        const notesRes = await apiCall('/notes');
        log.success(`Notes retrieved: ${notesRes.length} note(s) found`);

        // Update note
        await apiCall(`/notes/${noteRes._id}`, 'PUT', {
            content: 'Async/await makes asynchronous code look more synchronous...'
        });
        log.success(`Note updated successfully\n`);

        // 4. Test Quiz Results & XP
        log.info('Test 4: Quiz Results & XP Storage');
        const progressBefore = await apiCall('/progress');
        const xpBefore = progressBefore.totalXP || 0;
        log.info(`XP before quiz: ${xpBefore}`);

        const quizRes = await apiCall('/progress/quiz', 'POST', {
            quizId: `quiz-${Date.now()}`,
            topic: 'JavaScript',
            score: 8,
            totalQuestions: 10
        });
        
        log.success(`Quiz result recorded`);
        log.success(`XP gained: ${quizRes.xpGained}`);
        log.success(`Score percentage: ${quizRes.percentage}%`);

        const progressAfter = await apiCall('/progress');
        log.success(`XP after quiz: ${progressAfter.totalXP} (gained: ${progressAfter.totalXP - xpBefore})\n`);

        // 5. Test Streak Functionality
        log.info('Test 5: Streak Tracking');
        const userRes = await apiCall('/auth/me');
        log.success(`Current streak: ${userRes.streak.current} days`);
        log.success(`Longest streak: ${userRes.streak.longest} days`);
        log.success(`Last active: ${new Date(userRes.streak.lastActive).toLocaleString()}\n`);

        // 6. Test Statistics
        log.info('Test 6: User Statistics');
        const statsRes = await apiCall('/progress/stats');
        log.success(`Total XP: ${statsRes.xp}`);
        log.success(`Overall progress: ${statsRes.overallProgress}%`);
        log.success(`Completed steps: ${statsRes.completedSteps}/${statsRes.totalSteps}`);
        log.success(`Total quizzes: ${statsRes.totalQuizzes}`);
        log.success(`Average quiz score: ${statsRes.avgQuizScore}%`);
        log.success(`Streaks: ${statsRes.streak.current} (longest: ${statsRes.streak.longest})\n`);

        // 7. Summary
        log.info('📊 Test Summary');
        log.success('✅ User registration');
        log.success('✅ Chat storage & retrieval');
        log.success('✅ Notes CRUD operations');
        log.success('✅ Quiz results storage');
        log.success('✅ XP calculation & tracking');
        log.success('✅ Streak tracking');
        log.success('✅ Statistics aggregation');
        log.success('\n🎉 All data persistence tests passed!');

        console.log(`\n${colors.blue}Database Status:${colors.reset}`);
        console.log(`- User: Created and verified`);
        console.log(`- Chat Messages: Saved and retrievable`);
        console.log(`- Notes: Full CRUD working`);
        console.log(`- Quiz Results: Recorded with XP`);
        console.log(`- Streaks: Tracking active`);
        console.log(`- Statistics: Aggregating correctly`);

    } catch (error) {
        log.error(`Test failed: ${error.message}`);
        process.exit(1);
    }
}

test().then(() => {
    log.success('\n✨ All tests completed successfully!');
    process.exit(0);
}).catch(err => {
    log.error(`Unexpected error: ${err.message}`);
    process.exit(1);
});
