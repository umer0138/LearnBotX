/**
 * Test Change Password Functionality
 * Run this after the backend is running
 */

const API_URL = 'http://localhost:5000/api';

const colors = {
    green: '\x1b[32m',
    red: '\x1b[31m',
    yellow: '\x1b[33m',
    reset: '\x1b[0m',
};

const log = {
    success: (msg) => console.log(`${colors.green}✅ ${msg}${colors.reset}`),
    error: (msg) => console.log(`${colors.red}❌ ${msg}${colors.reset}`),
    info: (msg) => console.log(`${colors.yellow}ℹ️  ${msg}${colors.reset}`),
};

async function testChangePassword() {
    log.info('🧪 Testing Change Password Functionality\n');

    try {
        // Step 1: Register new user
        log.info('Step 1: Registering test user');
        const testUser = {
            name: 'Password Test User',
            email: `test-pwd-${Date.now()}@example.com`,
            password: 'oldpassword123',
            level: 'beginner'
        };

        const registerRes = await fetch(`${API_URL}/auth/register`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(testUser)
        });
        
        const registerData = await registerRes.json();
        
        if (!registerRes.ok) {
            throw new Error(registerData.message || 'Registration failed');
        }

        const token = registerData.token;
        log.success(`User registered: ${testUser.email}`);

        // Step 2: Test correct password change
        log.info('\nStep 2: Changing password (correct flow)');
        const changeRes = await fetch(`${API_URL}/auth/change-password`, {
            method: 'PUT',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${token}`
            },
            body: JSON.stringify({
                currentPassword: 'oldpassword123',
                newPassword: 'newpassword456'
            })
        });

        const changeData = await changeRes.json();

        if (!changeRes.ok) {
            throw new Error(changeData.message || 'Password change failed');
        }

        log.success('Password changed successfully');
        log.success(`Message: ${changeData.message}`);

        // Step 3: Test login with new password
        log.info('\nStep 3: Verifying new password with login');
        const loginRes = await fetch(`${API_URL}/auth/login`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                email: testUser.email,
                password: 'newpassword456'
            })
        });

        const loginData = await loginRes.json();

        if (!loginRes.ok) {
            throw new Error(loginData.message || 'Login with new password failed');
        }

        log.success('Login with new password successful');
        log.success(`User: ${loginData.name} (${loginData.email})`);

        // Step 4: Test with old password (should fail)
        log.info('\nStep 4: Verifying old password no longer works');
        const oldLoginRes = await fetch(`${API_URL}/auth/login`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                email: testUser.email,
                password: 'oldpassword123'
            })
        });

        const oldLoginData = await oldLoginRes.json();

        if (oldLoginRes.ok) {
            throw new Error('Old password should not work!');
        }

        log.success('Old password correctly rejected');

        // Step 5: Test invalid password change scenarios
        log.info('\nStep 5: Testing validation scenarios');
        
        // Test 5a: Wrong current password
        const wrongPwdRes = await fetch(`${API_URL}/auth/change-password`, {
            method: 'PUT',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${token}`
            },
            body: JSON.stringify({
                currentPassword: 'wrongpassword',
                newPassword: 'another123'
            })
        });

        const wrongPwdData = await wrongPwdRes.json();

        if (wrongPwdRes.ok) {
            throw new Error('Should reject wrong current password');
        }

        log.success('✓ Correctly rejected wrong current password');

        // Test 5b: Short password
        const shortPwdRes = await fetch(`${API_URL}/auth/change-password`, {
            method: 'PUT',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${token}`
            },
            body: JSON.stringify({
                currentPassword: 'newpassword456',
                newPassword: 'short'
            })
        });

        const shortPwdData = await shortPwdRes.json();

        if (shortPwdRes.ok) {
            throw new Error('Should reject password shorter than 6 chars');
        }

        log.success('✓ Correctly rejected short password (<6 chars)');

        // Test 5c: Missing fields
        const missingRes = await fetch(`${API_URL}/auth/change-password`, {
            method: 'PUT',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${token}`
            },
            body: JSON.stringify({
                currentPassword: 'newpassword456'
                // Missing newPassword
            })
        });

        const missingData = await missingRes.json();

        if (missingRes.ok) {
            throw new Error('Should reject missing fields');
        }

        log.success('✓ Correctly rejected missing fields');

        console.log(`\n${colors.green}🎉 ALL TESTS PASSED!${colors.reset}`);
        console.log(`
Summary:
✅ User registration works
✅ Password change endpoint functional
✅ New password validates correctly
✅ Old password no longer works
✅ Wrong current password rejected
✅ Short password rejected
✅ Missing fields rejected

Status: CHANGE PASSWORD FEATURE IS PRODUCTION READY ✓
        `);

    } catch (error) {
        log.error(`Test failed: ${error.message}`);
        process.exit(1);
    }
}

testChangePassword().then(() => {
    process.exit(0);
}).catch(err => {
    log.error(`Unexpected error: ${err.message}`);
    process.exit(1);
});
