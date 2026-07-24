import crypto from 'crypto';

// How long an OTP stays valid, in minutes
export const OTP_EXPIRE_MINUTES = Number(process.env.OTP_EXPIRE_MINUTES) || 10;

// Generates a 6-digit numeric OTP plus its SHA-256 hash.
// Only the hash is stored in the DB, the raw code is emailed to the user.
export const generateOtp = () => {
  const code = String(Math.floor(100000 + Math.random() * 900000));
  const hash = crypto.createHash('sha256').update(code).digest('hex');
  const expiresAt = new Date(Date.now() + OTP_EXPIRE_MINUTES * 60 * 1000);
  return { code, hash, expiresAt };
};

export const hashOtp = (code) =>
  crypto.createHash('sha256').update(String(code)).digest('hex');

const otpEmailShell = (heading, message, code) => `
  <div style="font-family: Arial, Helvetica, sans-serif; max-width: 480px; margin: 0 auto; padding: 32px 24px; background: #f7faff;">
    <h2 style="color: #0f1a3d; margin-bottom: 4px;">Skill<span style="color:#0151e6;">Forge</span></h2>
    <p style="color:#555; font-size:15px;">${heading}</p>
    <p style="color:#555; font-size:14px;">${message}</p>
    <div style="background:#fff; border:1px solid #dde5f4; border-radius:12px; padding:20px; text-align:center; margin:24px 0;">
      <span style="font-size:32px; letter-spacing:8px; font-weight:700; color:#0151e6;">${code}</span>
    </div>
    <p style="color:#888; font-size:13px;">This code expires in ${OTP_EXPIRE_MINUTES} minutes. If you didn't request this, you can safely ignore this email.</p>
  </div>
`;

export const registrationOtpTemplate = (name, code) => ({
  subject: 'Verify your SkillForge account',
  html: otpEmailShell(
    `Hi ${name}, welcome to SkillForge!`,
    'Use the verification code below to confirm your email address and activate your account.',
    code
  ),
  text: `Hi ${name}, your SkillForge verification code is ${code}. It expires in ${OTP_EXPIRE_MINUTES} minutes.`,
});

export const resetPasswordOtpTemplate = (name, code) => ({
  subject: 'Your SkillForge password reset code',
  html: otpEmailShell(
    `Hi ${name},`,
    'We received a request to reset your SkillForge password. Use the code below to continue.',
    code
  ),
  text: `Hi ${name}, your SkillForge password reset code is ${code}. It expires in ${OTP_EXPIRE_MINUTES} minutes.`,
});