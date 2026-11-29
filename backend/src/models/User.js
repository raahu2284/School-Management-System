import { mongoose } from '../mongoose.js';

const { Schema, model } = mongoose;

/**
 * User — portal accounts (admin / teacher / student).
 * Password hash is stored using scrypt (see src/auth.js).
 */
const userSchema = new Schema(
  {
    name: { type: String, required: true, trim: true },
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    passwordHash: { type: String, required: true },
    role: { type: String, enum: ['admin', 'teacher', 'student'], required: true },
    avatarInitials: { type: String, default: '' },
  },
  { timestamps: true }
);

export const User = model('User', userSchema);
