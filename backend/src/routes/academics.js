import { Router } from 'express';
import { authenticate, requireRole } from '../auth.js';
import { ensureStandardClasses, MongoClass, MongoStudent, MongoSubject, MongoTeacher, MongoTimetableSlot } from '../db.js';
import { handleDbError, missingFields } from './helpers.js';

function id(value) { return value?._id?.toString() || value?.toString() || null; }

export function createAcademicsRouter() {
  const router = Router();

  router.get('/classes', authenticate, async (_req, res) => {
    const rows = await MongoClass.find().populate('teacherId', 'name').sort({ gradeLevel: 1, section: 1 }).lean();
    const classes = await Promise.all(rows.map(async (row) => ({
      ...row,
      id: row._id.toString(),
      grade_level: row.gradeLevel,
      teacher_id: id(row.teacherId),
      teacher_name: row.teacherId?.name || null,
      student_count: await MongoStudent.countDocuments({ classId: row._id, status: 'active' }),
      subject_count: await MongoSubject.countDocuments({ classId: row._id }),
    })));
    res.json({ classes });
  });

  router.post('/classes', authenticate, requireRole('admin'), async (req, res) => {
    const missing = missingFields(req.body, ['name', 'grade_level', 'section', 'room']);
    if (missing.length) return res.status(400).json({ error: `Missing required fields: ${missing.join(', ')}` });
    try {
      const created = await MongoClass.create({
        name: req.body.name.trim(), gradeLevel: Number(req.body.grade_level),
        section: req.body.section.trim(), room: req.body.room.trim(),
        capacity: Number(req.body.capacity || 35),
        teacherId: req.body.teacher_id || null,
      });
      const row = await MongoClass.findById(created._id).populate('teacherId', 'name').lean();
      res.status(201).json({ class: { ...row, id: row._id.toString(), grade_level: row.gradeLevel, teacher_name: row.teacherId?.name || null } });
    } catch (error) { return handleDbError(res, error); }
  });

  router.post('/classes/generate', authenticate, requireRole('admin'), async (_req, res) => {
    try {
      const result = await ensureStandardClasses({ updateExistingRooms: true });
      res.json({
        total: 40,
        createdCount: result.upsertedCount,
        updatedCount: result.modifiedCount,
      });
    } catch (error) { return handleDbError(res, error); }
  });

  router.delete('/classes/:id', authenticate, requireRole('admin'), async (req, res) => {
    const deleted = await MongoClass.findByIdAndDelete(req.params.id);
    if (!deleted) return res.status(404).json({ error: 'Class not found' });
    res.json({ deleted: true });
  });

  router.get('/subjects', authenticate, async (req, res) => {
    const filter = req.query.classId ? { classId: req.query.classId } : {};
    const rows = await MongoSubject.find(filter).populate('classId', 'name gradeLevel').populate('teacherId', 'name').sort({ name: 1 }).lean();
    res.json({ subjects: rows.map((row) => ({
      ...row,
      id: row._id.toString(),
      class_id: id(row.classId),
      teacher_id: id(row.teacherId),
      weekly_hours: row.weeklyHours,
      class_name: row.classId?.name,
      teacher_name: row.teacherId?.name || null,
    })) });
  });

  router.post('/subjects', authenticate, requireRole('admin', 'teacher'), async (req, res) => {
    const missing = missingFields(req.body, ['code', 'name', 'class_id']);
    if (missing.length) return res.status(400).json({ error: `Missing required fields: ${missing.join(', ')}` });
    try {
      const created = await MongoSubject.create({
        code: req.body.code.trim().toUpperCase(), name: req.body.name.trim(),
        classId: req.body.class_id, teacherId: req.body.teacher_id || null,
        weeklyHours: Number(req.body.weekly_hours || 4),
      });
      const row = await MongoSubject.findById(created._id).populate('classId', 'name').populate('teacherId', 'name').lean();
      res.status(201).json({ subject: { ...row, id: row._id.toString(), weekly_hours: row.weeklyHours, class_name: row.classId?.name, teacher_name: row.teacherId?.name || null } });
    } catch (error) { return handleDbError(res, error); }
  });

  router.delete('/subjects/:id', authenticate, requireRole('admin'), async (req, res) => {
    const deleted = await MongoSubject.findByIdAndDelete(req.params.id);
    if (!deleted) return res.status(404).json({ error: 'Subject not found' });
    res.json({ deleted: true });
  });

  router.get('/timetable', authenticate, async (req, res) => {
    const filter = req.query.classId ? { classId: req.query.classId } : {};
    const rows = await MongoTimetableSlot.find(filter)
      .populate('subjectId', 'name code teacherId')
      .populate({ path: 'subjectId', populate: { path: 'teacherId', select: 'name' } })
      .populate('classId', 'name')
      .sort({ periodSlot: 1 }).lean();
    res.json({ slots: rows.map((row) => ({
      ...row,
      id: row._id.toString(),
      class_id: id(row.classId),
      subject_id: id(row.subjectId),
      day_of_week: row.dayOfWeek,
      period_slot: row.periodSlot,
      subject_name: row.subjectId?.name,
      subject_code: row.subjectId?.code,
      class_name: row.classId?.name,
      teacher_name: row.subjectId?.teacherId?.name || null,
    })) });
  });

  router.post('/timetable', authenticate, requireRole('admin', 'teacher'), async (req, res) => {
    const missing = missingFields(req.body, ['class_id', 'day_of_week', 'period_slot', 'subject_id', 'room']);
    if (missing.length) return res.status(400).json({ error: `Missing required fields: ${missing.join(', ')}` });
    try {
      const created = await MongoTimetableSlot.findOneAndUpdate(
        { classId: req.body.class_id, dayOfWeek: req.body.day_of_week, periodSlot: req.body.period_slot },
        { subjectId: req.body.subject_id, room: req.body.room.trim() },
        { upsert: true, new: true }
      ).populate('subjectId', 'name code').populate('classId', 'name');
      res.json({ slot: { ...created.toObject(), id: created._id.toString(), day_of_week: created.dayOfWeek, period_slot: created.periodSlot } });
    } catch (error) { return handleDbError(res, error); }
  });

  router.delete('/timetable/:id', authenticate, requireRole('admin', 'teacher'), async (req, res) => {
    const deleted = await MongoTimetableSlot.findByIdAndDelete(req.params.id);
    if (!deleted) return res.status(404).json({ error: 'Timetable slot not found' });
    res.json({ deleted: true });
  });

  return router;
}
