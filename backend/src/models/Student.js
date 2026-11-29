import { mongoose } from '../mongoose.js';

const { Schema, model } = mongoose;

/**
 * Student — enrolled learner record.
 */
const studentSchema = new Schema(
  {
    admissionNo: { type: String, required: true, unique: true, trim: true },
    name: { type: String, required: true, trim: true },
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    classId: { type: Schema.Types.ObjectId, ref: 'Class', default: null },
    rollNo: { type: Number, default: null },
    gender: { type: String, enum: ['Male', 'Female', 'Other'], required: true },
    dob: { type: String, required: true }, // ISO date "YYYY-MM-DD"
    guardianName: { type: String, required: true, trim: true },
    guardianPhone: { type: String, required: true, trim: true },
    address: { type: String, default: '', trim: true },
    status: { type: String, enum: ['active', 'graduated', 'inactive'], default: 'active' },
    enrolledAt: { type: String, default: () => new Date().toISOString().slice(0, 10) },
  },
  { timestamps: true }
);

export const Student = model('Student', studentSchema);
