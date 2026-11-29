import { DollarSign, Plus, Search } from 'lucide-react';
import { useEffect, useState } from 'react';
import { apiRequest } from '../api/client.js';
import { Modal } from '../components/Modal.jsx';

export function FeesPage({ user }) {
  const [fees, setFees] = useState([]);
  const [summary, setSummary] = useState({ total_billed: 0, total_collected: 0, total_outstanding: 0 });
  const [students, setStudents] = useState([]);
  const [statusFilter, setStatusFilter] = useState('');
  const [search, setSearch] = useState('');
  const [error, setError] = useState('');

  const [showCreate, setShowCreate] = useState(false);
  const [payingFee, setPayingFee] = useState(null);
  const [paymentAmount, setPaymentAmount] = useState('');

  const [form, setForm] = useState({
    invoice_no: '',
    student_id: '',
    title: 'Term 2 Tuition Fee',
    amount: 1850,
    due_date: new Date().toISOString().slice(0, 10),
  });

  const isAdmin = user.role === 'admin';

  const loadData = async () => {
    try {
      const params = new URLSearchParams();
      if (statusFilter) params.set('status', statusFilter);
      if (search) params.set('search', search);
      const [feeRes, stRes] = await Promise.all([
        apiRequest(`/fees?${params.toString()}`),
        isAdmin ? apiRequest('/students') : Promise.resolve({ students: [] }),
      ]);
      setFees(feeRes.fees);
      setSummary(feeRes.summary);
      setStudents(stRes.students);
      setError('');
    } catch (err) {
      setError(err.message);
    }
  };

  useEffect(() => {
    loadData();
  }, [statusFilter, search]);

  const handleCreate = async (e) => {
    e.preventDefault();
    try {
      await apiRequest('/fees', { method: 'POST', body: JSON.stringify(form) });
      setShowCreate(false);
      await loadData();
    } catch (err) {
      setError(err.message);
    }
  };

  const handlePay = async (e) => {
    e.preventDefault();
    try {
      await apiRequest(`/fees/${payingFee.id}/pay`, {
        method: 'PATCH',
        body: JSON.stringify({ paymentAmount: Number(paymentAmount) }),
      });
      setPayingFee(null);
      await loadData();
    } catch (err) {
      setError(err.message);
    }
  };

  return (
    <div>
      {error && <div className="toast-banner toast-error">{error}</div>}

      <div className="kpi-grid">
        <div className="card">
          <div className="kpi-label">Total Billed</div>
          <div className="kpi-value">${Number(summary.total_billed).toLocaleString()}</div>
        </div>
        <div className="card">
          <div className="kpi-label">Collected</div>
          <div className="kpi-value" style={{ color: 'var(--success)' }}>
            ${Number(summary.total_collected).toLocaleString()}
          </div>
        </div>
        <div className="card">
          <div className="kpi-label">Outstanding Balance</div>
          <div className="kpi-value" style={{ color: 'var(--warning)' }}>
            ${Number(summary.total_outstanding).toLocaleString()}
          </div>
        </div>
      </div>

      <div className="toolbar">
        <div className="toolbar-group">
          <div className="search-box">
            <Search size={16} />
            <input
              className="input"
              placeholder="Search invoice, student..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>
          <select className="select" value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)}>
            <option value="">All Statuses</option>
            <option value="paid">Paid</option>
            <option value="partial">Partial</option>
            <option value="pending">Pending</option>
            <option value="overdue">Overdue</option>
          </select>
        </div>

        {isAdmin && (
          <button
            type="button"
            className="btn btn-primary"
            onClick={() => {
              setForm({
                invoice_no: `INV-2026-${Math.floor(100 + Math.random() * 900)}`,
                student_id: students[0]?.id || '',
                title: 'Term 2 Tuition Fee',
                amount: 1850,
                due_date: new Date().toISOString().slice(0, 10),
              });
              setShowCreate(true);
            }}
          >
            <Plus size={16} /> Create Invoice
          </button>
        )}
      </div>

      <div className="card" style={{ padding: 0 }}>
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>Invoice #</th>
                <th>Student</th>
                <th>Description</th>
                <th>Amount</th>
                <th>Paid</th>
                <th>Due Date</th>
                <th>Status</th>
                {isAdmin && <th style={{ textAlign: 'right' }}>Action</th>}
              </tr>
            </thead>
            <tbody>
              {fees.map((f) => (
                <tr key={f.id}>
                  <td className="mono">{f.invoice_no}</td>
                  <td>
                    <div style={{ fontWeight: 600 }}>{f.student_name}</div>
                    <div style={{ fontSize: '0.76rem', color: 'var(--text-muted)' }}>{f.class_name}</div>
                  </td>
                  <td>{f.title}</td>
                  <td className="mono">${Number(f.amount).toLocaleString()}</td>
                  <td className="mono">${Number(f.paid_amount).toLocaleString()}</td>
                  <td className="mono">{f.due_date}</td>
                  <td>
                    <span
                      className={`badge ${
                        f.status === 'paid'
                          ? 'badge-success'
                          : f.status === 'partial'
                          ? 'badge-info'
                          : f.status === 'overdue'
                          ? 'badge-danger'
                          : 'badge-warning'
                      }`}
                    >
                      {f.status}
                    </span>
                  </td>
                  {isAdmin && (
                    <td style={{ textAlign: 'right' }}>
                      {f.status !== 'paid' && (
                        <button
                          type="button"
                          className="btn btn-secondary btn-sm"
                          onClick={() => {
                            setPayingFee(f);
                            setPaymentAmount(String(f.amount - f.paid_amount));
                          }}
                        >
                          <DollarSign size={14} /> Record Payment
                        </button>
                      )}
                    </td>
                  )}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {showCreate && (
        <Modal
          title="Create Fee Invoice"
          onClose={() => setShowCreate(false)}
          footer={
            <>
              <button type="button" className="btn btn-secondary" onClick={() => setShowCreate(false)}>Cancel</button>
              <button type="submit" form="fee-form" className="btn btn-primary">Create Invoice</button>
            </>
          }
        >
          <form id="fee-form" onSubmit={handleCreate} className="form-grid">
            <div className="form-field">
              <label>Invoice Number</label>
              <input className="input" value={form.invoice_no} onChange={(e) => setForm({ ...form, invoice_no: e.target.value })} required />
            </div>
            <div className="form-field">
              <label>Student</label>
              <select className="select" value={form.student_id} onChange={(e) => setForm({ ...form, student_id: e.target.value })} required>
                {students.map((st) => <option key={st.id} value={st.id}>{st.name} ({st.admission_no})</option>)}
              </select>
            </div>
            <div className="form-field full">
              <label>Fee Title</label>
              <input className="input" value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} required />
            </div>
            <div className="form-field">
              <label>Amount ($)</label>
              <input type="number" min="1" className="input" value={form.amount} onChange={(e) => setForm({ ...form, amount: e.target.value })} required />
            </div>
            <div className="form-field">
              <label>Due Date</label>
              <input type="date" className="input" value={form.due_date} onChange={(e) => setForm({ ...form, due_date: e.target.value })} required />
            </div>
          </form>
        </Modal>
      )}

      {payingFee && (
        <Modal
          title={`Record Payment — ${payingFee.invoice_no}`}
          onClose={() => setPayingFee(null)}
          footer={
            <>
              <button type="button" className="btn btn-secondary" onClick={() => setPayingFee(null)}>Cancel</button>
              <button type="submit" form="pay-form" className="btn btn-primary">Confirm Payment</button>
            </>
          }
        >
          <form id="pay-form" onSubmit={handlePay} style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
            <div style={{ fontSize: '0.9rem', color: 'var(--text-secondary)' }}>
              Student: <strong>{payingFee.student_name}</strong> • Remaining Balance:{' '}
              <strong>${(payingFee.amount - payingFee.paid_amount).toLocaleString()}</strong>
            </div>
            <div className="form-field">
              <label>Payment Amount ($)</label>
              <input
                type="number"
                min="1"
                max={payingFee.amount - payingFee.paid_amount}
                className="input"
                value={paymentAmount}
                onChange={(e) => setPaymentAmount(e.target.value)}
                required
              />
            </div>
          </form>
        </Modal>
      )}
    </div>
  );
}
