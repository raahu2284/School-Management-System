import { Eye, Pencil, Plus, Search, Trash2 } from 'lucide-react';
import { useEffect, useState } from 'react';
import { apiRequest } from '../api/client.js';
import { Modal } from '../components/Modal.jsx';

const EMPTY_FORM = {
  admission_no: '',
  name: '',
  email: '',
  class_id: '',
  roll_no: '',
  gender: 'Female',
  dob: '2010-01-01',
  guardian_name: '',
  guardian_phone: '',
  address: '',
  status: 'active',
};

export function StudentsPage({ user }) {
  const [students, setStudents] = useState([]);
  const [classes, setClasses] = useState([]);
  const [search, setSearch] = useState('');
  const [classFilter, setClassFilter] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [editingStudent, setEditingStudent] = useState(null);
  const [showFormModal, setShowFormModal] = useState(false);
  const [form, setForm] = useState(EMPTY_FORM);
  const [saving, setSaving] = useState(false);

  const [profileData, setProfileData] = useState(null);

  const canEdit = user.role === 'admin' || user.role === 'teacher';
  const canDelete = user.role === 'admin';
  const classGrades = [...new Set(classes.map((classItem) => classItem.grade_level))]
    .sort((a, b) => a - b);

  const loadData = async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      if (search) params.set('search', search);
      if (classFilter) params.set('classId', classFilter);
      const [studRes, clsRes] = await Promise.all([
        apiRequest(`/students?${params.toString()}`),
        apiRequest('/academics/classes'),
      ]);
      setStudents(studRes.students);
      setClasses(clsRes.classes);
      setError('');
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, [search, classFilter]);

  const openCreate = () => {
    setEditingStudent(null);
    setForm({ ...EMPTY_FORM, class_id: classes[0]?.id || '' });
    setShowFormModal(true);
  };

  const openEdit = (student) => {
    setEditingStudent(student);
    setForm({
      admission_no: student.admission_no,
      name: student.name,
      email: student.email,
      class_id: student.class_id || '',
      roll_no: student.roll_no || '',
      gender: student.gender,
      dob: student.dob,
      guardian_name: student.guardian_name,
      guardian_phone: student.guardian_phone,
      address: student.address || '',
      status: student.status,
    });
    setShowFormModal(true);
  };

  const handleSave = async (e) => {
    e.preventDefault();
    setSaving(true);
    setError('');
    try {
      if (editingStudent) {
        await apiRequest(`/students/${editingStudent.id}`, {
          method: 'PUT',
          body: JSON.stringify(form),
        });
      } else {
        await apiRequest('/students', {
          method: 'POST',
          body: JSON.stringify(form),
        });
      }
      setShowFormModal(false);
      await loadData();
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id) => {
    if (!confirm('Delete this student record?')) return;
    try {
      await apiRequest(`/students/${id}`, { method: 'DELETE' });
      await loadData();
    } catch (err) {
      setError(err.message);
    }
  };

  const openProfile = async (id) => {
    try {
      const data = await apiRequest(`/students/${id}`);
      setProfileData(data);
    } catch (err) {
      setError(err.message);
    }
  };

  return (
    <div>
      {error && <div className="toast-banner toast-error">{error}</div>}

      <div className="toolbar">
        <div className="toolbar-group">
          <div className="search-box">
            <Search size={16} />
            <input
              type="text"
              className="input"
              placeholder="Search name, admission #, guardian..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>
          <select className="select" value={classFilter} onChange={(e) => setClassFilter(e.target.value)}>
            <option value="">All Classes</option>
            {classes.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </select>
        </div>

        {canEdit && (
          <button type="button" className="btn btn-primary" onClick={openCreate}>
            <Plus size={16} /> Enroll Student
          </button>
        )}
      </div>

      <div className="card" style={{ padding: 0 }}>
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>Admission #</th>
                <th>Student Name</th>
                <th>Class</th>
                <th>Roll</th>
                <th>Guardian</th>
                <th>Status</th>
                <th style={{ textAlign: 'right' }}>Actions</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr>
                  <td colSpan={7} style={{ textAlign: 'center', padding: 28, color: 'var(--text-muted)' }}>
                    Loading students...
                  </td>
                </tr>
              ) : students.length === 0 ? (
                <tr>
                  <td colSpan={7} style={{ textAlign: 'center', padding: 28, color: 'var(--text-muted)' }}>
                    No matching students found.
                  </td>
                </tr>
              ) : (
                students.map((st) => (
                  <tr key={st.id}>
                    <td className="mono">{st.admission_no}</td>
                    <td>
                      <div style={{ fontWeight: 600 }}>{st.name}</div>
                      <div style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>{st.email}</div>
                    </td>
                    <td>{st.class_name || 'Unassigned'}</td>
                    <td className="mono">{st.roll_no ?? '—'}</td>
                    <td>
                      <div>{st.guardian_name}</div>
                      <div style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>{st.guardian_phone}</div>
                    </td>
                    <td>
                      <span
                        className={`badge ${
                          st.status === 'active'
                            ? 'badge-success'
                            : st.status === 'graduated'
                            ? 'badge-info'
                            : 'badge-neutral'
                        }`}
                      >
                        {st.status}
                      </span>
                    </td>
                    <td style={{ textAlign: 'right' }}>
                      <button type="button" className="icon-btn" title="View profile" onClick={() => openProfile(st.id)}>
                        <Eye size={16} />
                      </button>
                      {canEdit && (
                        <button type="button" className="icon-btn" title="Edit student" onClick={() => openEdit(st)}>
                          <Pencil size={16} />
                        </button>
                      )}
                      {canDelete && (
                        <button
                          type="button"
                          className="icon-btn"
                          title="Delete student"
                          style={{ color: 'var(--danger)' }}
                          onClick={() => handleDelete(st.id)}
                        >
                          <Trash2 size={16} />
                        </button>
                      )}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {showFormModal && (
        <Modal
          title={editingStudent ? 'Edit Student Record' : 'Enroll New Student'}
          onClose={() => setShowFormModal(false)}
          footer={
            <>
              <button type="button" className="btn btn-secondary" onClick={() => setShowFormModal(false)}>
                Cancel
              </button>
              <button type="submit" form="student-form" className="btn btn-primary" disabled={saving}>
                {saving ? 'Saving...' : 'Save Student'}
              </button>
            </>
          }
        >
          <form id="student-form" onSubmit={handleSave} className="form-grid">
            <div className="form-field">
              <label>Admission Number</label>
              <input
                className="input"
                placeholder="OAK-2026-011"
                value={form.admission_no}
                onChange={(e) => setForm({ ...form, admission_no: e.target.value })}
                required
              />
            </div>
            <div className="form-field">
              <label>Full Name</label>
              <input
                className="input"
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                required
              />
            </div>
            <div className="form-field">
              <label>Email</label>
              <input
                type="email"
                className="input"
                value={form.email}
                onChange={(e) => setForm({ ...form, email: e.target.value })}
                required
              />
            </div>
            <div className="form-field">
              <label>Class</label>
              <select
                className="select"
                value={form.class_id}
                onChange={(e) => setForm({ ...form, class_id: e.target.value })}
              >
                <option value="">Unassigned</option>
                {classGrades.map((grade) => (
                  <optgroup key={grade} label={`Grade ${grade}`}>
                    {classes
                      .filter((classItem) => classItem.grade_level === grade)
                      .sort((a, b) => a.section.localeCompare(b.section))
                      .map((classItem) => (
                        <option key={classItem.id} value={classItem.id}>
                          Section {classItem.section}
                        </option>
                      ))}
                  </optgroup>
                ))}
              </select>
            </div>
            <div className="form-field">
              <label>Roll Number</label>
              <input
                type="number"
                className="input"
                value={form.roll_no}
                onChange={(e) => setForm({ ...form, roll_no: e.target.value })}
              />
            </div>
            <div className="form-field">
              <label>Gender</label>
              <select className="select" value={form.gender} onChange={(e) => setForm({ ...form, gender: e.target.value })}>
                <option value="Female">Female</option>
                <option value="Male">Male</option>
                <option value="Other">Other</option>
              </select>
            </div>
            <div className="form-field">
              <label>Date of Birth</label>
              <input
                type="date"
                className="input"
                value={form.dob}
                onChange={(e) => setForm({ ...form, dob: e.target.value })}
                required
              />
            </div>
            <div className="form-field">
              <label>Status</label>
              <select className="select" value={form.status} onChange={(e) => setForm({ ...form, status: e.target.value })}>
                <option value="active">Active</option>
                <option value="graduated">Graduated</option>
                <option value="inactive">Inactive</option>
              </select>
            </div>
            <div className="form-field">
              <label>Guardian Name</label>
              <input
                className="input"
                value={form.guardian_name}
                onChange={(e) => setForm({ ...form, guardian_name: e.target.value })}
                required
              />
            </div>
            <div className="form-field">
              <label>Guardian Phone</label>
              <input
                className="input"
                value={form.guardian_phone}
                onChange={(e) => setForm({ ...form, guardian_phone: e.target.value })}
                required
              />
            </div>
            <div className="form-field full">
              <label>Home Address</label>
              <input
                className="input"
                value={form.address}
                onChange={(e) => setForm({ ...form, address: e.target.value })}
              />
            </div>
          </form>
        </Modal>
      )}

      {profileData && (
        <Modal
          title={`Student Profile — ${profileData.student.name}`}
          onClose={() => setProfileData(null)}
          footer={
            <button type="button" className="btn btn-primary" onClick={() => setProfileData(null)}>
              Close
            </button>
          }
        >
          <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
            <div className="form-grid" style={{ background: '#f8fafc', padding: 14, borderRadius: 10 }}>
              <div>
                <div className="kpi-label">Admission #</div>
                <div className="mono">{profileData.student.admission_no}</div>
              </div>
              <div>
                <div className="kpi-label">Class</div>
                <div>{profileData.student.class_name || 'Unassigned'}</div>
              </div>
              <div>
                <div className="kpi-label">Guardian</div>
                <div>
                  {profileData.student.guardian_name} ({profileData.student.guardian_phone})
                </div>
              </div>
              <div>
                <div className="kpi-label">Attendance</div>
                <div>
                  {profileData.attendanceSummary.present || 0} Present / {profileData.attendanceSummary.absent || 0} Absent
                </div>
              </div>
            </div>

            <div>
              <h4 style={{ margin: '0 0 8px', fontSize: '0.9rem' }}>Recent Grades</h4>
              {profileData.grades.length === 0 ? (
                <p style={{ color: 'var(--text-muted)', fontSize: '0.84rem' }}>No exam grades recorded.</p>
              ) : (
                <table>
                  <thead>
                    <tr>
                      <th>Exam</th>
                      <th>Subject</th>
                      <th>Score</th>
                      <th>Grade</th>
                    </tr>
                  </thead>
                  <tbody>
                    {profileData.grades.map((g) => (
                      <tr key={g.id}>
                        <td>{g.exam_name}</td>
                        <td>{g.subject_name}</td>
                        <td className="mono">
                          {g.score}/{g.max_score}
                        </td>
                        <td>
                          <span className="badge badge-info">{g.grade_letter}</span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
            </div>
          </div>
        </Modal>
      )}
    </div>
  );
}
