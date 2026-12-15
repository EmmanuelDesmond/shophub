const assert = require('node:assert/strict');
const { test } = require('node:test');
const User = require('../src/models/User');
const { sendPasswordResetEmail } = require('../src/utils/email');

test('passwordless provider accounts reject password authentication', async () => {
    const comparePassword = User.config.methods.comparePassword;
    const matches = await comparePassword.call({ passwordHash: undefined, password: undefined }, 'unused-password');

    assert.equal(matches, false);
});

test('password reset email reports missing SMTP configuration', async () => {
    const previousUser = process.env.EMAIL_USER;
    const previousPass = process.env.EMAIL_PASS;
    delete process.env.EMAIL_USER;
    delete process.env.EMAIL_PASS;

    try {
        await assert.rejects(
            sendPasswordResetEmail({
                to: 'customer@example.com',
                name: 'Customer',
                resetUrl: 'https://example.com/reset-password?token=test'
            }),
            /EMAIL_USER and EMAIL_PASS/
        );
    } finally {
        if (previousUser === undefined) delete process.env.EMAIL_USER;
        else process.env.EMAIL_USER = previousUser;
        if (previousPass === undefined) delete process.env.EMAIL_PASS;
        else process.env.EMAIL_PASS = previousPass;
    }
});
