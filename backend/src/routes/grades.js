import { Router } from 'express';
import { authenticate, requireRole } from '../auth.js';
import { computeLetterGrade } from '../db.js';
import { MongoGrade, MongoStudent, MongoSubject, MongoClass } from '../db.js';
import { handleDbError, missingFields } from './helpers.js';

function mapGrade(grade) {
  const value = typeof grade.toObject === 'function' ? grade.toObject() : grade;
  return {
    ...value,
    id: value._id?.toString(),
    exam_name: value.examName,
    student_id: value.studentId?._id?.toString() || value.studentId?.toString(),
    subject_id: value.subjectId?._id?.toString() || value.subjectId?.toString(),
    max_score: value.maxScore,
    grade_letter: value.gradeLetter,
  };
}

export function createGradesRouter() {
  const router = Router();

  router.get('/', authenticate, async (req, res) => {
    const filter = {};
    if (req.query.subjectId) filter.subjectId = req.query.subjectId;
    if (req.query.examName) filter.examName = req.query.examName;
    if (req.query.studentId) filter.studentId = req.query.studentId;
    let rows = await MongoGrade.find(filter)
      .populate('studentId', 'name admissionNo rollNo classId')
      .populate('subjectId', 'name code')
      .sort({ createdAt: -1 }).lean();
    if (req.query.classId) {
      rows = rows.filter((row) => row.studentId?.classId?.toString() === req.query.classId);
    }
    const grades = await Promise.all(rows.map(async (row) => {
      const studentClass = row.studentId?.classId ? await MongoClass.findById(row.studentId.classId).lean() : null;
      return {
        ...mapGrade(row),
        student_name: row.studentId?.name,
        admission_no: row.studentId?.admissionNo,
        roll_no: row.studentId?.rollNo,
        class_name: studentClass?.name || null,
        subject_name: row.subjectId?.name,
        subject_code: row.subjectId?.code,
      };
    }));
    res.json({ grades });
  });

  router.post('/', authenticate, requireRole('admin', 'teacher'), async (req, res) => {
    const missing = missingFields(req.body, ['exam_name', 'student_id', 'subject_id', 'score']);
    if (missing.length) return res.status(400).json({ error: `Missing required fields: ${missing.join(', ')}` });
    const score = Number(req.body.score);
    const maxScore = Number(req.body.max_score || 100);
    if (Number.isNaN(score) || Number.isNaN(maxScore) || maxScore <= 0 || score < 0 || score > maxScore) {
      return res.status(400).json({ error: `Score must be between 0 and ${maxScore || 100}` });
    }
    try {
      await MongoGrade.findOneAndUpdate(
        { examName: req.body.exam_name.trim(), studentId: req.body.student_id, subjectId: req.body.subject_id },
        { score, maxScore, gradeLetter: computeLetterGrade(score, maxScore), remarks: String(req.body.remarks || '').trim() },
        { upsert: true, new: true, setDefaultsOnInsert: true }
      );
      const grade = await MongoGrade.findOne({
        examName: req.body.exam_name.trim(), studentId: req.body.student_id, subjectId: req.body.subject_id,
      }).populate('studentId', 'name admissionNo classId').populate('subjectId', 'name code').lean();
      const studentClass = grade.studentId?.classId ? await MongoClass.findById(grade.studentId.classId).lean() : null;
      res.status(201).json({ grade: {
        ...mapGrade(grade),
        student_name: grade.studentId?.name,
        admission_no: grade.studentId?.admissionNo,
        class_name: studentClass?.name || null,
        subject_name: grade.subjectId?.name,
        subject_code: grade.subjectId?.code,
      } });
    } catch (error) { return handleDbError(res, error); }
  });

  router.delete('/:id', authenticate, requireRole('admin', 'teacher'), async (req, res) => {
    const deleted = await MongoGrade.findByIdAndDelete(req.params.id);
    if (!deleted) return res.status(404).json({ error: 'Grade record not found' });
    res.json({ deleted: true });
  });

  return router;
}
