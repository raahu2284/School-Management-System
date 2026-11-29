import { mongoose } from '../mongoose.js';

const { Schema, model } = mongoose;

/**
 * AttendanceRecord — one attendance entry per student per date.
 * Compound unique index on (date + student) mirrors the SQLite UNIQUE constraint.
 */
const attendanceSchema = new Schema(
  {
    date: { type: String, required: true }, // "YYYY-MM-DD"
    classId: { type: Schema.Types.ObjectId, ref: 'Class', required: true },
    studentId: { type: Schema.Types.ObjectId, ref: 'Student', required: true },
    status: { type: String, enum: ['present', 'absent', 'late', 'excused'], required: true },
    remarks: { type: String, default: '' },
    markedBy: { type: Schema.Types.ObjectId, ref: 'User', default: null },
  },
  { timestamps: true }
);

attendanceSchema.index({ date: 1, studentId: 1 }, { unique: true });

export const Attendance = model('Attendance', attendanceSchema);

// ─────────────────────────────────────────────────────────
/**
 * Grade — exam result for a student in a subject.
 * Compound unique on (examName + student + subject).
 */
const gradeSchema = new Schema(
  {
    examName: { type: String, required: true, trim: true },
    studentId: { type: Schema.Types.ObjectId, ref: 'Student', required: true },
    subjectId: { type: Schema.Types.ObjectId, ref: 'Subject', required: true },
    score: { type: Number, required: true },
    maxScore: { type: Number, default: 100 },
    gradeLetter: { type: String, required: true },
    remarks: { type: String, default: '' },
  },
  { timestamps: true }
);

gradeSchema.index({ examName: 1, studentId: 1, subjectId: 1 }, { unique: true });

export const Grade = model('Grade', gradeSchema);
