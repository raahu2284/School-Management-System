import { Router } from 'express';
import { authenticate } from '../auth.js';
import {
  MongoAnnouncement,
  MongoAttendance,
  MongoClass,
  MongoFee,
  MongoGrade,
  MongoStudent,
  MongoTeacher,
} from '../db.js';

export function createDashboardRouter() {
  const router = Router();

  router.get('/', authenticate, async (req, res) => {
    try {
      const today = new Date().toISOString().slice(0, 10);
      const [totalStudents, totalTeachers, totalClasses] = await Promise.all([
        MongoStudent.countDocuments({ status: 'active' }),
        MongoTeacher.countDocuments({ status: 'active' }),
        MongoClass.countDocuments(),
      ]);

      const todayRecords = await MongoAttendance.find({ date: today }).lean();
      const presentCount = todayRecords.filter((record) => ['present', 'late'].includes(record.status)).length;
      const attendanceRate = todayRecords.length ? Math.round((presentCount / todayRecords.length) * 100) : 0;

      const fees = await MongoFee.find().lean();
      const feeStats = {
        total_billed: fees.reduce((sum, fee) => sum + fee.amount, 0),
        total_collected: fees.reduce((sum, fee) => sum + fee.paidAmount, 0),
        total_pending: fees.reduce((sum, fee) => sum + fee.amount - fee.paidAmount, 0),
        overdue_count: fees.filter((fee) => fee.status === 'overdue').length,
      };

      const trendRecords = await MongoAttendance.find().sort({ date: -1 }).lean();
      const trendMap = new Map();
      for (const record of trendRecords) {
        const item = trendMap.get(record.date) || { date: record.date, total: 0, present: 0, late: 0, absent: 0 };
        item.total += 1;
        if (record.status === 'present') item.present += 1;
        if (record.status === 'late') item.late += 1;
        if (record.status === 'absent') item.absent += 1;
        trendMap.set(record.date, item);
      }
      const attendanceTrend = [...trendMap.values()].sort((a, b) => b.date.localeCompare(a.date)).slice(0, 7).reverse();

      const classes = await MongoClass.find().populate('teacherId', 'name').sort({ gradeLevel: 1, section: 1 }).lean();
      const classBreakdown = await Promise.all(classes.map(async (classItem) => ({
        id: classItem._id.toString(),
        name: classItem.name,
        room: classItem.room,
        capacity: classItem.capacity,
        grade_level: classItem.gradeLevel,
        section: classItem.section,
        teacher_name: classItem.teacherId?.name || null,
        student_count: await MongoStudent.countDocuments({ classId: classItem._id, status: 'active' }),
      })));

      const recentAnnouncements = await MongoAnnouncement.find().sort({ createdAt: -1 }).limit(4).lean();
      let mySummary = null;
      if (req.user.role === 'student' && req.user.studentId) {
        const [myAttendance, myGrades, myFees] = await Promise.all([
          MongoAttendance.find({ studentId: req.user.studentId }).lean(),
          MongoGrade.find({ studentId: req.user.studentId }).lean(),
          MongoFee.find({ studentId: req.user.studentId }).lean(),
        ]);
        const present = myAttendance.filter((record) => ['present', 'late'].includes(record.status)).length;
        const gradeAverage = myGrades.length
          ? Math.round(myGrades.reduce((sum, grade) => sum + (grade.score * 100) / grade.maxScore, 0) / myGrades.length)
          : null;
        mySummary = {
          attendancePct: myAttendance.length ? Math.round((present / myAttendance.length) * 100) : 100,
          averageScore: gradeAverage,
          pendingFees: myFees.reduce((sum, fee) => sum + fee.amount - fee.paidAmount, 0),
        };
      }

      res.json({
        stats: { totalStudents, totalTeachers, totalClasses, attendanceRate, feeStats },
        attendanceTrend,
        classBreakdown,
        recentAnnouncements: recentAnnouncements.map((item) => ({ ...item, id: item._id.toString(), author_name: item.authorName })),
        mySummary,
      });
    } catch (error) {
      res.status(500).json({ error: 'Could not load dashboard data' });
    }
  });

  return router;
}
