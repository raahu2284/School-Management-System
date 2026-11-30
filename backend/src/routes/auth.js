import crypto from 'node:crypto';
import { Router } from 'express';
import { authenticate, hashPassword, signToken, verifyPassword } from '../auth.js';
import { sendVerificationOtp } from '../mailer.js';
import {
  MongoEmailOtp,
  MongoPendingSignup,
  MongoStudent,
  MongoTeacher,
  MongoUser,
} from '../db.js';

const OTP_EXPIRY_MINUTES = Math.max(1, Number(process.env.OTP_EXPIRY_MINUTES) || 10);
const OTP_RESEND_DELAY_MS = 60 * 1000;
const MAX_OTP_ATTEMPTS = 5;

function hashOtp(email, otp) {
  return crypto.createHmac('sha256', process.env.JWT_SECRET || 'oakridge-sms-dev-secret-change-in-prod')
    .update(`${email}:${otp}`)
    .digest('hex');
}

export function createAuthRouter(_db, { sendOtpEmail = sendVerificationOtp } = {}) {
  const router = Router();

  const sendOtp = (fixedRole) => async (req, res) => {
    const email = String(req.body?.email || '').trim().toLowerCase();
    const role = fixedRole || String(req.body?.role || '').toLowerCase();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      return res.status(400).json({ error: 'A valid email address is required' });
    }
    if (!['student', 'teacher'].includes(role)) {
      return res.status(400).json({ error: 'Signup role must be student or teacher' });
    }
    if (await MongoUser.findOne({ email })) {
      return res.status(409).json({ error: 'An account with this email already exists' });
    }

    const now = Date.now();
    const existing = await MongoEmailOtp.findOne({ email });
    if (existing && now - existing.lastSentAt < OTP_RESEND_DELAY_MS) {
      const retryAfter = Math.ceil((OTP_RESEND_DELAY_MS - (now - existing.lastSentAt)) / 1000);
      return res.status(429).json({ error: `Please wait ${retryAfter} seconds before requesting another code` });
    }

    const otp = String(crypto.randomInt(0, 1000000)).padStart(6, '0');
    try {
      await sendOtpEmail({ to: email, otp, expiresInMinutes: OTP_EXPIRY_MINUTES });
    } catch (error) {
      const message = error instanceof Error ? error.message.replace(/[\w.+-]+@[\w.-]+/g, '[email redacted]') : String(error);
      console.error('[Auth] Verification email delivery failed:', {
        code: error?.code,
        responseCode: error?.responseCode,
        command: error?.command,
        message,
      });
      return res.status(502).json({ error: 'Could not send verification email. Check the backend logs and mail settings, then try again.' });
    }

    await MongoEmailOtp.findOneAndUpdate(
      { email },
      { role, codeHash: hashOtp(email, otp), expiresAt: now + OTP_EXPIRY_MINUTES * 60 * 1000, lastSentAt: now, attempts: 0 },
      { upsert: true, new: true }
    );
    return res.json({ message: 'Verification code sent to your email' });
  };

  router.post('/send-otp', sendOtp());
  router.post('/send-otp/student', sendOtp('student'));
  router.post('/send-otp/teacher', sendOtp('teacher'));

  const createSignup = (fixedRole) => async (req, res) => {
    const body = req.body || {};
    const role = fixedRole || String(body.role || '').toLowerCase();
    const name = String(body.name || '').trim();
    const email = String(body.email || '').trim().toLowerCase();
    const password = String(body.password || '');
    const otp = String(body.otp || '').trim();

    if (!name || !email || !password) return res.status(400).json({ error: 'Name, email and password are required' });
    if (!['student', 'teacher'].includes(role)) return res.status(400).json({ error: 'Signup role must be student or teacher' });
    if (password.length < 6) return res.status(400).json({ error: 'Password must be at least 6 characters' });
    if (await MongoUser.findOne({ email })) return res.status(409).json({ error: 'An account with this email already exists' });

    let profile;
    if (role === 'student') {
      const { gender, dob, guardian_name, guardian_phone } = body;
      if (!gender || !dob || !guardian_name || !guardian_phone) {
        return res.status(400).json({ error: 'Gender, date of birth, guardian name and guardian phone are required' });
      }
      profile = {
        classId: body.class_id || null,
        rollNo: body.roll_no || null,
        gender,
        dob,
        guardianName: guardian_name,
        guardianPhone: guardian_phone,
        address: body.address || '',
      };
    } else {
      if (!body.phone) return res.status(400).json({ error: 'Phone number is required for teacher signup' });
      profile = {
        department: body.department || 'General',
        qualification: body.qualification || 'Not specified',
        phone: body.phone,
        joiningDate: body.joining_date || new Date().toISOString().slice(0, 10),
      };
    }

    const savePending = () => MongoPendingSignup.findOneAndUpdate(
      { email },
      { role, name, passwordHash: hashPassword(password), profile },
      { upsert: true, new: true }
    );

    if (!/^\d{6}$/.test(otp)) {
      await savePending();
      return res.status(202).json({ pending: true, message: 'Signup saved as pending. Request and verify an email code to activate your account.' });
    }

    const otpRecord = await MongoEmailOtp.findOne({ email });
    if (!otpRecord || otpRecord.role !== role || otpRecord.expiresAt <= Date.now()) {
      await savePending();
      return res.status(202).json({ pending: true, message: 'Signup remains pending until a valid verification code is entered.' });
    }
    if (otpRecord.attempts >= MAX_OTP_ATTEMPTS) {
      await MongoEmailOtp.deleteOne({ email });
      return res.status(429).json({ pending: true, error: 'Too many incorrect codes; request a new code.' });
    }
    if (!crypto.timingSafeEqual(Buffer.from(hashOtp(email, otp), 'hex'), Buffer.from(otpRecord.codeHash, 'hex'))) {
      otpRecord.attempts += 1;
      await otpRecord.save();
      await savePending();
      return res.status(400).json({ error: 'Incorrect verification code. Your signup remains pending.' });
    }

    try {
      const avatarInitials = name.split(/\s+/).filter(Boolean).slice(0, 2).map((part) => part[0].toUpperCase()).join('');
      const user = await MongoUser.create({ name, email, passwordHash: hashPassword(password), role, avatarInitials });
      let profileId;
      if (role === 'student') {
        const count = await MongoStudent.countDocuments({ admissionNo: new RegExp(`^OAK-${new Date().getFullYear()}-`) });
        const admissionNo = `OAK-${new Date().getFullYear()}-${String(count + 1).padStart(3, '0')}`;
        const student = await MongoStudent.create({
          admissionNo,
          name,
          email,
          classId: profile.classId,
          rollNo: profile.rollNo,
          gender: profile.gender,
          dob: profile.dob,
          guardianName: profile.guardianName,
          guardianPhone: profile.guardianPhone,
          address: profile.address,
          status: 'active',
        });
        profileId = student._id;
      } else {
        const count = await MongoTeacher.countDocuments({ employeeId: new RegExp(`^EMP-${new Date().getFullYear()}-`) });
        const teacher = await MongoTeacher.create({
          employeeId: `EMP-${new Date().getFullYear()}-${String(count + 1).padStart(3, '0')}`,
          name,
          email,
          department: profile.department,
          qualification: profile.qualification,
          phone: profile.phone,
          joiningDate: profile.joiningDate,
          status: 'active',
        });
        profileId = teacher._id;
      }
      await MongoEmailOtp.deleteOne({ email });
      await MongoPendingSignup.deleteOne({ email });
      const payload = { id: user._id.toString(), name, email, role, avatar_initials: avatarInitials };
      if (role === 'student') payload.studentId = profileId.toString();
      if (role === 'teacher') payload.teacherId = profileId.toString();
      return res.status(201).json({ token: signToken(payload), user: payload });
    } catch (error) {
      if (error.code === 11000) return res.status(409).json({ error: 'Email or generated account identifier already exists' });
      return res.status(500).json({ error: 'Could not create account' });
    }
  };

  router.post('/signup', createSignup());
  router.post('/signup/student', createSignup('student'));
  router.post('/signup/teacher', createSignup('teacher'));

  router.post('/login', async (req, res) => {
    const email = String(req.body?.email || '').trim().toLowerCase();
    const password = String(req.body?.password || '');
    if (!email || !password) return res.status(400).json({ error: 'Email and password are required' });
    const user = await MongoUser.findOne({ email });
    if (!user || !verifyPassword(password, user.passwordHash)) return res.status(401).json({ error: 'Invalid email or password' });
    const payload = { id: user._id.toString(), name: user.name, email: user.email, role: user.role, avatar_initials: user.avatarInitials };
    if (user.role === 'student') {
      const student = await MongoStudent.findOne({ email: user.email });
      if (student) payload.studentId = student._id.toString();
    } else if (user.role === 'teacher') {
      const teacher = await MongoTeacher.findOne({ email: user.email });
      if (teacher) payload.teacherId = teacher._id.toString();
    }
    return res.json({ token: signToken(payload), user: payload });
  });

  router.get('/me', authenticate, (req, res) => res.json({ user: req.user }));
  return router;
}
