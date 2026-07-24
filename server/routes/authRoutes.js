import express from 'express';
import rateLimit from 'express-rate-limit';
import {
  registerUser,
  loginUser,
  getMe,
  verifyEmailOtp,
  resendOtp,
  forgotPassword,
  resetPassword,
  googleAuth,
} from '../controllers/authController.js';
import { protect } from '../middleware/auth.js';

const router = express.Router();

// Limit login attempts to slow down brute-force guessing
const loginLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 20,
  message: { success: false, message: 'Too many login attempts. Please try again later.' },
  standardHeaders: true,
  legacyHeaders: false,
});

// Limit how often an OTP email can be requested (registration resend,
// forgot-password) to slow down spamming a mailbox or brute-forcing codes.
const otpRequestLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 5,
  message: { success: false, message: 'Too many requests. Please try again later.' },
  standardHeaders: true,
  legacyHeaders: false,
});

// Limit OTP verification attempts to slow down guessing a 6-digit code.
const otpVerifyLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 10,
  message: { success: false, message: 'Too many attempts. Please try again later.' },
  standardHeaders: true,
  legacyHeaders: false,
});

router.post('/register', registerUser);
router.post('/login', loginLimiter, loginUser);
router.post('/google', loginLimiter, googleAuth);
router.get('/me', protect, getMe);

router.post('/verify-email', otpVerifyLimiter, verifyEmailOtp);
router.post('/resend-otp', otpRequestLimiter, resendOtp);
router.post('/forgot-password', otpRequestLimiter, forgotPassword);
router.post('/reset-password', otpVerifyLimiter, resetPassword);

export default router;