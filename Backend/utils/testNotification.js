import { createNotification } from '../utils/notifications.js';
import User from '../models/User.js';

// Test function to verify notification system
export const testNotificationSystem = async (req, res) => {
    try {
        // Find a test user (admin or any user)
        const testUser = await User.findOne().limit(1);
        if (!testUser) {
            return res.status(404).json({ message: 'No users found in database' });
        }

        const results = {
            verificationEmail: false,
            donationEmail: false,
            completionEmail: false,
            verificationEmail: false,
            resetPasswordEmail: false,
            inAppNotification: false,
            basicEmailNotification: false
        };

        // Test 1: Verification email template
        try {
            const testVerifyUrl = `${process.env.APP_URL || 'http://localhost:3000'}/verified?token=test123&id=${testUser._id}`;
            await sendMail({
                to: testUser.email,
                subject: 'Test: Email Verification Template',
                html: verificationEmailHtml(testUser.name, testVerifyUrl)
            });
            results.verificationEmail = true;
        } catch (error) {
            console.error('Verification email test failed:', error.message);
        }

        // Test 2: Donation created email template
        try {
            await sendMail({
                to: testUser.email,
                subject: 'Test: Donation Created Template',
                html: donationCreatedEmailHtml(testUser.name, 'Test Donor', 'DON123', 'Food Items', '5 boxes')
            });
            results.donationEmail = true;
        } catch (error) {
            console.error('Donation email test failed:', error.message);
        }

        // Test 3: Donation completed email template
        try {
            await sendMail({
                to: testUser.email,
                subject: 'Test: Donation Completed Template',
                html: donationCompletedEmailHtml(testUser.name, 'DON123', 'Test Volunteer')
            });
            results.completionEmail = true;
        } catch (error) {
            console.error('Completion email test failed:', error.message);
        }

        // Test 4: Donation verified email template
        try {
            await sendMail({
                to: testUser.email,
                subject: 'Test: Donation Verified Template',
                html: donationVerifiedEmailHtml(testUser.name, 'DON123', 'Test Volunteer')
            });
            results.verificationEmail = true;
        } catch (error) {
            console.error('Verification email test failed:', error.message);
        }

        // Test 5: Reset password email template
        try {
            const testResetUrl = `${process.env.APP_URL || 'http://localhost:3000'}/reset-password?token=test123456789abcdef&id=${testUser._id}`;
            await sendMail({
                to: testUser.email,
                subject: 'Test: Password Reset Template',
                html: resetPasswordEmailHtml(testUser.name, testResetUrl)
            });
            results.resetPasswordEmail = true;
        } catch (error) {
            console.error('Reset password email test failed:', error.message);
        }

        // Test 6: In-app notification
        try {
            const inAppNotification = await createNotification({
                recipientId: testUser._id,
                title: 'Test In-App Notification',
                message: 'This is a test notification to verify in-app system is working.',
                type: 'test',
                data: { test: true },
                channel: 'inapp'
            });
            results.inAppNotification = !!inAppNotification;
        } catch (error) {
            console.error('In-app notification test failed:', error.message);
        }

        // Test 7: Basic email notification
        try {
            const emailNotification = await createNotification({
                recipientId: testUser._id,
                title: 'Test Basic Email Notification',
                message: 'This is a test email notification to verify basic email system is working.',
                type: 'test',
                data: { test: true },
                channel: 'email'
            });
            results.basicEmailNotification = !!emailNotification;
        } catch (error) {
            console.error('Basic email notification test failed:', error.message);
        }

        res.json({
            message: 'Email and notification system test completed',
            results,
            testUser: {
                name: testUser.name,
                email: testUser.email
            },
            summary: {
                totalTests: 7,
                passed: Object.values(results).filter(Boolean).length,
                failed: Object.values(results).filter(v => !v).length
            }
        });
    } catch (error) {
        console.error('Test notification failed:', error);
        res.status(500).json({ 
            message: 'Test failed', 
            error: error.message 
        });
    }
};
