import { mongoose } from '../mongoose.js';

const { Schema, model } = mongoose;

/**
 * Teacher — employee record kept separately from portal User account.
 */
const teacherSchema = new Schema(
  {
    employeeId: { type: String, required: true, unique: true, trim: true },
    name: { type: String, required: true, trim: true },
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    department: { type: String, required: true, trim: true },
    qualification: { type: String, required: true, trim: true },
    phone: { type: String, required: true, trim: true },
    joiningDate: { type: String, required: true }, // ISO date string "YYYY-MM-DD"
    status: { type: String, enum: ['active', 'on_leave', 'inactive'], default: 'active' },
  },
  { timestamps: true }
);

export const Teacher = model('Teacher', teacherSchema);
