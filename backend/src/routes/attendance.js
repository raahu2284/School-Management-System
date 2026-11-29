import { Router } from 'express';
import { authenticate, requireRole } from '../auth.js';
import { MongoAttendance, MongoStudent } from '../db.js';

export function createAttendanceRouter() {
  const router = Router();

  router.get('/', authenticate, async (req, res) => {
    const { classId, date = new Date().toISOString().slice(0, 10) } = req.query;
    if (!classId) return res.status(400).json({ error: 'classId query parameter is required' });
    const students = await MongoStudent.find({ classId, status: 'active' }).sort({ rollNo: 1, name: 1 }).lean();
    const records = await Promise.all(students.map(async (student) => {
      const attendance = await MongoAttendance.findOne({ date, studentId: student._id }).lean();
      return {
        student_id: student._id.toString(),
        admission_no: student.admissionNo,
        roll_no: student.rollNo,
        name: student.name,
        class_id: student.classId?.toString(),
        status: attendance?.status || 'unmarked',
        remarks: attendance?.remarks || '',
      };
    }));
    res.json({ date, classId, records });
  });

  router.post('/bulk', authenticate, requireRole('admin', 'teacher'), async (req, res) => {
    const { classId, date, records } = req.body || {};
    if (!classId || !date || !Array.isArray(records) || records.length === 0) {
      return res.status(400).json({ error: 'classId, date, and non-empty records array are required' });
    }
    try {
      await Promise.all(records.filter((record) => record.student_id && record.status).map((record) =>
        MongoAttendance.findOneAndUpdate(
          { date, studentId: record.student_id },
          { classId, status: record.status, remarks: String(record.remarks || ''), markedBy: req.user.id },
          { upsert: true, new: true }
        )
      ));
      res.json({ saved: records.length, date, classId });
    } catch (error) {
      res.status(500).json({ error: 'Could not save attendance' });
    }
  });

  return router;
}
