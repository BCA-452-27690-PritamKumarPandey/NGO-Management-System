import express from 'express';
import { sendOTPEmail } from '../../utils/email.js';

const router = express.Router();

// Test OTP endpoint
router.post('/otp', async (req, res) => {
  try {
    const { email, otp } = req.body;
    
    if (!email || !otp) {
      return res.status(400).json({ message: 'Email and OTP are required' });
    }

    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(email)) {
      return res.status(400).json({ message: 'Invalid email format' });
    }

    await sendOTPEmail(email, otp, 'test');
    
    res.json({ 
      message: 'OTP test email sent successfully!',
      otp: otp,
      email: email
    });
  } catch (error) {
    console.error('OTP test error:', error);
    res.status(500).json({ 
      message: 'OTP test failed', 
      error: error.message 
    });
  }
});

export default router;
