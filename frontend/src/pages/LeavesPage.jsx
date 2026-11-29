import { Check, FileText, Plus, Trash2, X } from 'lucide-react';
import { useEffect, useState } from 'react';
import { apiRequest } from '../api/client.js';
import { Modal } from '../components/Modal.jsx';

function dayCount(start, end) {
  const s = new Date(start);
  const e = new Date(end);
  const diff = Math.round((e - s) / (1000 * 60 * 60 * 24)) + 1;
  return Number.isFinite(diff) && diff > 0 ? diff : 1;
}

export function LeavesPage({ user }) {
  const [leaves, setLeaves] = useState([]);
  const [classTeacherInfo, setClassTeacherInfo] = useState(null);
  const [statusFilter, setStatusFilter] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [toast, setToast] = useState('');

  const [showRequestModal, setShowRequestModal] = useState(false);
  const [form, setForm] = useState({
    leave_type: 'medical',
    start_date: new Date().toISOString().slice(0, 10),
    end_date: new Date().toISOString().slice(0, 10),
    reason: '',
  });
  const [submitting, setSubmitting] = useState(false);

  const [reviewTarget, setReviewTarget] = useState(null);
  const [reviewDecision, setReviewDecision] = useState('approved');
  const [reviewRemarks, setReviewRemarks] = useState('');

  const isStudent = user.role === 'student';
  const canReview = user.role === 'teacher' || user.role === 'admin';

  const loadLeaves = async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      if (statusFilter) params.set('status', statusFilter);
      const res = await apiRequest(`/leaves?${params.toString()}`);
      setLeaves(res.leaves || []);
      if (res.studentClassTeacher !== undefined) {
        setClassTeacherInfo(res.studentClassTeacher);
      }
      setError('');
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadLeaves();
  }, [statusFilter]);

  const handleSubmitRequest = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    setError('');
    setToast('');
    try {
      await apiRequest('/leaves', {
        method: 'POST',
        body: JSON.stringify(form),
      });
      setShowRequestModal(false);
      setForm({
        leave_type: 'medical',
        start_date: new Date().toISOString().slice(0, 10),
        end_date: new Date().toISOString().slice(0, 10),
        reason: '',
      });
      setToast('Leave request submitted to your class teacher.');
      await loadLeaves();
    } catch (err) {
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  const openReviewModal = (leave, decision) => {
    setReviewTarget(leave);
    setReviewDecision(decision);
    setReviewRemarks('');
  };

  const handleReviewSubmit = async (e) => {
    e.preventDefault();
    if (!reviewTarget) return;
    setSubmitting(true);
    setError('');
    setToast('');
    try {
      await apiRequest(`/leaves/${reviewTarget.id}/review`, {
        method: 'PATCH',
        body: JSON.stringify({
          decision: reviewDecision,
          teacher_remarks: reviewRemarks,
        }),
      });
      setToast(
        `Leave request for ${reviewTarget.student_name} has been ${reviewDecision}.`
      );
      setReviewTarget(null);
      await loadLeaves();
    } catch (err) {
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  const handleCancel = async (id) => {
    if (!confirm('Cancel this pending leave request?')) return;
    try {
      await apiRequest(`/leaves/${id}`, { method: 'DELETE' });
      setToast('Leave request cancelled.');
      await loadLeaves();
    } catch (err) {
      setError(err.message);
    }
  };

  const counts = leaves.reduce(
    (acc, item) => {
      acc[item.status] = (acc[item.status] || 0) + 1;
      return acc;
    },
    { pending: 0, approved: 0, rejected: 0 }
  );

  return (
    <div>
      {error && <div className="toast-banner toast-error">{error}</div>}
      {toast && <div className="toast-banner toast-success">{toast}</div>}

      {isStudent && (
        <div
          className="card"
          style={{
            marginBottom: 16,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            flexWrap: 'wrap',
            gap: 12,
            borderLeft: '4px solid var(--accent)',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
            <div className="kpi-icon" style={{ background: 'var(--accent-soft)', color: 'var(--accent)' }}>
              <FileText size={20} />
            </div>
            <div>
              {classTeacherInfo ? (
                <>
                  <div style={{ fontWeight: 600, fontSize: '0.95rem' }}>
                    Class: {classTeacherInfo.class_name || 'Unassigned'}
                  </div>
                  <div style={{ fontSize: '0.84rem', color: 'var(--text-secondary)' }}>
                    Approving Class Teacher:{' '}
                    <strong>{classTeacherInfo.teacher_name || 'Not assigned yet'}</strong>
                    {classTeacherInfo.teacher_email ? ` (${classTeacherInfo.teacher_email})` : ''}
                  </div>
                </>
              ) : (
                <div style={{ fontSize: '0.84rem', color: 'var(--text-secondary)' }}>
                  No class is assigned yet. You can still submit a leave request for an administrator to review.
                </div>
              )}
            </div>
          </div>
          <button
            type="button"
            className="btn btn-primary"
            onClick={() => setShowRequestModal(true)}
          >
            <Plus size={16} /> Request Leave
          </button>
        </div>
      )}

      <div className="kpi-grid" style={{ marginBottom: 16 }}>
        <div className="card" style={{ padding: '14px 18px' }}>
          <div className="kpi-label">Total Requests</div>
          <div style={{ fontSize: '1.35rem', fontWeight: 700 }}>{leaves.length}</div>
        </div>
        <div className="card" style={{ padding: '14px 18px' }}>
          <div className="kpi-label">Pending Approval</div>
          <div style={{ fontSize: '1.35rem', fontWeight: 700, color: 'var(--warning)' }}>{counts.pending}</div>
        </div>
        <div className="card" style={{ padding: '14px 18px' }}>
          <div className="kpi-label">Approved</div>
          <div style={{ fontSize: '1.35rem', fontWeight: 700, color: 'var(--success)' }}>{counts.approved}</div>
        </div>
        <div className="card" style={{ padding: '14px 18px' }}>
          <div className="kpi-label">Rejected</div>
          <div style={{ fontSize: '1.35rem', fontWeight: 700, color: 'var(--danger)' }}>{counts.rejected}</div>
        </div>
      </div>

      <div className="toolbar">
        <div className="toolbar-group">
          <select
            className="select"
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
          >
            <option value="">All Statuses</option>
            <option value="pending">Pending</option>
            <option value="approved">Approved</option>
            <option value="rejected">Rejected</option>
          </select>
        </div>
      </div>

      <div className="card" style={{ padding: 0 }}>
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                {!isStudent && <th>Student</th>}
                {!isStudent && <th>Class</th>}
                <th>Leave Type</th>
                <th>Dates</th>
                <th>Reason</th>
                <th>Class Teacher</th>
                <th>Status</th>
                <th>Teacher Remarks</th>
                <th style={{ textAlign: 'right' }}>Actions</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr>
                  <td colSpan={isStudent ? 7 : 9} style={{ textAlign: 'center', padding: 28, color: 'var(--text-muted)' }}>
                    Loading leave requests...
                  </td>
                </tr>
              ) : leaves.length === 0 ? (
                <tr>
                  <td colSpan={isStudent ? 7 : 9} style={{ textAlign: 'center', padding: 28, color: 'var(--text-muted)' }}>
                    {isStudent
                      ? 'You have not submitted any leave requests yet.'
                      : 'No leave requests found for your assigned classes.'}
                  </td>
                </tr>
              ) : (
                leaves.map((lv) => {
                  const days = dayCount(lv.start_date, lv.end_date);
                  return (
                    <tr key={lv.id}>
                      {!isStudent && (
                        <td>
                          <div style={{ fontWeight: 600 }}>{lv.student_name}</div>
                          <div className="mono" style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>
                            {lv.admission_no}
                          </div>
                        </td>
                      )}
                      {!isStudent && <td>{lv.class_name || '—'}</td>}
                      <td style={{ textTransform: 'capitalize', fontWeight: 500 }}>{lv.leave_type}</td>
                      <td>
                        <div className="mono">
                          {lv.start_date} → {lv.end_date}
                        </div>
                        <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>
                          {days} {days === 1 ? 'day' : 'days'}
                        </div>
                      </td>
                      <td style={{ maxWidth: 260 }}>{lv.reason}</td>
                      <td>{lv.class_teacher_name || 'Unassigned'}</td>
                      <td>
                        <span
                          className={`badge ${
                            lv.status === 'approved'
                              ? 'badge-success'
                              : lv.status === 'rejected'
                              ? 'badge-danger'
                              : 'badge-warning'
                          }`}
                        >
                          {lv.status}
                        </span>
                      </td>
                      <td style={{ color: 'var(--text-secondary)', maxWidth: 220 }}>
                        {lv.teacher_remarks || '—'}
                      </td>
                      <td style={{ textAlign: 'right', whiteSpace: 'nowrap' }}>
                        {canReview && lv.status === 'pending' && (
                          <div className="toolbar-group" style={{ justifyContent: 'flex-end', gap: 6 }}>
                            <button
                              type="button"
                              className="btn btn-sm"
                              style={{ background: 'var(--success-soft)', color: '#15803d' }}
                              onClick={() => openReviewModal(lv, 'approved')}
                            >
                              <Check size={14} /> Approve
                            </button>
                            <button
                              type="button"
                              className="btn btn-danger btn-sm"
                              onClick={() => openReviewModal(lv, 'rejected')}
                            >
                              <X size={14} /> Reject
                            </button>
                          </div>
                        )}
                        {isStudent && lv.status === 'pending' && (
                          <button
                            type="button"
                            className="icon-btn"
                            style={{ color: 'var(--danger)' }}
                            title="Cancel request"
                            onClick={() => handleCancel(lv.id)}
                          >
                            <Trash2 size={16} />
                          </button>
                        )}
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {showRequestModal && (
        <Modal
          title="Submit Leave Request"
          onClose={() => setShowRequestModal(false)}
          footer={
            <>
              <button type="button" className="btn btn-secondary" onClick={() => setShowRequestModal(false)}>
                Cancel
              </button>
              <button type="submit" form="leave-request-form" className="btn btn-primary" disabled={submitting}>
                {submitting ? 'Submitting...' : 'Send to Class Teacher'}
              </button>
            </>
          }
        >
          <form id="leave-request-form" onSubmit={handleSubmitRequest} className="form-grid">
            {classTeacherInfo && (
              <div
                className="form-field full"
                style={{
                  background: '#f8fafc',
                  border: '1px solid var(--border)',
                  borderRadius: 8,
                  padding: '10px 12px',
                  fontSize: '0.84rem',
                  color: 'var(--text-secondary)',
                }}
              >
                Recipient: <strong>{classTeacherInfo.teacher_name || 'Class Teacher'}</strong> ({classTeacherInfo.class_name})
              </div>
            )}
            <div className="form-field full">
              <label>Leave Type</label>
              <select
                className="select"
                value={form.leave_type}
                onChange={(e) => setForm({ ...form, leave_type: e.target.value })}
              >
                <option value="medical">Medical Leave</option>
                <option value="family">Family Event / Emergency</option>
                <option value="personal">Personal</option>
                <option value="academic">Academic / Competition</option>
                <option value="other">Other</option>
              </select>
            </div>
            <div className="form-field">
              <label>From Date</label>
              <input
                type="date"
                className="input"
                value={form.start_date}
                onChange={(e) => setForm({ ...form, start_date: e.target.value })}
                required
              />
            </div>
            <div className="form-field">
              <label>To Date</label>
              <input
                type="date"
                className="input"
                min={form.start_date}
                value={form.end_date}
                onChange={(e) => setForm({ ...form, end_date: e.target.value })}
                required
              />
            </div>
            <div className="form-field full">
              <label>Reason for Leave</label>
              <textarea
                className="textarea"
                placeholder="Explain the reason for your absence..."
                value={form.reason}
                onChange={(e) => setForm({ ...form, reason: e.target.value })}
                required
              />
            </div>
          </form>
        </Modal>
      )}

      {reviewTarget && (
        <Modal
          title={`${reviewDecision === 'approved' ? 'Approve' : 'Reject'} Leave Request`}
          onClose={() => setReviewTarget(null)}
          footer={
            <>
              <button type="button" className="btn btn-secondary" onClick={() => setReviewTarget(null)}>
                Cancel
              </button>
              <button
                type="submit"
                form="leave-review-form"
                className={`btn ${reviewDecision === 'approved' ? 'btn-primary' : 'btn-danger'}`}
                disabled={submitting}
              >
                {submitting
                  ? 'Saving...'
                  : reviewDecision === 'approved'
                  ? 'Confirm Approval'
                  : 'Confirm Rejection'}
              </button>
            </>
          }
        >
          <form id="leave-review-form" onSubmit={handleReviewSubmit} style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
            <div style={{ background: '#f8fafc', padding: 12, borderRadius: 8, fontSize: '0.86rem' }}>
              <div>
                <strong>{reviewTarget.student_name}</strong> ({reviewTarget.class_name})
              </div>
              <div className="mono" style={{ fontSize: '0.78rem', color: 'var(--text-muted)', marginTop: 4 }}>
                {reviewTarget.start_date} → {reviewTarget.end_date} • {reviewTarget.leave_type}
              </div>
              <div style={{ marginTop: 6, color: 'var(--text-secondary)' }}>{reviewTarget.reason}</div>
            </div>
            <div className="form-field">
              <label>Class Teacher Remarks (Optional)</label>
              <textarea
                className="textarea"
                placeholder={
                  reviewDecision === 'approved'
                    ? 'e.g., Approved. Please collect missed assignments.'
                    : 'e.g., Unable to approve during exam week.'
                }
                value={reviewRemarks}
                onChange={(e) => setReviewRemarks(e.target.value)}
              />
            </div>
          </form>
        </Modal>
      )}
    </div>
  );
}
