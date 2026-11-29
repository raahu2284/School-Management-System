import { Router } from 'express';
import { authenticate, requireRole } from '../auth.js';
import { MongoClass, MongoLeaveRequest, MongoStudent, MongoTeacher, MongoUser } from '../db.js';
import { missingFields } from './helpers.js';

async function mapLeave(leave) {
  const value = typeof leave.toObject === 'function' ? leave.toObject() : leave;
  const student = await MongoStudent.findById(value.studentId).lean();
  const classItem = value.classId ? await MongoClass.findById(value.classId).lean() : null;
  const teacher = value.classTeacherId ? await MongoTeacher.findById(value.classTeacherId).lean() : null;
  const reviewer = value.reviewedBy ? await MongoUser.findById(value.reviewedBy).lean() : null;
  return {
    ...value,
    id: value._id?.toString(),
    student_id: student?._id?.toString(),
    student_name: student?.name,
    admission_no: student?.admissionNo,
    roll_no: student?.rollNo,
    class_id: classItem?._id?.toString(),
    class_name: classItem?.name,
    class_teacher_id: teacher?._id?.toString(),
    class_teacher_name: teacher?.name,
    class_teacher_email: teacher?.email,
    leave_type: value.leaveType,
    start_date: value.startDate,
    end_date: value.endDate,
    teacher_remarks: value.teacherRemarks,
    reviewed_by_name: reviewer?.name,
  };
}

export function createLeavesRouter() {
  const router = Router();

  router.get('/', authenticate, async (req, res) => {
    const filter = {};
    if (req.query.status) filter.status = req.query.status;
    if (req.user.role === 'student') {
      if (!req.user.studentId) return res.json({ leaves: [], studentClassTeacher: null });
      filter.studentId = req.user.studentId;
    } else if (req.user.role === 'teacher') {
      if (!req.user.teacherId) return res.json({ leaves: [] });
      filter.classTeacherId = req.user.teacherId;
    }
    const rows = await MongoLeaveRequest.find(filter).sort({ createdAt: -1 }).lean();
    const leaves = await Promise.all(rows.map(mapLeave));

    let studentClassTeacher = null;
    if (req.user.role === 'student' && req.user.studentId) {
      const student = await MongoStudent.findById(req.user.studentId).populate('classId').lean();
      const classItem = student?.classId ? await MongoClass.findById(student.classId).lean() : null;
      const teacher = classItem?.teacherId ? await MongoTeacher.findById(classItem.teacherId).lean() : null;
      studentClassTeacher = classItem ? {
        class_id: classItem._id.toString(), class_name: classItem.name,
        teacher_id: teacher?._id?.toString(), teacher_name: teacher?.name,
        teacher_email: teacher?.email,
      } : null;
    }
    res.json({ leaves, studentClassTeacher });
  });

  router.post('/', authenticate, requireRole('student', 'admin'), async (req, res) => {
    const missing = missingFields(req.body, ['leave_type', 'start_date', 'end_date', 'reason']);
    if (missing.length) return res.status(400).json({ error: `Missing required fields: ${missing.join(', ')}` });
    const studentId = req.user.role === 'student' ? req.user.studentId : req.body.student_id;
    if (!studentId) return res.status(400).json({ error: 'Student profile not found for this account' });
    if (req.body.end_date < req.body.start_date) return res.status(400).json({ error: 'End date cannot be earlier than start date' });
    const student = await MongoStudent.findById(studentId).lean();
    if (!student) return res.status(404).json({ error: 'Student record not found' });
    const classItem = student.classId ? await MongoClass.findById(student.classId).lean() : null;
    const created = await MongoLeaveRequest.create({
      studentId: student._id,
      classId: student.classId || null,
      classTeacherId: classItem?.teacherId || null,
      leaveType: req.body.leave_type,
      startDate: req.body.start_date,
      endDate: req.body.end_date,
      reason: req.body.reason.trim(),
      status: 'pending',
    });
    res.status(201).json({ leave: await mapLeave(created) });
  });

  router.patch('/:id/review', authenticate, requireRole('teacher', 'admin'), async (req, res) => {
    const { decision, teacher_remarks = '' } = req.body || {};
    if (!['approved', 'rejected'].includes(decision)) return res.status(400).json({ error: "Decision must be 'approved' or 'rejected'" });
    const existing = await MongoLeaveRequest.findById(req.params.id);
    if (!existing) return res.status(404).json({ error: 'Leave request not found' });
    if (req.user.role === 'teacher' && existing.classTeacherId?.toString() !== req.user.teacherId) {
      return res.status(403).json({ error: 'Only the assigned class teacher can approve or reject this leave request' });
    }
    existing.status = decision;
    existing.teacherRemarks = String(teacher_remarks).trim();
    existing.reviewedBy = req.user.id;
    existing.reviewedAt = new Date().toISOString();
    await existing.save();
    res.json({ leave: await mapLeave(existing) });
  });

  router.delete('/:id', authenticate, async (req, res) => {
    const existing = await MongoLeaveRequest.findById(req.params.id);
    if (!existing) return res.status(404).json({ error: 'Leave request not found' });
    if (req.user.role === 'student') {
      if (existing.studentId.toString() !== req.user.studentId) return res.status(403).json({ error: 'Cannot cancel another student’s leave request' });
      if (existing.status !== 'pending') return res.status(400).json({ error: 'Only pending leave requests can be cancelled' });
    } else if (req.user.role !== 'admin') {
      return res.status(403).json({ error: 'Forbidden' });
    }
    await existing.deleteOne();
    res.json({ deleted: true });
  });

  return router;
}
