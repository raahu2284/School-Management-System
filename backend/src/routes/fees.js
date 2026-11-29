import { Router } from 'express';
import { authenticate, requireRole } from '../auth.js';
import { MongoClass, MongoFee, MongoStudent } from '../db.js';
import { handleDbError, missingFields } from './helpers.js';

async function mapFee(fee) {
  const value = typeof fee.toObject === 'function' ? fee.toObject() : fee;
  const student = value.studentId && value.studentId.name
    ? value.studentId
    : await MongoStudent.findById(value.studentId).populate('classId', 'name').lean();
  return {
    ...value,
    id: value._id?.toString(),
    invoice_no: value.invoiceNo,
    paid_amount: value.paidAmount,
    due_date: value.dueDate,
    paid_at: value.paidAt,
    student_id: student?._id?.toString() || value.studentId?.toString(),
    student_name: student?.name,
    admission_no: student?.admissionNo,
    class_name: student?.classId?.name || null,
  };
}

export function createFeesRouter() {
  const router = Router();

  router.get('/', authenticate, async (req, res) => {
    const filter = {};
    if (req.query.status) filter.status = req.query.status;
    if (req.query.search) {
      const pattern = new RegExp(req.query.search.trim(), 'i');
      filter.$or = [{ invoiceNo: pattern }, { title: pattern }];
    }
    if (req.user.role === 'student' && req.user.studentId) filter.studentId = req.user.studentId;
    const rows = await MongoFee.find(filter).sort({ createdAt: -1 }).lean();
    const fees = await Promise.all(rows.map(mapFee));
    const summary = {
      total_billed: fees.reduce((sum, fee) => sum + (fee.amount || 0), 0),
      total_collected: fees.reduce((sum, fee) => sum + (fee.paidAmount || fee.paid_amount || 0), 0),
      total_outstanding: fees.reduce((sum, fee) => sum + (fee.amount || 0) - (fee.paidAmount || fee.paid_amount || 0), 0),
    };
    res.json({ fees, summary });
  });

  router.post('/', authenticate, requireRole('admin'), async (req, res) => {
    const missing = missingFields(req.body, ['invoice_no', 'student_id', 'title', 'amount', 'due_date']);
    if (missing.length) return res.status(400).json({ error: `Missing required fields: ${missing.join(', ')}` });
    const amount = Number(req.body.amount);
    if (Number.isNaN(amount) || amount <= 0) return res.status(400).json({ error: 'Amount must be a positive number' });
    try {
      const created = await MongoFee.create({
        invoiceNo: req.body.invoice_no.trim().toUpperCase(),
        studentId: req.body.student_id,
        title: req.body.title.trim(),
        amount,
        paidAmount: 0,
        dueDate: req.body.due_date,
        status: 'pending',
      });
      res.status(201).json({ fee: await mapFee(created) });
    } catch (error) { return handleDbError(res, error); }
  });

  router.patch('/:id/pay', authenticate, requireRole('admin'), async (req, res) => {
    const fee = await MongoFee.findById(req.params.id);
    if (!fee) return res.status(404).json({ error: 'Fee invoice not found' });
    const payment = Number(req.body?.paymentAmount ?? fee.amount - fee.paidAmount);
    if (Number.isNaN(payment) || payment <= 0) return res.status(400).json({ error: 'Payment amount must be positive' });
    fee.paidAmount = Math.min(fee.amount, fee.paidAmount + payment);
    fee.status = fee.paidAmount >= fee.amount ? 'paid' : 'partial';
    fee.paidAt = new Date().toISOString().slice(0, 10);
    await fee.save();
    res.json({ fee: await mapFee(fee) });
  });

  return router;
}
