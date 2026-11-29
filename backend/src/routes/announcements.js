import { Router } from 'express';
import { authenticate, requireRole } from '../auth.js';
import { handleDbError, missingFields } from './helpers.js';
import { MongoAnnouncement } from '../db.js';

export function createAnnouncementsRouter(db) {
  const router = Router();

  router.get('/', authenticate, async (req, res) => {
    const role = req.user.role;
    const filter = role === 'admin' ? {} : { audience: { $in: ['all', role === 'student' ? 'students' : 'teachers'] } };
    const rows = await MongoAnnouncement.find(filter).sort({ createdAt: -1 }).lean();
    res.json({ announcements: rows.map((row) => ({
      ...row,
      id: row._id.toString(),
      author_name: row.authorName,
    })) });
  });

  router.post('/', authenticate, requireRole('admin', 'teacher'), async (req, res) => {
    const missing = missingFields(req.body, ['title', 'content']);
    if (missing.length) {
      return res.status(400).json({ error: `Missing required fields: ${missing.join(', ')}` });
    }

    const { title, content, audience = 'all', priority = 'normal' } = req.body;
    try {
      const created = await MongoAnnouncement.create({
        title: title.trim(), content: content.trim(), audience, priority, authorName: req.user.name,
      });
      res.status(201).json({ announcement: { ...created.toObject(), id: created._id.toString(), author_name: created.authorName } });
    } catch (err) {
      handleDbError(res, err);
    }
  });

  router.delete('/:id', authenticate, requireRole('admin'), async (req, res) => {
    const deleted = await MongoAnnouncement.findByIdAndDelete(req.params.id);
    if (!deleted) return res.status(404).json({ error: 'Announcement not found' });
    res.json({ deleted: true });
  });

  return router;
}
