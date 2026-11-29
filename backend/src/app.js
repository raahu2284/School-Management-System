import cors from 'cors';
import express from 'express';
import { mongoose } from './mongoose.js';
import { createAcademicsRouter } from './routes/academics.js';
import { createAnnouncementsRouter } from './routes/announcements.js';
import { createAttendanceRouter } from './routes/attendance.js';
import { createAuthRouter } from './routes/auth.js';
import { createDashboardRouter } from './routes/dashboard.js';
import { createFeesRouter } from './routes/fees.js';
import { createGradesRouter } from './routes/grades.js';
import { createLeavesRouter } from './routes/leaves.js';
import { createStudentsRouter } from './routes/students.js';
import { createTeachersRouter } from './routes/teachers.js';

const MONGOOSE_STATE = ['disconnected', 'connected', 'connecting', 'disconnecting'];

/**
 * Create and configure the Express application with all School Management API routes.
 */
export function createApp(db, authOptions) {
  const app = express();
  app.use(cors());
  app.use(express.json());

  app.get('/api/health', (_req, res) => {
    res.json({ status: 'ok', service: 'oakridge-sms-api' });
  });

  /** Reports the live MongoDB/Mongoose connection state. */
  app.get('/api/db-status', (_req, res) => {
    const mongoState = MONGOOSE_STATE[mongoose.connection.readyState] || 'unknown';
    const mongoDb = mongoose.connection.db?.databaseName || 'auth-first';
    res.json({
      mongodb: {
        status: mongoState,
        database: mongoDb,
        host: mongoose.connection.host || null,
        port: mongoose.connection.port || null,
      },
    });
  });

  app.use('/api/auth', createAuthRouter(db, authOptions));
  app.use('/api/dashboard', createDashboardRouter(db));
  app.use('/api/students', createStudentsRouter(db));
  app.use('/api/teachers', createTeachersRouter(db));
  app.use('/api/academics', createAcademicsRouter(db));
  app.use('/api/attendance', createAttendanceRouter(db));
  app.use('/api/grades', createGradesRouter(db));
  app.use('/api/fees', createFeesRouter(db));
  app.use('/api/announcements', createAnnouncementsRouter(db));
  app.use('/api/leaves', createLeavesRouter(db));

  app.use((_req, res) => {
    res.status(404).json({ error: 'API route not found' });
  });

  return app;
}
