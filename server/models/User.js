import mongoose from 'mongoose';
import bcrypt from 'bcryptjs';

const userSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, 'Name is required'],
      trim: true,
      maxlength: 80,
    },
    email: {
      type: String,
      required: [true, 'Email is required'],
      unique: true,
      lowercase: true,
      trim: true,
      match: [/^[^\s@]+@[^\s@]+\.[^\s@]+$/, 'Please enter a valid email'],
    },
    password: {
      type: String,
      // Not required for accounts created via "Continue with Google" —
      // those users never set a password of their own.
      required: [
        function () {
          return this.authProvider !== 'google';
        },
        'Password is required',
      ],
      minlength: 6,
      select: false,
    },
    // How this account was created / how it logs in.
    authProvider: {
      type: String,
      enum: ['local', 'google'],
      default: 'local',
    },
    // Google's stable unique user id (the "sub" claim), set only for
    // accounts created/linked via "Continue with Google".
    googleId: {
      type: String,
      unique: true,
      sparse: true, // allows many docs with no googleId at all
      select: false,
    },
    role: {
      type: String,
      enum: ['student', 'instructor', 'admin'],
      default: 'student',
    },
    // Only relevant when role = 'instructor'. Admin must approve before
    // the instructor can create/publish courses.
    instructorStatus: {
      type: String,
      enum: ['none', 'pending', 'approved', 'rejected'],
      default: 'none',
    },
    bio: {
      type: String,
      maxlength: 1000,
      default: '',
    },
    avatarUrl: {
      type: String,
      default: '',
    },
    // Email verification (OTP sent at signup)
    isVerified: {
      type: Boolean,
      default: false,
    },
    // Shared OTP slot used for both email verification and password reset.
    // Only ever one active purpose at a time, so a single set of fields is
    // enough and keeps the schema simple.
    otpHash: {
      type: String,
      select: false,
    },
    otpPurpose: {
      type: String,
      enum: ['verify-email', 'reset-password', null],
      default: null,
      select: false,
    },
    otpExpires: {
      type: Date,
      select: false,
    },
  },
  { timestamps: true }
);

// Hash password before saving, only if it was changed
userSchema.pre('save', async function (next) {
  if (!this.isModified('password') || !this.password) return next();
  const salt = await bcrypt.genSalt(10);
  this.password = await bcrypt.hash(this.password, salt);
  next();
});

userSchema.methods.matchPassword = async function (enteredPassword) {
  if (!this.password) return false; // Google-only account, no local password set
  return bcrypt.compare(enteredPassword, this.password);
};

const User = mongoose.model('User', userSchema);
export default User;