import { Router } from 'express';
import { authenticate, requireRole } from '../auth.js';
import { MongoAttendance, MongoClass, MongoFee, MongoGrade, MongoStudent, MongoSubject } from '../db.js';
import { handleDbError, missingFields } from './helpers.js';

function apiStudent(student, className = '') {
  const value = typeof student.toObject === 'function' ? student.toObject() : student;
  return {
    ...value,
    id: value._id?.toString(),
    admission_no: value.admissionNo,
    class_id: value.classId?.toString(),
    roll_no: value.rollNo,
    guardian_name: value.guardianName,
    guardian_phone: value.guardianPhone,
    enrolled_at: value.enrolledAt,
    class_name: className,
  };
}

export function createStudentsRouter() {
  const router = Router();

  router.get('/', authenticate, async (req, res) => {
    const { search = '', classId = '', status = '' } = req.query;
    const filter = {};
    if (search) {
      const pattern = new RegExp(search.trim(), 'i');
      filter.$or = [{ name: pattern }, { admissionNo: pattern }, { email: pattern }, { guardianName: pattern }];
    }
    if (classId) filter.classId = classId;
    if (status) filter.status = status;
    if (req.user.role === 'student') filter.email = req.user.email;
    const rows = await MongoStudent.find(filter).sort({ createdAt: -1 }).populate('classId', 'name').lean();
    res.json({ students: rows.map((row) => apiStudent(row, row.classId?.name || '')) });
  });

  router.get('/:id', authenticate, async (req, res) => {
    const filter = { _id: req.params.id };
    if (req.user.role === 'student') filter.email = req.user.email;
    const row = await MongoStudent.findOne(filter).populate('classId', 'name').lean();
    if (!row) return res.status(404).json({ error: 'Student not found' });
    const [attendance, grades, fees] = await Promise.all([
      MongoAttendance.find({ studentId: row._id }).lean(),
      MongoGrade.find({ studentId: row._id }).populate('subjectId', 'name code').sort({ createdAt: -1 }).lean(),
      MongoFee.find({ studentId: row._id }).sort({ createdAt: -1 }).lean(),
    ]);
    const attendanceSummary = {
      total: attendance.length,
      present: attendance.filter((item) => item.status === 'present').length,
      absent: attendance.filter((item) => item.status === 'absent').length,
      late: attendance.filter((item) => item.status === 'late').length,
    };
    res.json({
      student: apiStudent(row, row.classId?.name || ''),
      attendanceSummary,
      grades: grades.map((grade) => ({
        ...grade,
        id: grade._id.toString(),
        exam_name: grade.examName,
        student_id: grade.studentId.toString(),
        subject_id: grade.subjectId?._id?.toString(),
        max_score: grade.maxScore,
        grade_letter: grade.gradeLetter,
        subject_name: grade.subjectId?.name,
        subject_code: grade.subjectId?.code,
      })),
      fees: fees.map((fee) => ({
        ...fee,
        id: fee._id.toString(),
        invoice_no: fee.invoiceNo,
        paid_amount: fee.paidAmount,
        due_date: fee.dueDate,
        paid_at: fee.paidAt,
      })),
    });
  });

  router.post('/', authenticate, requireRole('admin', 'teacher'), async (req, res) => {
    const required = ['admission_no', 'name', 'email', 'gender', 'dob', 'guardian_name', 'guardian_phone'];
    const missing = missingFields(req.body, required);
    if (missing.length) return res.status(400).json({ error: `Missing required fields: ${missing.join(', ')}` });
    try {
      const created = await MongoStudent.create({
        admissionNo: req.body.admission_no.trim(),
        name: req.body.name.trim(),
        email: req.body.email.trim().toLowerCase(),
        classId: req.body.class_id || null,
        rollNo: req.body.roll_no ? Number(req.body.roll_no) : null,
        gender: req.body.gender,
        dob: req.body.dob,
        guardianName: req.body.guardian_name.trim(),
        guardianPhone: req.body.guardian_phone.trim(),
        address: req.body.address?.trim() || '',
        status: req.body.status || 'active',
      });
      const populated = await MongoStudent.findById(created._id).populate('classId', 'name').lean();
      res.status(201).json({ student: apiStudent(populated, populated.classId?.name || '') });
    } catch (error) {
      return handleDbError(res, error);
    }
  });

  router.put('/:id', authenticate, requireRole('admin', 'teacher'), async (req, res) => {
    try {
      const existing = await MongoStudent.findById(req.params.id);
      if (!existing) return res.status(404).json({ error: 'Student not found' });
      Object.assign(existing, {
        admissionNo: String(req.body.admission_no ?? existing.admissionNo).trim(),
        name: String(req.body.name ?? existing.name).trim(),
        email: String(req.body.email ?? existing.email).trim().toLowerCase(),
        classId: req.body.class_id ?? existing.classId,
        rollNo: req.body.roll_no ? Number(req.body.roll_no) : existing.rollNo,
        gender: req.body.gender ?? existing.gender,
        dob: req.body.dob ?? existing.dob,
        guardianName: String(req.body.guardian_name ?? existing.guardianName).trim(),
        guardianPhone: String(req.body.guardian_phone ?? existing.guardianPhone).trim(),
        address: String(req.body.address ?? existing.address).trim(),
        status: req.body.status ?? existing.status,
      });
      await existing.save();
      const populated = await MongoStudent.findById(existing._id).populate('classId', 'name').lean();
      res.json({ student: apiStudent(populated, populated.classId?.name || '') });
    } catch (error) {
      return handleDbError(res, error);
    }
  });

  router.delete('/:id', authenticate, requireRole('admin'), async (req, res) => {
    const deleted = await MongoStudent.findByIdAndDelete(req.params.id);
    if (!deleted) return res.status(404).json({ error: 'Student not found' });
    res.json({ deleted: true });
  });

  return router;
}
