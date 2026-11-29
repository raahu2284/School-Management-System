import { hashPassword } from './auth.js';
import { computeLetterGrade } from './db.js';
import {
  MongoAnnouncement,
  MongoAttendance,
  MongoClass,
  MongoFee,
  MongoGrade,
  MongoLeaveRequest,
  MongoStudent,
  MongoSubject,
  MongoTeacher,
  MongoTimetableSlot,
  MongoUser,
} from './db.js';

function isoDateDaysAgo(daysAgo) {
  const date = new Date();
  date.setDate(date.getDate() - daysAgo);
  return date.toISOString().slice(0, 10);
}

export async function seedIfEmpty() {
  if (await MongoUser.exists({})) return;

  await Promise.all([
    MongoUser.create([
      { name: 'Dr. Elena Vance', email: 'admin@oakridge.edu', passwordHash: hashPassword('admin123'), role: 'admin', avatarInitials: 'EV' },
      { name: 'Prof. Marcus Sterling', email: 'teacher@oakridge.edu', passwordHash: hashPassword('teacher123'), role: 'teacher', avatarInitials: 'MS' },
      { name: 'Aarav Sharma', email: 'student@oakridge.edu', passwordHash: hashPassword('student123'), role: 'student', avatarInitials: 'AS' },
    ]),
  ]);

  const teachers = await MongoTeacher.create([
    { employeeId: 'EMP-101', name: 'Prof. Marcus Sterling', email: 'teacher@oakridge.edu', department: 'Mathematics', qualification: 'M.Sc. Applied Mathematics', phone: '+1 (555) 201-4410', joiningDate: '2020-08-15', status: 'active' },
    { employeeId: 'EMP-102', name: 'Dr. Clara Chen', email: 'clara.chen@oakridge.edu', department: 'Science', qualification: 'Ph.D. Physics', phone: '+1 (555) 201-4411', joiningDate: '2019-06-10', status: 'active' },
    { employeeId: 'EMP-103', name: 'Sarah Jenkins', email: 'sarah.jenkins@oakridge.edu', department: 'Humanities', qualification: 'M.A. English Literature', phone: '+1 (555) 201-4412', joiningDate: '2021-01-20', status: 'active' },
    { employeeId: 'EMP-104', name: 'David Okafor', email: 'david.okafor@oakridge.edu', department: 'Computer Science', qualification: 'M.Tech Software Systems', phone: '+1 (555) 201-4413', joiningDate: '2022-07-01', status: 'active' },
    { employeeId: 'EMP-105', name: 'Priya Nair', email: 'priya.nair@oakridge.edu', department: 'Chemistry', qualification: 'M.Sc. Organic Chemistry', phone: '+1 (555) 201-4414', joiningDate: '2021-09-05', status: 'on_leave' },
  ]);

  const classes = await MongoClass.create([
    { name: 'Grade 10 - A', gradeLevel: 10, section: 'A', room: 'Room 201', capacity: 35, teacherId: teachers[0]._id },
    { name: 'Grade 10 - B', gradeLevel: 10, section: 'B', room: 'Room 202', capacity: 35, teacherId: teachers[2]._id },
    { name: 'Grade 11 - Science', gradeLevel: 11, section: 'S', room: 'Lab Wing 301', capacity: 30, teacherId: teachers[1]._id },
    { name: 'Grade 12 - STEM', gradeLevel: 12, section: 'A', room: 'Room 405', capacity: 32, teacherId: teachers[3]._id },
  ]);

  const subjects = await MongoSubject.create([
    { code: 'MATH-10A', name: 'Advanced Algebra', classId: classes[0]._id, teacherId: teachers[0]._id, weeklyHours: 5 },
    { code: 'PHYS-10A', name: 'General Physics', classId: classes[0]._id, teacherId: teachers[1]._id, weeklyHours: 4 },
    { code: 'ENG-10A', name: 'English Literature', classId: classes[0]._id, teacherId: teachers[2]._id, weeklyHours: 4 },
    { code: 'CS-10A', name: 'Computer Science Foundations', classId: classes[0]._id, teacherId: teachers[3]._id, weeklyHours: 3 },
    { code: 'MATH-10B', name: 'Geometry & Trigonometry', classId: classes[1]._id, teacherId: teachers[0]._id, weeklyHours: 5 },
    { code: 'ENG-10B', name: 'World Literature', classId: classes[1]._id, teacherId: teachers[2]._id, weeklyHours: 4 },
    { code: 'PHYS-11S', name: 'Mechanics & Optics', classId: classes[2]._id, teacherId: teachers[1]._id, weeklyHours: 5 },
    { code: 'CHEM-11S', name: 'Organic Chemistry', classId: classes[2]._id, teacherId: teachers[4]._id, weeklyHours: 4 },
    { code: 'CS-12A', name: 'Data Structures & Algorithms', classId: classes[3]._id, teacherId: teachers[3]._id, weeklyHours: 5 },
    { code: 'MATH-12A', name: 'Calculus & Linear Algebra', classId: classes[3]._id, teacherId: teachers[0]._id, weeklyHours: 5 },
  ]);

  const students = await MongoStudent.create([
    { admissionNo: 'OAK-2026-001', name: 'Aarav Sharma', email: 'student@oakridge.edu', classId: classes[0]._id, rollNo: 1, gender: 'Male', dob: '2010-04-12', guardianName: 'Rajesh Sharma', guardianPhone: '+1 (555) 310-1001', address: '42 Maple Ave', status: 'active', enrolledAt: '2024-04-01' },
    { admissionNo: 'OAK-2026-002', name: 'Maya Lin', email: 'maya.lin@oakridge.edu', classId: classes[0]._id, rollNo: 2, gender: 'Female', dob: '2010-07-23', guardianName: 'Wei Lin', guardianPhone: '+1 (555) 310-1002', address: '18 Oakwood Dr', status: 'active', enrolledAt: '2024-04-01' },
    { admissionNo: 'OAK-2026-003', name: "Liam O'Connor", email: 'liam.oconnor@oakridge.edu', classId: classes[0]._id, rollNo: 3, gender: 'Male', dob: '2010-02-19', guardianName: "Sean O'Connor", guardianPhone: '+1 (555) 310-1003', address: '95 Birch Ln', status: 'active', enrolledAt: '2024-04-01' },
    { admissionNo: 'OAK-2026-004', name: 'Zara Al-Mansoor', email: 'zara.almansoor@oakridge.edu', classId: classes[0]._id, rollNo: 4, gender: 'Female', dob: '2010-11-05', guardianName: 'Tariq Al-Mansoor', guardianPhone: '+1 (555) 310-1004', address: '71 Cedar Blvd', status: 'active', enrolledAt: '2024-04-01' },
    { admissionNo: 'OAK-2026-005', name: 'Noah Takahashi', email: 'noah.t@oakridge.edu', classId: classes[1]._id, rollNo: 1, gender: 'Male', dob: '2010-05-30', guardianName: 'Kenji Takahashi', guardianPhone: '+1 (555) 310-1005', address: '12 Pine St', status: 'active', enrolledAt: '2024-04-02' },
    { admissionNo: 'OAK-2026-006', name: 'Sophia Martinez', email: 'sophia.m@oakridge.edu', classId: classes[1]._id, rollNo: 2, gender: 'Female', dob: '2010-09-14', guardianName: 'Elena Martinez', guardianPhone: '+1 (555) 310-1006', address: '304 Elm Ct', status: 'active', enrolledAt: '2024-04-02' },
    { admissionNo: 'OAK-2026-007', name: 'Ethan Brooks', email: 'ethan.b@oakridge.edu', classId: classes[2]._id, rollNo: 1, gender: 'Male', dob: '2009-03-08', guardianName: 'Rachel Brooks', guardianPhone: '+1 (555) 310-1007', address: '88 Willow Way', status: 'active', enrolledAt: '2023-04-01' },
    { admissionNo: 'OAK-2026-008', name: 'Ananya Patel', email: 'ananya.p@oakridge.edu', classId: classes[2]._id, rollNo: 2, gender: 'Female', dob: '2009-08-19', guardianName: 'Vikram Patel', guardianPhone: '+1 (555) 310-1008', address: '19 Spruce Rd', status: 'active', enrolledAt: '2023-04-01' },
    { admissionNo: 'OAK-2026-009', name: 'Lucas Rossi', email: 'lucas.r@oakridge.edu', classId: classes[3]._id, rollNo: 1, gender: 'Male', dob: '2008-01-25', guardianName: 'Marco Rossi', guardianPhone: '+1 (555) 310-1009', address: '55 Chestnut Ave', status: 'active', enrolledAt: '2022-04-01' },
    { admissionNo: 'OAK-2026-010', name: 'Chloe Bennett', email: 'chloe.b@oakridge.edu', classId: classes[3]._id, rollNo: 2, gender: 'Female', dob: '2008-06-11', guardianName: 'Hannah Bennett', guardianPhone: '+1 (555) 310-1010', address: '209 Sycamore St', status: 'active', enrolledAt: '2022-04-01' },
  ]);

  const adminUser = await MongoUser.findOne({ email: 'admin@oakridge.edu' });
  const attendance = [];
  for (let dayOffset = 6; dayOffset >= 0; dayOffset--) {
    const date = isoDateDaysAgo(dayOffset);
    students.forEach((student, index) => {
      let status = 'present';
      let remarks = '';
      if ((dayOffset + index + 1) % 9 === 0) { status = 'absent'; remarks = 'Medical leave'; }
      else if ((dayOffset + index + 1) % 7 === 0) { status = 'late'; remarks = 'Arrived 10m late'; }
      attendance.push({ date, classId: student.classId, studentId: student._id, status, remarks, markedBy: adminUser._id });
    });
  }
  await MongoAttendance.create(attendance);

  await MongoGrade.create([
    ['Midterm 2026', students[0], subjects[0], 94, 'Excellent analytical work'],
    ['Midterm 2026', students[0], subjects[1], 88, 'Strong lab performance'],
    ['Midterm 2026', students[0], subjects[2], 85, 'Well-structured essays'],
    ['Midterm 2026', students[0], subjects[3], 96, 'Top of cohort'],
    ['Midterm 2026', students[1], subjects[0], 91, 'Consistent accuracy'],
    ['Midterm 2026', students[1], subjects[1], 82, 'Good conceptual grasp'],
  ].map(([examName, student, subject, score, remarks]) => ({
    examName, studentId: student._id, subjectId: subject._id, score, maxScore: 100,
    gradeLetter: computeLetterGrade(score, 100), remarks,
  })));

  await MongoFee.create([
    { invoiceNo: 'INV-2026-001', studentId: students[0]._id, title: 'Term 2 Tuition & Lab Fee', amount: 1850, paidAmount: 1850, dueDate: isoDateDaysAgo(-15), status: 'paid', paidAt: isoDateDaysAgo(5) },
    { invoiceNo: 'INV-2026-002', studentId: students[1]._id, title: 'Term 2 Tuition & Lab Fee', amount: 1850, paidAmount: 1850, dueDate: isoDateDaysAgo(-15), status: 'paid', paidAt: isoDateDaysAgo(3) },
    { invoiceNo: 'INV-2026-003', studentId: students[2]._id, title: 'Term 2 Tuition & Lab Fee', amount: 1850, paidAmount: 900, dueDate: isoDateDaysAgo(-10), status: 'partial', paidAt: isoDateDaysAgo(4) },
  ]);

  await MongoTimetableSlot.create([
    { classId: classes[0]._id, dayOfWeek: 'Monday', periodSlot: '08:30 - 09:30', subjectId: subjects[0]._id, room: 'Room 201' },
    { classId: classes[0]._id, dayOfWeek: 'Monday', periodSlot: '09:45 - 10:45', subjectId: subjects[1]._id, room: 'Physics Lab' },
  ]);

  await MongoAnnouncement.create([
    { title: 'Annual Science & Robotics Exhibition', content: 'Project submissions close next Friday.', audience: 'all', priority: 'important', authorName: 'Dr. Elena Vance' },
  ]);

  await MongoLeaveRequest.create([
    { studentId: students[1]._id, classId: classes[0]._id, classTeacherId: teachers[0]._id, leaveType: 'medical', startDate: isoDateDaysAgo(-2), endDate: isoDateDaysAgo(-3), reason: 'Scheduled dental surgery and recovery.', status: 'pending' },
  ]);
}
