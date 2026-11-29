import { Plus, Trash2 } from 'lucide-react';
import { useEffect, useState } from 'react';
import { apiRequest } from '../api/client.js';
import { Modal } from '../components/Modal.jsx';

const DAYS = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday'];
const PERIODS = ['08:30 - 09:30', '09:45 - 10:45', '11:00 - 12:00', '13:00 - 14:00'];
const GRADES = Array.from({ length: 10 }, (_, index) => index + 1);
const SECTIONS = ['A', 'B', 'C', 'D'];

export function AcademicsPage({ user }) {
  const [tab, setTab] = useState('classes');
  const [classes, setClasses] = useState([]);
  const [subjects, setSubjects] = useState([]);
  const [teachers, setTeachers] = useState([]);
  const [slots, setSlots] = useState([]);
  const [selectedClassId, setSelectedClassId] = useState('');
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [generatingClasses, setGeneratingClasses] = useState(false);

  const [modalType, setModalType] = useState(null);
  const [classForm, setClassForm] = useState({ grade_level: 10, section: 'A', room: '', capacity: 35, teacher_id: '' });
  const [subjectForm, setSubjectForm] = useState({ code: '', name: '', class_id: '', teacher_id: '', weekly_hours: 4 });
  const [slotForm, setSlotForm] = useState({ class_id: '', day_of_week: 'Monday', period_slot: PERIODS[0], subject_id: '', room: '' });

  const isAdmin = user.role === 'admin';
  const canEditSchedule = user.role === 'admin' || user.role === 'teacher';

  const loadAll = async () => {
    try {
      const [clsRes, subRes, tRes] = await Promise.all([
        apiRequest('/academics/classes'),
        apiRequest('/academics/subjects'),
        apiRequest('/teachers'),
      ]);
      setClasses(clsRes.classes);
      setSubjects(subRes.subjects);
      setTeachers(tRes.teachers);
      const activeCid = selectedClassId || String(clsRes.classes[0]?.id || '');
      if (activeCid && !selectedClassId) setSelectedClassId(activeCid);
      if (activeCid) {
        const ttRes = await apiRequest(`/academics/timetable?classId=${activeCid}`);
        setSlots(ttRes.slots);
      }
      setError('');
    } catch (err) {
      setError(err.message);
    }
  };

  useEffect(() => {
    loadAll();
  }, []);

  useEffect(() => {
    if (!selectedClassId) return;
    apiRequest(`/academics/timetable?classId=${selectedClassId}`)
      .then((res) => setSlots(res.slots))
      .catch((err) => setError(err.message));
  }, [selectedClassId]);

  const handleCreateClass = async (e) => {
    e.preventDefault();
    try {
      const className = `Grade ${classForm.grade_level} - ${classForm.section}`;
      await apiRequest('/academics/classes', {
        method: 'POST',
        body: JSON.stringify({ ...classForm, name: className }),
      });
      setModalType(null);
      await loadAll();
    } catch (err) {
      setError(err.message);
    }
  };

  const handleGenerateClasses = async () => {
    setGeneratingClasses(true);
    setError('');
    setSuccess('');
    try {
      const result = await apiRequest('/academics/classes/generate', {
        method: 'POST',
        body: JSON.stringify({}),
      });
      setSuccess(`Created ${result.createdCount} classes and updated ${result.updatedCount} room assignments.`);
      await loadAll();
    } catch (err) {
      setError(err.message);
    } finally {
      setGeneratingClasses(false);
    }
  };

  const handleCreateSubject = async (e) => {
    e.preventDefault();
    try {
      await apiRequest('/academics/subjects', { method: 'POST', body: JSON.stringify(subjectForm) });
      setModalType(null);
      await loadAll();
    } catch (err) {
      setError(err.message);
    }
  };

  const handleCreateSlot = async (e) => {
    e.preventDefault();
    try {
      await apiRequest('/academics/timetable', { method: 'POST', body: JSON.stringify(slotForm) });
      setModalType(null);
      const ttRes = await apiRequest(`/academics/timetable?classId=${selectedClassId}`);
      setSlots(ttRes.slots);
    } catch (err) {
      setError(err.message);
    }
  };

  const deleteSlot = async (id) => {
    try {
      await apiRequest(`/academics/timetable/${id}`, { method: 'DELETE' });
      const ttRes = await apiRequest(`/academics/timetable?classId=${selectedClassId}`);
      setSlots(ttRes.slots);
    } catch (err) {
      setError(err.message);
    }
  };

  return (
    <div>
      {error && <div className="toast-banner toast-error">{error}</div>}
      {success && <div className="toast-banner toast-success">{success}</div>}

      <div className="tabs">
        <button type="button" className={`tab-btn ${tab === 'classes' ? 'active' : ''}`} onClick={() => setTab('classes')}>
          Classes ({classes.length})
        </button>
        <button type="button" className={`tab-btn ${tab === 'subjects' ? 'active' : ''}`} onClick={() => setTab('subjects')}>
          Subjects ({subjects.length})
        </button>
        <button type="button" className={`tab-btn ${tab === 'timetable' ? 'active' : ''}`} onClick={() => setTab('timetable')}>
          Weekly Timetable
        </button>
      </div>

      {tab === 'classes' && (
        <div>
          {isAdmin && (
            <div className="toolbar" style={{ justifyContent: 'flex-end', gap: 8 }}>
              <button
                type="button"
                className="btn btn-secondary"
                onClick={handleGenerateClasses}
                disabled={generatingClasses}
              >
                {generatingClasses ? 'Creating Classes...' : 'Create All 40 Classes'}
              </button>
              <button type="button" className="btn btn-primary" onClick={() => setModalType('class')}>
                <Plus size={16} /> Create Class
              </button>
            </div>
          )}
          <div className="kpi-grid">
            {classes.map((cls) => (
              <div key={cls.id} className="card">
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
                  <h3 style={{ margin: 0, fontSize: '1.05rem' }}>{cls.name}</h3>
                  <span className="badge badge-info">{cls.room}</span>
                </div>
                <div style={{ fontSize: '0.84rem', color: 'var(--text-secondary)', marginBottom: 12 }}>
                  Class Teacher: <strong>{cls.teacher_name || 'Unassigned'}</strong>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.82rem', color: 'var(--text-muted)' }}>
                  <span>{cls.student_count} / {cls.capacity} Students</span>
                  <span>{cls.subject_count} Subjects</span>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {tab === 'subjects' && (
        <div>
          {canEditSchedule && (
            <div className="toolbar" style={{ justifyContent: 'flex-end' }}>
              <button
                type="button"
                className="btn btn-primary"
                onClick={() => {
                  setSubjectForm({ code: '', name: '', class_id: classes[0]?.id || '', teacher_id: teachers[0]?.id || '', weekly_hours: 4 });
                  setModalType('subject');
                }}
              >
                <Plus size={16} /> Add Subject
              </button>
            </div>
          )}
          <div className="card" style={{ padding: 0 }}>
            <div className="table-wrap">
              <table>
                <thead>
                  <tr>
                    <th>Code</th>
                    <th>Subject Name</th>
                    <th>Class</th>
                    <th>Assigned Teacher</th>
                    <th>Weekly Hours</th>
                  </tr>
                </thead>
                <tbody>
                  {subjects.map((sub) => (
                    <tr key={sub.id}>
                      <td className="mono">{sub.code}</td>
                      <td style={{ fontWeight: 600 }}>{sub.name}</td>
                      <td>{sub.class_name}</td>
                      <td>{sub.teacher_name || 'Unassigned'}</td>
                      <td className="mono">{sub.weekly_hours} hrs/wk</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {tab === 'timetable' && (
        <div>
          <div className="toolbar">
            <div className="toolbar-group">
              <label style={{ fontSize: '0.86rem', fontWeight: 600 }}>Class:</label>
              <select
                className="select"
                value={selectedClassId}
                onChange={(e) => setSelectedClassId(e.target.value)}
              >
                {classes.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </select>
            </div>
            {canEditSchedule && (
              <button
                type="button"
                className="btn btn-primary"
                onClick={() => {
                  const classSubs = subjects.filter((s) => String(s.class_id) === String(selectedClassId));
                  setSlotForm({
                    class_id: selectedClassId,
                    day_of_week: 'Monday',
                    period_slot: PERIODS[0],
                    subject_id: classSubs[0]?.id || subjects[0]?.id || '',
                    room: classes.find((c) => String(c.id) === String(selectedClassId))?.room || 'Room 201',
                  });
                  setModalType('slot');
                }}
              >
                <Plus size={16} /> Assign Slot
              </button>
            )}
          </div>

          <div className="card" style={{ padding: 0 }}>
            <div className="table-wrap">
              <table>
                <thead>
                  <tr>
                    <th>Period</th>
                    {DAYS.map((day) => (
                      <th key={day}>{day}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {PERIODS.map((period) => (
                    <tr key={period}>
                      <td className="mono" style={{ fontWeight: 600, whiteSpace: 'nowrap' }}>
                        {period}
                      </td>
                      {DAYS.map((day) => {
                        const slot = slots.find((s) => s.day_of_week === day && s.period_slot === period);
                        return (
                          <td key={day} style={{ minWidth: 155 }}>
                            {slot ? (
                              <div style={{ background: '#f8fafc', border: '1px solid var(--border)', borderRadius: 8, padding: '8px 10px' }}>
                                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 4 }}>
                                  <span style={{ fontWeight: 600, fontSize: '0.84rem' }}>{slot.subject_name}</span>
                                  {canEditSchedule && (
                                    <button
                                      type="button"
                                      className="icon-btn"
                                      style={{ width: 22, height: 22, color: 'var(--danger)' }}
                                      onClick={() => deleteSlot(slot.id)}
                                      title="Remove slot"
                                    >
                                      <Trash2 size={13} />
                                    </button>
                                  )}
                                </div>
                                <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)', marginTop: 2 }}>
                                  {slot.teacher_name || 'TBA'} • {slot.room}
                                </div>
                              </div>
                            ) : (
                              <span style={{ color: '#cbd5e1', fontSize: '0.8rem' }}>—</span>
                            )}
                          </td>
                        );
                      })}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {modalType === 'class' && (
        <Modal
          title="Create New Class"
          onClose={() => setModalType(null)}
          footer={
            <>
              <button type="button" className="btn btn-secondary" onClick={() => setModalType(null)}>Cancel</button>
              <button type="submit" form="class-form" className="btn btn-primary">Create Class</button>
            </>
          }
        >
          <form id="class-form" onSubmit={handleCreateClass} className="form-grid">
            <div className="form-field">
              <label>Grade</label>
              <select
                className="select"
                value={classForm.grade_level}
                onChange={(e) => setClassForm({ ...classForm, grade_level: Number(e.target.value) })}
              >
                {GRADES.map((grade) => (
                  <option key={grade} value={grade}>Grade {grade}</option>
                ))}
              </select>
            </div>
            <div className="form-field">
              <label>Section</label>
              <select
                className="select"
                value={classForm.section}
                onChange={(e) => setClassForm({ ...classForm, section: e.target.value })}
              >
                {SECTIONS.map((section) => (
                  <option key={section} value={section}>Section {section}</option>
                ))}
              </select>
            </div>
            <div className="form-field">
              <label>Room</label>
              <input className="input" placeholder="Room 104" value={classForm.room} onChange={(e) => setClassForm({ ...classForm, room: e.target.value })} required />
            </div>
            <div className="form-field">
              <label>Capacity</label>
              <input type="number" className="input" value={classForm.capacity} onChange={(e) => setClassForm({ ...classForm, capacity: e.target.value })} required />
            </div>
            <div className="form-field">
              <label>Class Teacher</label>
              <select className="select" value={classForm.teacher_id} onChange={(e) => setClassForm({ ...classForm, teacher_id: e.target.value })}>
                <option value="">Unassigned</option>
                {teachers.map((t) => <option key={t.id} value={t.id}>{t.name}</option>)}
              </select>
            </div>
          </form>
        </Modal>
      )}

      {modalType === 'subject' && (
        <Modal
          title="Add Subject"
          onClose={() => setModalType(null)}
          footer={
            <>
              <button type="button" className="btn btn-secondary" onClick={() => setModalType(null)}>Cancel</button>
              <button type="submit" form="subject-form" className="btn btn-primary">Save Subject</button>
            </>
          }
        >
          <form id="subject-form" onSubmit={handleCreateSubject} className="form-grid">
            <div className="form-field">
              <label>Subject Code</label>
              <input className="input" placeholder="BIO-10A" value={subjectForm.code} onChange={(e) => setSubjectForm({ ...subjectForm, code: e.target.value })} required />
            </div>
            <div className="form-field">
              <label>Subject Name</label>
              <input className="input" value={subjectForm.name} onChange={(e) => setSubjectForm({ ...subjectForm, name: e.target.value })} required />
            </div>
            <div className="form-field">
              <label>Class</label>
              <select className="select" value={subjectForm.class_id} onChange={(e) => setSubjectForm({ ...subjectForm, class_id: e.target.value })} required>
                {classes.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
              </select>
            </div>
            <div className="form-field">
              <label>Teacher</label>
              <select className="select" value={subjectForm.teacher_id} onChange={(e) => setSubjectForm({ ...subjectForm, teacher_id: e.target.value })}>
                <option value="">Unassigned</option>
                {teachers.map((t) => <option key={t.id} value={t.id}>{t.name}</option>)}
              </select>
            </div>
          </form>
        </Modal>
      )}

      {modalType === 'slot' && (
        <Modal
          title="Assign Timetable Slot"
          onClose={() => setModalType(null)}
          footer={
            <>
              <button type="button" className="btn btn-secondary" onClick={() => setModalType(null)}>Cancel</button>
              <button type="submit" form="slot-form" className="btn btn-primary">Save Slot</button>
            </>
          }
        >
          <form id="slot-form" onSubmit={handleCreateSlot} className="form-grid">
            <div className="form-field">
              <label>Day</label>
              <select className="select" value={slotForm.day_of_week} onChange={(e) => setSlotForm({ ...slotForm, day_of_week: e.target.value })}>
                {DAYS.map((d) => <option key={d} value={d}>{d}</option>)}
              </select>
            </div>
            <div className="form-field">
              <label>Time Slot</label>
              <select className="select" value={slotForm.period_slot} onChange={(e) => setSlotForm({ ...slotForm, period_slot: e.target.value })}>
                {PERIODS.map((p) => <option key={p} value={p}>{p}</option>)}
              </select>
            </div>
            <div className="form-field">
              <label>Subject</label>
              <select className="select" value={slotForm.subject_id} onChange={(e) => setSlotForm({ ...slotForm, subject_id: e.target.value })} required>
                {subjects.map((s) => <option key={s.id} value={s.id}>{s.name} ({s.code})</option>)}
              </select>
            </div>
            <div className="form-field">
              <label>Room</label>
              <input className="input" value={slotForm.room} onChange={(e) => setSlotForm({ ...slotForm, room: e.target.value })} required />
            </div>
          </form>
        </Modal>
      )}
    </div>
  );
}
