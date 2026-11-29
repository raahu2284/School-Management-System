import { Router } from 'express';
import { authenticate, requireRole } from '../auth.js';
import { MongoClass, MongoSubject, MongoTeacher } from '../db.js';
import { handleDbError, missingFields } from './helpers.js';

function apiTeacher(teacher) {
  const value = typeof teacher.toObject === 'function' ? teacher.toObject() : teacher;
  return {
    ...value,
    id: value._id?.toString(),
    employee_id: value.employeeId,
    joining_date: value.joiningDate,
  };
}

export function createTeachersRouter() {
  const router = Router();

  router.get('/', authenticate, async (req, res) => {
    const { search = '', department = '', status = '' } = req.query;
    const filter = {};
    if (search) {
      const pattern = new RegExp(search.trim(), 'i');
      filter.$or = [{ name: pattern }, { employeeId: pattern }, { email: pattern }];
    }
    if (department) filter.department = department;
    if (status) filter.status = status;
    const rows = await MongoTeacher.find(filter).sort({ createdAt: -1 }).lean();
    const teachers = await Promise.all(rows.map(async (row) => ({
      ...apiTeacher(row),
      class_count: await MongoClass.countDocuments({ teacherId: row._id }),
      subject_count: await MongoSubject.countDocuments({ teacherId: row._id }),
    })));
    res.json({ teachers });
  });

  router.post('/', authenticate, requireRole('admin'), async (req, res) => {
    const required = ['employee_id', 'name', 'email', 'department', 'qualification', 'phone', 'joining_date'];
    const missing = missingFields(req.body, required);
    if (missing.length) return res.status(400).json({ error: `Missing required fields: ${missing.join(', ')}` });
    try {
      const created = await MongoTeacher.create({
        employeeId: req.body.employee_id.trim(),
        name: req.body.name.trim(),
        email: req.body.email.trim().toLowerCase(),
        department: req.body.department.trim(),
        qualification: req.body.qualification.trim(),
        phone: req.body.phone.trim(),
        joiningDate: req.body.joining_date,
        status: req.body.status || 'active',
      });
      res.status(201).json({ teacher: apiTeacher(created) });
    } catch (error) {
      return handleDbError(res, error);
    }
  });

  router.put('/:id', authenticate, requireRole('admin'), async (req, res) => {
    try {
      const existing = await MongoTeacher.findById(req.params.id);
      if (!existing) return res.status(404).json({ error: 'Teacher not found' });
      Object.assign(existing, {
        employeeId: String(req.body.employee_id ?? existing.employeeId).trim(),
        name: String(req.body.name ?? existing.name).trim(),
        email: String(req.body.email ?? existing.email).trim().toLowerCase(),
        department: String(req.body.department ?? existing.department).trim(),
        qualification: String(req.body.qualification ?? existing.qualification).trim(),
        phone: String(req.body.phone ?? existing.phone).trim(),
        joiningDate: req.body.joining_date ?? existing.joiningDate,
        status: req.body.status ?? existing.status,
      });
      await existing.save();
      res.json({ teacher: apiTeacher(existing) });
    } catch (error) {
      return handleDbError(res, error);
    }
  });

  router.delete('/:id', authenticate, requireRole('admin'), async (req, res) => {
    const deleted = await MongoTeacher.findByIdAndDelete(req.params.id);
    if (!deleted) return res.status(404).json({ error: 'Teacher not found' });
    res.json({ deleted: true });
  });

  return router;
}
