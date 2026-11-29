import { mongoose } from '../mongoose.js';

const { Schema, model } = mongoose;

/**
 * FeeInvoice — a billing record for a student.
 */
const feeSchema = new Schema(
  {
    invoiceNo: { type: String, required: true, unique: true, uppercase: true, trim: true },
    studentId: { type: Schema.Types.ObjectId, ref: 'Student', required: true },
    title: { type: String, required: true, trim: true },
    amount: { type: Number, required: true, min: 0 },
    paidAmount: { type: Number, default: 0, min: 0 },
    dueDate: { type: String, required: true }, // "YYYY-MM-DD"
    status: { type: String, enum: ['paid', 'partial', 'pending', 'overdue'], default: 'pending' },
    paidAt: { type: String, default: null },
  },
  { timestamps: true }
);

export const Fee = model('Fee', feeSchema);

// ─────────────────────────────────────────────────────────
/**
 * Announcement — school-wide or audience-targeted notice.
 */
const announcementSchema = new Schema(
  {
    title: { type: String, required: true, trim: true },
    content: { type: String, required: true, trim: true },
    audience: { type: String, enum: ['all', 'teachers', 'students'], default: 'all' },
    priority: { type: String, enum: ['normal', 'important', 'urgent'], default: 'normal' },
    authorName: { type: String, required: true, trim: true },
  },
  { timestamps: true }
);

export const Announcement = model('Announcement', announcementSchema);

// ─────────────────────────────────────────────────────────
/**
 * LeaveRequest — student leave application routed to their class teacher.
 */
const leaveRequestSchema = new Schema(
  {
    studentId: { type: Schema.Types.ObjectId, ref: 'Student', required: true },
    classId: { type: Schema.Types.ObjectId, ref: 'Class', default: null },
    classTeacherId: { type: Schema.Types.ObjectId, ref: 'Teacher', default: null },
    leaveType: {
      type: String,
      enum: ['medical', 'family', 'personal', 'academic', 'other'],
      default: 'medical',
    },
    startDate: { type: String, required: true }, // "YYYY-MM-DD"
    endDate: { type: String, required: true },
    reason: { type: String, required: true, trim: true },
    status: { type: String, enum: ['pending', 'approved', 'rejected'], default: 'pending' },
    teacherRemarks: { type: String, default: '' },
    reviewedBy: { type: Schema.Types.ObjectId, ref: 'User', default: null },
    reviewedAt: { type: String, default: null },
  },
  { timestamps: true }
);

export const LeaveRequest = model('LeaveRequest', leaveRequestSchema);
