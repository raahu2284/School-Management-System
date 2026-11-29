import { Attendance as MongoAttendance, Grade as MongoGrade } from './models/Academic.js';
import { EmailOtp as MongoEmailOtp, PendingSignup as MongoPendingSignup } from './models/Auth.js';
import { Class as MongoClass } from './models/Class.js';
import {
  Announcement as MongoAnnouncement,
  Fee as MongoFee,
  LeaveRequest as MongoLeaveRequest,
} from './models/School.js';
import { Student as MongoStudent } from './models/Student.js';
import { Subject as MongoSubject, TimetableSlot as MongoTimetableSlot } from './models/Subject.js';
import { Teacher as MongoTeacher } from './models/Teacher.js';
import { User as MongoUser } from './models/User.js';
import { connectMongoose } from './mongoose.js';

const CLASS_GRADES = Array.from({ length: 10 }, (_, index) => index + 1);
const CLASS_SECTIONS = ['A', 'B', 'C', 'D'];

export {
  MongoAnnouncement,
  MongoAttendance,
  MongoClass,
  MongoEmailOtp,
  MongoFee,
  MongoGrade,
  MongoLeaveRequest,
  MongoPendingSignup,
  MongoStudent,
  MongoSubject,
  MongoTeacher,
  MongoTimetableSlot,
  MongoUser,
};

/**
 * Connect to MongoDB after the imported Mongoose models have been registered.
 */
export async function initDb() {
  return connectMongoose();
}

/**
 * Ensure the standard grade and section combinations exist in MongoDB.
 */
export async function ensureStandardClasses({ updateExistingRooms = false } = {}) {
  const operations = CLASS_GRADES.flatMap((gradeLevel) => CLASS_SECTIONS.map((section) => {
    const update = {
      $setOnInsert: {
        name: `Grade ${gradeLevel} - ${section}`,
        gradeLevel,
        section,
        room: `Room ${gradeLevel}${section}`,
        capacity: 35,
        teacherId: null,
      },
    };

    if (updateExistingRooms) {
      update.$set = { room: `Room ${gradeLevel}${section}` };
    }

    return {
      updateOne: {
        filter: { gradeLevel, section },
        update,
        upsert: true,
      },
    };
  }));

  return MongoClass.bulkWrite(operations);
}

/**
 * Compute letter grade from percentage score.
 */
export function computeLetterGrade(score, maxScore = 100) {
  const pct = maxScore > 0 ? (score / maxScore) * 100 : 0;
  if (pct >= 90) return 'A+';
  if (pct >= 80) return 'A';
  if (pct >= 70) return 'B';
  if (pct >= 60) return 'C';
  if (pct >= 50) return 'D';
  return 'F';
}
