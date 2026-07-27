import User from '../models/User.js';
import generateToken from '../utils/generateToken.js';
import asyncHandler from '../utils/asyncHandler.js';
import sendEmail from '../utils/sendEmail.js';
import { OAuth2Client } from 'google-auth-library';
import {
  generateOtp,
  hashOtp,
  registrationOtpTemplate,
  resetPasswordOtpTemplate,
} from '../utils/otp.js';

const googleClient = new OAuth2Client(process.env.GOOGLE_CLIENT_ID);

// Wraps sendEmail so a low-level failure (SMTP/network/DNS error) never
// reaches the client as a raw system error message. The real error is
// logged server-side for debugging; the client only ever sees a clean,
// generic message.
const sendMailSafely = async (message) => {
  try {
    await sendEmail(message);
  } catch (err) {
    console.error('sendEmail failed:', err);
    const genericErr = new Error(
      'Could not send email right now. Please try again in a moment.'
    );
    genericErr.statusCode = 502;
    throw genericErr;
  }
};

// @route   POST /api/auth/register
// @access  Public
export const registerUser = asyncHandler(async (req, res) => {
  const { name, email, password, role, bio } = req.body;

  if (!name || !email || !password) {
    res.status(400);
    throw new Error('Please provide name, email and password');
  }

  if (password.length < 6) {
    res.status(400);
    throw new Error('Password must be at least 6 characters');
  }

  // Public signup can only choose 'student' or 'instructor'. Admin accounts
  // are never created through this route.
  const requestedRole = role === 'instructor' ? 'instructor' : 'student';

  const existingUser = await User.findOne({ email: email.toLowerCase() });
  if (existingUser) {
    res.status(400);
    throw new Error('An account with this email already exists');
  }

  const user = await User.create({
    name,
    email,
    password,
    role: requestedRole,
    instructorStatus: requestedRole === 'instructor' ? 'pending' : 'none',
    bio: requestedRole === 'instructor' ? bio || '' : '',
    isVerified: false,
  });

  // Account is created but stays unverified until the emailed OTP is confirmed.
  const { code, hash, expiresAt } = generateOtp();
  user.otpHash = hash;
  user.otpPurpose = 'verify-email';
  user.otpExpires = expiresAt;
  await user.save();

  try {
    const { subject, html, text } = registrationOtpTemplate(user.name, code);
    await sendEmail({ to: user.email, subject, html, text });
  } catch (err) {
    console.error('sendEmail failed:', err);
    // Roll back the account if we can't actually deliver the OTP, so the
    // person isn't stuck with an unverifiable, unusable account.
    await User.findByIdAndDelete(user._id);
    res.status(502);
    throw new Error('Could not send verification email. Please try again.');
  }

  res.status(201).json({
    success: true,
    requiresVerification: true,
    message: 'Account created. Please check your email for a verification code.',
    email: user.email,
  });
});

// @route   POST /api/auth/verify-email
// @access  Public
export const verifyEmailOtp = asyncHandler(async (req, res) => {
  const { email, otp } = req.body;

  if (!email || !otp) {
    res.status(400);
    throw new Error('Please provide your email and the verification code');
  }

  const user = await User.findOne({ email: email.toLowerCase() }).select(
    '+otpHash +otpPurpose +otpExpires'
  );

  if (!user) {
    res.status(404);
    throw new Error('No account found with this email');
  }

  if (user.isVerified) {
    return res.json({
      success: true,
      message: 'Account already verified. You can log in.',
      alreadyVerified: true,
    });
  }

  if (
    user.otpPurpose !== 'verify-email' ||
    !user.otpHash ||
    !user.otpExpires ||
    user.otpExpires < new Date()
  ) {
    res.status(400);
    throw new Error('This code has expired. Please request a new one.');
  }

  if (hashOtp(otp) !== user.otpHash) {
    res.status(400);
    throw new Error('Invalid verification code');
  }

  user.isVerified = true;
  user.otpHash = undefined;
  user.otpPurpose = null;
  user.otpExpires = undefined;
  await user.save();

  res.json({
    success: true,
    message: 'Email verified successfully.',
    token: generateToken(user._id, user.role),
    user: {
      id: user._id,
      name: user.name,
      email: user.email,
      role: user.role,
      instructorStatus: user.instructorStatus,
    },
  });
});

// @route   POST /api/auth/resend-otp
// @access  Public
export const resendOtp = asyncHandler(async (req, res) => {
  const { email, purpose } = req.body;

  if (!email || !['verify-email', 'reset-password'].includes(purpose)) {
    res.status(400);
    throw new Error('Please provide your email and a valid purpose');
  }

  const user = await User.findOne({ email: email.toLowerCase() });

  // Don't reveal whether the account exists for the reset-password case.
  if (!user) {
    if (purpose === 'reset-password') {
      return res.json({
        success: true,
        message: 'If an account exists for this email, a new code has been sent.',
      });
    }
    res.status(404);
    throw new Error('No account found with this email');
  }

  if (purpose === 'verify-email' && user.isVerified) {
    return res.json({
      success: true,
      message: 'This account is already verified. You can log in.',
      alreadyVerified: true,
    });
  }

  const { code, hash, expiresAt } = generateOtp();
  user.otpHash = hash;
  user.otpPurpose = purpose;
  user.otpExpires = expiresAt;
  await user.save();

  const { subject, html, text } =
    purpose === 'verify-email'
      ? registrationOtpTemplate(user.name, code)
      : resetPasswordOtpTemplate(user.name, code);

  await sendMailSafely({ to: user.email, subject, html, text });

  res.json({
    success: true,
    message: 'A new verification code has been sent to your email.',
  });
});

