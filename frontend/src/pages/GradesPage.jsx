import { Plus, Trash2 } from 'lucide-react';
import { useEffect, useState } from 'react';
import { apiRequest } from '../api/client.js';
import { Modal } from '../components/Modal.jsx';

export function GradesPage({ user }) {
  const [grades, setGrades] = useState([]);
  const [classes, setClasses] = useState([]);
  const [subjects, setSubjects] = useState([]);
  const [students, setStudents] = useState([]);

  const [classFilter, setClassFilter] = useState('');
  const [subjectFilter, setSubjectFilter] = useState('');
  const [error, setError] = useState('');
  const [showModal, setShowModal] = useState(false);

  const [form, setForm] = useState({
    exam_name: 'Midterm 2026',
    student_id: '',
    subject_id: '',
    score: 85,
    max_score: 100,
    remarks: '',
  });

  const canEdit = user.role === 'admin' || user.role === 'teacher';

  const loadData = async () => {
    try {
      const params = new URLSearchParams();
      if (classFilter) params.set('classId', classFilter);
      if (subjectFilter) params.set('subjectId', subjectFilter);
      if (user.role === 'student' && user.studentId) params.set('studentId', user.studentId);

      const [gRes, cRes, subRes, stRes] = await Promise.all([
        apiRequest(`/grades?${params.toString()}`),
        apiRequest('/academics/classes'),
        apiRequest('/academics/subjects'),
        apiRequest('/students'),
      ]);
      setGrades(gRes.grades);
      setClasses(cRes.classes);
      setSubjects(subRes.subjects);
      setStudents(stRes.students);
      setError('');
    } catch (err) {
      setError(err.message);
    }
  };

  useEffect(() => {
    loadData();
  }, [classFilter, subjectFilter]);

  const handleSave = async (e) => {
    e.preventDefault();
    try {
      await apiRequest('/grades', {
        method: 'POST',
        body: JSON.stringify(form),
      });
      setShowModal(false);
      await loadData();
    } catch (err) {
      setError(err.message);
    }
  };

  const handleDelete = async (id) => {
    try {
      await apiRequest(`/grades/${id}`, { method: 'DELETE' });
      await loadData();
    } catch (err) {
      setError(err.message);
    }
  };

  return (
    <div>
      {error && <div className="toast-banner toast-error">{error}</div>}

      <div className="toolbar">
        <div className="toolbar-group">
          {user.role !== 'student' && (
            <select className="select" value={classFilter} onChange={(e) => setClassFilter(e.target.value)}>
              <option value="">All Classes</option>
              {classes.map((c) => (
                <option key={c.id} value={c.id}>{c.name}</option>
              ))}
            </select>
          )}
          <select className="select" value={subjectFilter} onChange={(e) => setSubjectFilter(e.target.value)}>
            <option value="">All Subjects</option>
            {subjects.map((s) => (
              <option key={s.id} value={s.id}>{s.name} ({s.code})</option>
            ))}
          </select>
        </div>

        {canEdit && (
          <button
            type="button"
            className="btn btn-primary"
            onClick={() => {
              setForm({
                exam_name: 'Midterm 2026',
                student_id: students[0]?.id || '',
                subject_id: subjects[0]?.id || '',
                score: 85,
                max_score: 100,
                remarks: '',
              });
              setShowModal(true);
            }}
          >
            <Plus size={16} /> Record Grade
          </button>
        )}
      </div>

      <div className="card" style={{ padding: 0 }}>
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>Exam</th>
                <th>Student</th>
                <th>Class</th>
                <th>Subject</th>
                <th>Score</th>
                <th>Grade</th>
                <th>Remarks</th>
                {canEdit && <th style={{ textAlign: 'right' }}>Actions</th>}
              </tr>
            </thead>
            <tbody>
              {grades.map((g) => (
                <tr key={g.id}>
                  <td style={{ fontWeight: 600 }}>{g.exam_name}</td>
                  <td>
                    <div>{g.student_name}</div>
                    <div className="mono" style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>{g.admission_no}</div>
                  </td>
                  <td>{g.class_name || '—'}</td>
                  <td>{g.subject_name}</td>
                  <td className="mono">
                    {g.score} / {g.max_score}
                  </td>
                  <td>
                    <span
                      className={`badge ${
                        g.grade_letter.startsWith('A')
                          ? 'badge-success'
                          : g.grade_letter === 'B'
                          ? 'badge-info'
                          : g.grade_letter === 'C'
                          ? 'badge-warning'
                          : 'badge-danger'
                      }`}
                    >
                      {g.grade_letter}
                    </span>
                  </td>
                  <td style={{ color: 'var(--text-secondary)' }}>{g.remarks || '—'}</td>
                  {canEdit && (
                    <td style={{ textAlign: 'right' }}>
                      <button
                        type="button"
                        className="icon-btn"
                        style={{ color: 'var(--danger)' }}
                        onClick={() => handleDelete(g.id)}
                      >
                        <Trash2 size={16} />
                      </button>
                    </td>
                  )}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {showModal && (
        <Modal
          title="Record Exam Grade"
          onClose={() => setShowModal(false)}
          footer={
            <>
              <button type="button" className="btn btn-secondary" onClick={() => setShowModal(false)}>Cancel</button>
              <button type="submit" form="grade-form" className="btn btn-primary">Save Grade</button>
            </>
          }
        >
          <form id="grade-form" onSubmit={handleSave} className="form-grid">
            <div className="form-field full">
              <label>Exam Name</label>
              <input className="input" value={form.exam_name} onChange={(e) => setForm({ ...form, exam_name: e.target.value })} required />
            </div>
            <div className="form-field">
              <label>Student</label>
              <select className="select" value={form.student_id} onChange={(e) => setForm({ ...form, student_id: e.target.value })} required>
                {students.map((st) => <option key={st.id} value={st.id}>{st.name} ({st.admission_no})</option>)}
              </select>
            </div>
            <div className="form-field">
              <label>Subject</label>
              <select className="select" value={form.subject_id} onChange={(e) => setForm({ ...form, subject_id: e.target.value })} required>
                {subjects.map((sub) => <option key={sub.id} value={sub.id}>{sub.name} ({sub.code})</option>)}
              </select>
            </div>
            <div className="form-field">
              <label>Score Obtained</label>
              <input type="number" step="0.5" min="0" className="input" value={form.score} onChange={(e) => setForm({ ...form, score: e.target.value })} required />
            </div>
            <div className="form-field">
              <label>Maximum Score</label>
              <input type="number" min="1" className="input" value={form.max_score} onChange={(e) => setForm({ ...form, max_score: e.target.value })} required />
            </div>
            <div className="form-field full">
              <label>Teacher Remarks</label>
              <input className="input" value={form.remarks} onChange={(e) => setForm({ ...form, remarks: e.target.value })} />
            </div>
          </form>
        </Modal>
      )}
    </div>
  );
}
