import { mongoose } from '../mongoose.js';

const { Schema, model } = mongoose;

/**
 * EmailOtp — temporary verification code issued during student or teacher signup.
 */
const emailOtpSchema = new Schema(
  {
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    role: { type: String, enum: ['student', 'teacher'], required: true },
    codeHash: { type: String, required: true },
    expiresAt: { type: Number, required: true },
    lastSentAt: { type: Number, required: true },
    attempts: { type: Number, default: 0, min: 0 },
  },
  { timestamps: true }
);

export const EmailOtp = model('EmailOtp', emailOtpSchema);

/**
 * PendingSignup — signup submitted before it receives or completes OTP verification.
 */
const pendingSignupSchema = new Schema(
  {
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    role: { type: String, enum: ['student', 'teacher'], required: true },
    name: { type: String, required: true, trim: true },
    passwordHash: { type: String, required: true },
    profile: { type: Schema.Types.Mixed, required: true },
  },
  { timestamps: true }
);

export const PendingSignup = model('PendingSignup', pendingSignupSchema);
