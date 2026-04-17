import express from 'express';
import { upload as memoryUpload } from '../controllers/uploadController.js';
import {
  registerUser,
  loginUser,
  getProfile,
  updateProfile,
  changePassword,
  uploadProfilePhoto,
  verifyEmail,
  forgotPassword,
  resetPassword,
  getGoogleAuth,
  googleCallback,
  linkGoogle,
  unlinkGoogle,
  requestLoginOtp,
  loginWithOtp,
  verifyRegisterOtp,
  getAllUsersForAdmin,
} from "../controllers/authController.js";
import { authMiddleware } from "../../middleware/authMiddleware.js";

const router = express.Router();

// Health check endpoint
router.get('/health', (req, res) => {
  res.json({ status: "OK", message: "Auth routes are working" });
});

router.post("/register", registerUser);
router.post("/login", loginUser);
router.get('/verify-email', verifyEmail);
router.post('/forgot-password', forgotPassword);
router.post('/reset-password', resetPassword);
router.post('/request-otp', requestLoginOtp);
router.post('/login-otp', loginWithOtp);
router.post('/verify-register-otp', verifyRegisterOtp);

// Google OAuth routes
router.get('/google', getGoogleAuth);
router.get('/google/callback', googleCallback);
router.post('/google/link', authMiddleware, linkGoogle);
router.post('/google/unlink', authMiddleware, unlinkGoogle);

// use memory storage upload (Cloudinary stream)

// Protected routes
router.get('/me', authMiddleware, getProfile);
router.get('/users', authMiddleware, getAllUsersForAdmin);
router.put('/update', authMiddleware, updateProfile);
router.post('/change-password', authMiddleware, changePassword);
router.post('/photo', authMiddleware, memoryUpload.single('photo'), uploadProfilePhoto);

export default router;
