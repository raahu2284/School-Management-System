import { mongoose } from '../mongoose.js';

const { Schema, model } = mongoose;

/**
 * Subject — a course taught in a specific Class by a Teacher.
 */
const subjectSchema = new Schema(
  {
    code: { type: String, required: true, unique: true, uppercase: true, trim: true },
    name: { type: String, required: true, trim: true },
    classId: { type: Schema.Types.ObjectId, ref: 'Class', required: true },
    teacherId: { type: Schema.Types.ObjectId, ref: 'Teacher', default: null },
    weeklyHours: { type: Number, default: 4 },
  },
  { timestamps: true }
);

export const Subject = model('Subject', subjectSchema);

// ─────────────────────────────────────────────────────────
/**
 * TimetableSlot — one period within a weekly class timetable.
 */
const timetableSlotSchema = new Schema(
  {
    classId: { type: Schema.Types.ObjectId, ref: 'Class', required: true },
    dayOfWeek: {
      type: String,
      enum: ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday'],
      required: true,
    },
    periodSlot: { type: String, required: true }, // e.g. "08:30 - 09:30"
    subjectId: { type: Schema.Types.ObjectId, ref: 'Subject', required: true },
    room: { type: String, required: true, trim: true },
  },
  { timestamps: true }
);

// Composite unique: a class cannot have two subjects in the same slot on the same day
timetableSlotSchema.index({ classId: 1, dayOfWeek: 1, periodSlot: 1 }, { unique: true });

export const TimetableSlot = model('TimetableSlot', timetableSlotSchema);
