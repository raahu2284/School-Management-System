import { mongoose } from '../mongoose.js';

const { Schema, model } = mongoose;

/**
 * Class — a grade-level section with an optional assigned class teacher.
 */
const classSchema = new Schema(
  {
    name: { type: String, required: true, unique: true, trim: true },
    gradeLevel: { type: Number, required: true },
    section: { type: String, required: true, trim: true },
    room: { type: String, required: true, trim: true },
    capacity: { type: Number, default: 35 },
    teacherId: { type: Schema.Types.ObjectId, ref: 'Teacher', default: null },
  },
  { timestamps: true }
);

export const Class = model('Class', classSchema);