// @route   POST /api/auth/forgot-password
// @access  Public
export const forgotPassword = asyncHandler(async (req, res) => {
  const { email } = req.body;

  if (!email) {
    res.status(400);
    throw new Error('Please provide your email');
  }

  const user = await User.findOne({ email: email.toLowerCase() });

  // Always respond the same way whether or not the account exists, so this
  // endpoint can't be used to probe which emails are registered.
  if (!user) {
    return res.json({
      success: true,
      message: 'If an account exists for this email, a reset code has been sent.',
    });
  }

  const { code, hash, expiresAt } = generateOtp();
  user.otpHash = hash;
  user.otpPurpose = 'reset-password';
  user.otpExpires = expiresAt;
  await user.save();

  const { subject, html, text } = resetPasswordOtpTemplate(user.name, code);
  await sendMailSafely({ to: user.email, subject, html, text });

  res.json({
    success: true,
    message: 'If an account exists for this email, a reset code has been sent.',
  });
});

// @route   POST /api/auth/reset-password
// @access  Public
export const resetPassword = asyncHandler(async (req, res) => {
  const { email, otp, newPassword } = req.body;

  if (!email || !otp || !newPassword) {
    res.status(400);
    throw new Error('Please provide your email, the code, and a new password');
  }

  if (newPassword.length < 6) {
    res.status(400);
    throw new Error('Password must be at least 6 characters');
  }

  const user = await User.findOne({ email: email.toLowerCase() }).select(
    '+otpHash +otpPurpose +otpExpires'
  );

  if (!user) {
    res.status(404);
    throw new Error('No account found with this email');
  }

  if (
    user.otpPurpose !== 'reset-password' ||
    !user.otpHash ||
    !user.otpExpires ||
    user.otpExpires < new Date()
  ) {
    res.status(400);
    throw new Error('This code has expired. Please request a new one.');
  }

  if (hashOtp(otp) !== user.otpHash) {
    res.status(400);
    throw new Error('Invalid reset code');
  }

  user.password = newPassword;
  user.otpHash = undefined;
  user.otpPurpose = null;
  user.otpExpires = undefined;
  await user.save();

  res.json({
    success: true,
    message: 'Password reset successfully. You can now log in.',
    token: generateToken(user._id, user.role),
    user: {
      id: user._id,
      name: user.name,
      email: user.email,
      role: user.role,
      instructorStatus: user.instructorStatus,
    },
  });
});

// @route   POST /api/auth/login
// @access  Public
export const loginUser = asyncHandler(async (req, res) => {
  const { email, password } = req.body;

  if (!email || !password) {
    res.status(400);
    throw new Error('Please provide email and password');
  }

  const user = await User.findOne({ email: email.toLowerCase() }).select('+password');

  if (!user || !(await user.matchPassword(password))) {
    res.status(401);
    throw new Error('Invalid email or password');
  }

  if (!user.isVerified) {
    res.status(403);
    const err = new Error('Please verify your email before logging in.');
    err.requiresVerification = true;
    err.email = user.email;
    throw err;
  }

  res.json({
    success: true,
    token: generateToken(user._id, user.role),
    user: {
      id: user._id,
      name: user.name,
      email: user.email,
      role: user.role,
      instructorStatus: user.instructorStatus,
    },
  });
});

// @route   GET /api/auth/me
// @access  Private
export const getMe = asyncHandler(async (req, res) => {
  res.json({
    success: true,
    user: {
      id: req.user._id,
      name: req.user.name,
      email: req.user.email,
      role: req.user.role,
      instructorStatus: req.user.instructorStatus,
      bio: req.user.bio,
      createdAt: req.user.createdAt,
    },
  });
});

// @route   POST /api/auth/google
// @access  Public
// Verifies the ID token returned by Google Identity Services on the client,
// then logs the person in — linking to an existing account by email if one
// exists, or creating a brand-new (already-verified) account if not.
export const googleAuth = asyncHandler(async (req, res) => {
  const { credential } = req.body;

  if (!credential) {
    res.status(400);
    throw new Error('Missing Google credential');
  }

  if (!process.env.GOOGLE_CLIENT_ID) {
    res.status(500);
    throw new Error('Google sign-in is not configured on the server');
  }

  let payload;
  try {
    const ticket = await googleClient.verifyIdToken({
      idToken: credential,
      audience: process.env.GOOGLE_CLIENT_ID,
    });
    payload = ticket.getPayload();
  } catch (err) {
    res.status(401);
    throw new Error('Invalid Google credential');
  }

  const { sub: googleId, email, name, email_verified: emailVerified } = payload;

  if (!email || !emailVerified) {
    res.status(401);
    throw new Error('Google account email is not verified');
  }

  // 1. Already linked to this exact Google account
  let user = await User.findOne({ googleId }).select('+googleId');

  // 2. Not linked yet, but an account with this email already exists
  //    (e.g. they originally signed up with a password) — link it.
  if (!user) {
    user = await User.findOne({ email: email.toLowerCase() });
    if (user) {
      user.googleId = googleId;
      user.isVerified = true; // Google already verified this email for us
      await user.save();
    }
  }

  // 3. Brand new user — create a fresh, already-verified account.
  if (!user) {
    user = await User.create({
      name: name || email.split('@')[0],
      email,
      googleId,
      authProvider: 'google',
      role: 'student',
      instructorStatus: 'none',
      isVerified: true,
    });
  }

  res.json({
    success: true,
    token: generateToken(user._id, user.role),
    user: {
      id: user._id,
      name: user.name,
      email: user.email,
      role: user.role,
      instructorStatus: user.instructorStatus,
    },
  });
});