import { Pencil, Plus, Search, Trash2 } from 'lucide-react';
import { useEffect, useState } from 'react';
import { apiRequest } from '../api/client.js';
import { Modal } from '../components/Modal.jsx';

const EMPTY_TEACHER = {
  employee_id: '',
  name: '',
  email: '',
  department: 'Mathematics',
  qualification: '',
  phone: '',
  joining_date: new Date().toISOString().slice(0, 10),
  status: 'active',
};

export function TeachersPage({ user }) {
  const [teachers, setTeachers] = useState([]);
  const [search, setSearch] = useState('');
  const [department, setDepartment] = useState('');
  const [error, setError] = useState('');
  const [showModal, setShowModal] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState(EMPTY_TEACHER);

  const isAdmin = user.role === 'admin';

  const loadTeachers = async () => {
    try {
      const params = new URLSearchParams();
      if (search) params.set('search', search);
      if (department) params.set('department', department);
      const res = await apiRequest(`/teachers?${params.toString()}`);
      setTeachers(res.teachers);
      setError('');
    } catch (err) {
      setError(err.message);
    }
  };

  useEffect(() => {
    loadTeachers();
  }, [search, department]);

  const openCreate = () => {
    setEditing(null);
    setForm(EMPTY_TEACHER);
    setShowModal(true);
  };

  const openEdit = (t) => {
    setEditing(t);
    setForm({
      employee_id: t.employee_id,
      name: t.name,
      email: t.email,
      department: t.department,
      qualification: t.qualification,
      phone: t.phone,
      joining_date: t.joining_date,
      status: t.status,
    });
    setShowModal(true);
  };

  const handleSave = async (e) => {
    e.preventDefault();
    try {
      if (editing) {
        await apiRequest(`/teachers/${editing.id}`, { method: 'PUT', body: JSON.stringify(form) });
      } else {
        await apiRequest('/teachers', { method: 'POST', body: JSON.stringify(form) });
      }
      setShowModal(false);
      await loadTeachers();
    } catch (err) {
      setError(err.message);
    }
  };

  const handleDelete = async (id) => {
    if (!confirm('Remove this teacher record?')) return;
    try {
      await apiRequest(`/teachers/${id}`, { method: 'DELETE' });
      await loadTeachers();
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
              className="input"
              placeholder="Search name, ID, email..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>
          <select className="select" value={department} onChange={(e) => setDepartment(e.target.value)}>
            <option value="">All Departments</option>
            <option value="Mathematics">Mathematics</option>
            <option value="Science">Science</option>
            <option value="Humanities">Humanities</option>
            <option value="Computer Science">Computer Science</option>
            <option value="Chemistry">Chemistry</option>
          </select>
        </div>

        {isAdmin && (
          <button type="button" className="btn btn-primary" onClick={openCreate}>
            <Plus size={16} /> Add Teacher
          </button>
        )}
      </div>

      <div className="card" style={{ padding: 0 }}>
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>Employee ID</th>
                <th>Name &amp; Email</th>
                <th>Department</th>
                <th>Qualification</th>
                <th>Workload</th>
                <th>Status</th>
                {isAdmin && <th style={{ textAlign: 'right' }}>Actions</th>}
              </tr>
            </thead>
            <tbody>
              {teachers.map((t) => (
                <tr key={t.id}>
                  <td className="mono">{t.employee_id}</td>
                  <td>
                    <div style={{ fontWeight: 600 }}>{t.name}</div>
                    <div style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>{t.email}</div>
                  </td>
                  <td>{t.department}</td>
                  <td>{t.qualification}</td>
                  <td>
                    {t.class_count} classes • {t.subject_count} subjects
                  </td>
                  <td>
                    <span className={`badge ${t.status === 'active' ? 'badge-success' : 'badge-warning'}`}>
                      {t.status.replace('_', ' ')}
                    </span>
                  </td>
                  {isAdmin && (
                    <td style={{ textAlign: 'right' }}>
                      <button type="button" className="icon-btn" onClick={() => openEdit(t)}>
                        <Pencil size={16} />
                      </button>
                      <button
                        type="button"
                        className="icon-btn"
                        style={{ color: 'var(--danger)' }}
                        onClick={() => handleDelete(t.id)}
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
          title={editing ? 'Edit Teacher' : 'Add New Teacher'}
          onClose={() => setShowModal(false)}
          footer={
            <>
              <button type="button" className="btn btn-secondary" onClick={() => setShowModal(false)}>
                Cancel
              </button>
              <button type="submit" form="teacher-form" className="btn btn-primary">
                Save Teacher
              </button>
            </>
          }
        >
          <form id="teacher-form" onSubmit={handleSave} className="form-grid">
            <div className="form-field">
              <label>Employee ID</label>
              <input
                className="input"
                placeholder="EMP-106"
                value={form.employee_id}
                onChange={(e) => setForm({ ...form, employee_id: e.target.value })}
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
              <label>Department</label>
              <input
                className="input"
                value={form.department}
                onChange={(e) => setForm({ ...form, department: e.target.value })}
                required
              />
            </div>
            <div className="form-field">
              <label>Qualification</label>
              <input
                className="input"
                value={form.qualification}
                onChange={(e) => setForm({ ...form, qualification: e.target.value })}
                required
              />
            </div>
            <div className="form-field">
              <label>Phone</label>
              <input
                className="input"
                value={form.phone}
                onChange={(e) => setForm({ ...form, phone: e.target.value })}
                required
              />
            </div>
            <div className="form-field">
              <label>Joining Date</label>
              <input
                type="date"
                className="input"
                value={form.joining_date}
                onChange={(e) => setForm({ ...form, joining_date: e.target.value })}
                required
              />
            </div>
            <div className="form-field">
              <label>Status</label>
              <select className="select" value={form.status} onChange={(e) => setForm({ ...form, status: e.target.value })}>
                <option value="active">Active</option>
                <option value="on_leave">On Leave</option>
                <option value="inactive">Inactive</option>
              </select>
            </div>
          </form>
        </Modal>
      )}
    </div>
  );
}
