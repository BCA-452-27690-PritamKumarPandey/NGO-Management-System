import { google } from 'googleapis';
import User from '../models/User.js';
import jwt from 'jsonwebtoken';
import crypto from 'crypto';

// Google OAuth configuration
const oauth2Client = new google.auth.OAuth2(
    process.env.GOOGLE_CLIENT_ID,
    process.env.GOOGLE_CLIENT_SECRET,
    `${process.env.BACKEND_URL || 'http://localhost:5000'}/api/auth/google/callback`
);

// Generate Google OAuth URL
export const getGoogleAuthUrl = () => {
    const scopes = [
        'https://www.googleapis.com/auth/userinfo.email',
        'https://www.googleapis.com/auth/userinfo.profile'
    ];

    return oauth2Client.generateAuthUrl({
        access_type: 'offline',
        prompt: 'consent',
        scope: scopes
    });
};

// Handle Google OAuth callback
export const handleGoogleCallback = async (code) => {
    try {
        // Exchange authorization code for tokens
        const { tokens } = await oauth2Client.getToken(code);
        oauth2Client.setCredentials(tokens);

        // Get user info from Google
        const oauth2 = google.oauth2({ version: 'v2', auth: oauth2Client });
        const { data } = await oauth2.userinfo.get();

        // Check if user exists
        let user = await User.findOne({ email: data.email });

        if (user) {
            // Existing user - update Google info if not already linked
            if (!user.googleId) {
                user.googleId = data.id;
                user.isVerified = true; // Google users are pre-verified
                await user.save();
            }
        } else {
            // New user - create account
            user = new User({
                name: data.name,
                email: data.email,
                googleId: data.id,
                isVerified: true, // Google users are pre-verified
                role: 'Donor', // Default role for Google sign-in
                phone: 1234567890, // Default phone for Google users
                location: 'Not specified', // Default location for Google users
                profilePhoto: data.picture
            });
            await user.save();
        }

        // Generate JWT token
        const token = jwt.sign(
            { 
                userId: user._id, 
                email: user.email, 
                role: user.role 
            },
            process.env.JWT_SECRET || 'your-secret-key',
            { expiresIn: '7d' }
        );

        return {
            token,
            user: {
                _id: user._id,
                name: user.name,
                email: user.email,
                role: user.role,
                isVerified: user.isVerified,
                profilePhoto: user.profilePhoto,
                phone: user.phone,
                location: user.location
            }
        };
    } catch (error) {
        console.error('Google OAuth error:', error);
        throw new Error('Failed to authenticate with Google');
    }
};

// Link Google account to existing user
export const linkGoogleAccount = async (userId, googleId) => {
    try {
        const user = await User.findById(userId);
        if (!user) {
            throw new Error('User not found');
        }

        user.googleId = googleId;
        await user.save();

        return { message: 'Google account linked successfully' };
    } catch (error) {
        console.error('Link Google account error:', error);
        throw new Error('Failed to link Google account');
    }
};

// Unlink Google account
export const unlinkGoogleAccount = async (userId) => {
    try {
        const user = await User.findById(userId);
        if (!user) {
            throw new Error('User not found');
        }

        if (!user.googleId) {
            throw new Error('No Google account linked');
        }

        user.googleId = undefined;
        await user.save();

        return { message: 'Google account unlinked successfully' };
    } catch (error) {
        console.error('Unlink Google account error:', error);
        throw new Error('Failed to unlink Google account');
    }
};
