import { Plus, Trash2 } from 'lucide-react';
import { useEffect, useState } from 'react';
import { apiRequest } from '../api/client.js';
import { Modal } from '../components/Modal.jsx';

export function AnnouncementsPage({ user }) {
  const [announcements, setAnnouncements] = useState([]);
  const [error, setError] = useState('');
  const [showModal, setShowModal] = useState(false);
  const [form, setForm] = useState({ title: '', content: '', audience: 'all', priority: 'normal' });

  const canPost = user.role === 'admin' || user.role === 'teacher';
  const isAdmin = user.role === 'admin';

  const loadNotices = async () => {
    try {
      const res = await apiRequest('/announcements');
      setAnnouncements(res.announcements);
      setError('');
    } catch (err) {
      setError(err.message);
    }
  };

  useEffect(() => {
    loadNotices();
  }, []);

  const handleCreate = async (e) => {
    e.preventDefault();
    try {
      await apiRequest('/announcements', { method: 'POST', body: JSON.stringify(form) });
      setShowModal(false);
      setForm({ title: '', content: '', audience: 'all', priority: 'normal' });
      await loadNotices();
    } catch (err) {
      setError(err.message);
    }
  };

  const handleDelete = async (id) => {
    try {
      await apiRequest(`/announcements/${id}`, { method: 'DELETE' });
      await loadNotices();
    } catch (err) {
      setError(err.message);
    }
  };

  return (
    <div>
      {error && <div className="toast-banner toast-error">{error}</div>}

      {canPost && (
        <div className="toolbar" style={{ justifyContent: 'flex-end' }}>
          <button type="button" className="btn btn-primary" onClick={() => setShowModal(true)}>
            <Plus size={16} /> Post Announcement
          </button>
        </div>
      )}

      <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
        {announcements.map((item) => (
          <div key={item.id} className="card">
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 12 }}>
              <div>
                <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 6 }}>
                  <h3 style={{ margin: 0, fontSize: '1.02rem' }}>{item.title}</h3>
                  <span
                    className={`badge ${
                      item.priority === 'urgent'
                        ? 'badge-danger'
                        : item.priority === 'important'
                        ? 'badge-warning'
                        : 'badge-info'
                    }`}
                  >
                    {item.priority}
                  </span>
                  <span className="badge badge-neutral">Audience: {item.audience}</span>
                </div>
                <p style={{ margin: '0 0 10px', color: 'var(--text-secondary)', lineHeight: 1.55 }}>{item.content}</p>
                <div style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>
                  Posted by {item.author_name} • {item.created_at}
                </div>
              </div>
              {isAdmin && (
                <button
                  type="button"
                  className="icon-btn"
                  style={{ color: 'var(--danger)' }}
                  onClick={() => handleDelete(item.id)}
                  title="Delete notice"
                >
                  <Trash2 size={16} />
                </button>
              )}
            </div>
          </div>
        ))}
      </div>

      {showModal && (
        <Modal
          title="Post New Announcement"
          onClose={() => setShowModal(false)}
          footer={
            <>
              <button type="button" className="btn btn-secondary" onClick={() => setShowModal(false)}>Cancel</button>
              <button type="submit" form="notice-form" className="btn btn-primary">Publish Notice</button>
            </>
          }
        >
          <form id="notice-form" onSubmit={handleCreate} className="form-grid">
            <div className="form-field full">
              <label>Title</label>
              <input className="input" value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} required />
            </div>
            <div className="form-field">
              <label>Audience</label>
              <select className="select" value={form.audience} onChange={(e) => setForm({ ...form, audience: e.target.value })}>
                <option value="all">Everyone</option>
                <option value="students">Students Only</option>
                <option value="teachers">Teachers Only</option>
              </select>
            </div>
            <div className="form-field">
              <label>Priority</label>
              <select className="select" value={form.priority} onChange={(e) => setForm({ ...form, priority: e.target.value })}>
                <option value="normal">Normal</option>
                <option value="important">Important</option>
                <option value="urgent">Urgent</option>
              </select>
            </div>
            <div className="form-field full">
              <label>Message</label>
              <textarea className="textarea" value={form.content} onChange={(e) => setForm({ ...form, content: e.target.value })} required />
            </div>
          </form>
        </Modal>
      )}
    </div>
  );
}
