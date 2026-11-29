import { CheckCircle2, Save } from 'lucide-react';
import { useEffect, useState } from 'react';
import { apiRequest } from '../api/client.js';

const STATUS_OPTIONS = ['present', 'absent', 'late', 'excused'];

export function AttendancePage() {
  const [classes, setClasses] = useState([]);
  const [classId, setClassId] = useState('');
  const [date, setDate] = useState(new Date().toISOString().slice(0, 10));
  const [records, setRecords] = useState([]);
  const [saving, setSaving] = useState(false);
  const [toast, setToast] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    apiRequest('/academics/classes')
      .then((res) => {
        setClasses(res.classes);
        if (res.classes[0]) setClassId(String(res.classes[0].id));
      })
      .catch((err) => setError(err.message));
  }, []);

  useEffect(() => {
    if (!classId || !date) return;
    setToast('');
    apiRequest(`/attendance?classId=${classId}&date=${date}`)
      .then((res) => {
        setRecords(
          res.records.map((r) => ({
            ...r,
            status: r.status === 'unmarked' ? 'present' : r.status,
          }))
        );
        setError('');
      })
      .catch((err) => setError(err.message));
  }, [classId, date]);

  const updateRecord = (studentId, patch) => {
    setRecords((prev) =>
      prev.map((r) => (r.student_id === studentId ? { ...r, ...patch } : r))
    );
  };

  const markAllPresent = () => {
    setRecords((prev) => prev.map((r) => ({ ...r, status: 'present' })));
  };

  const handleSave = async () => {
    setSaving(true);
    setToast('');
    setError('');
    try {
      await apiRequest('/attendance/bulk', {
        method: 'POST',
        body: JSON.stringify({
          classId: Number(classId),
          date,
          records: records.map((r) => ({
            student_id: r.student_id,
            status: r.status,
            remarks: r.remarks,
          })),
        }),
      });
      setToast(`Attendance saved for ${records.length} students on ${date}.`);
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  };

  const summary = records.reduce(
    (acc, r) => {
      acc[r.status] = (acc[r.status] || 0) + 1;
      return acc;
    },
    { present: 0, absent: 0, late: 0, excused: 0 }
  );

  return (
    <div>
      {error && <div className="toast-banner toast-error">{error}</div>}
      {toast && <div className="toast-banner toast-success">{toast}</div>}

      <div className="toolbar">
        <div className="toolbar-group">
          <select className="select" value={classId} onChange={(e) => setClassId(e.target.value)}>
            {classes.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </select>
          <input type="date" className="input" value={date} onChange={(e) => setDate(e.target.value)} />
        </div>

        <div className="toolbar-group">
          <button type="button" className="btn btn-secondary" onClick={markAllPresent} disabled={records.length === 0}>
            <CheckCircle2 size={16} /> Mark All Present
          </button>
          <button type="button" className="btn btn-primary" onClick={handleSave} disabled={saving || records.length === 0}>
            <Save size={16} /> {saving ? 'Saving...' : 'Save Attendance'}
          </button>
        </div>
      </div>

      <div className="kpi-grid" style={{ marginBottom: 16 }}>
        <div className="card" style={{ padding: '14px 18px' }}>
          <div className="kpi-label">Present</div>
          <div style={{ fontSize: '1.35rem', fontWeight: 700, color: 'var(--success)' }}>{summary.present}</div>
        </div>
        <div className="card" style={{ padding: '14px 18px' }}>
          <div className="kpi-label">Absent</div>
          <div style={{ fontSize: '1.35rem', fontWeight: 700, color: 'var(--danger)' }}>{summary.absent}</div>
        </div>
        <div className="card" style={{ padding: '14px 18px' }}>
          <div className="kpi-label">Late</div>
          <div style={{ fontSize: '1.35rem', fontWeight: 700, color: 'var(--warning)' }}>{summary.late}</div>
        </div>
        <div className="card" style={{ padding: '14px 18px' }}>
          <div className="kpi-label">Excused</div>
          <div style={{ fontSize: '1.35rem', fontWeight: 700, color: 'var(--accent)' }}>{summary.excused}</div>
        </div>
      </div>

      <div className="card" style={{ padding: 0 }}>
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>Roll</th>
                <th>Admission #</th>
                <th>Student Name</th>
                <th>Status</th>
                <th>Remarks</th>
              </tr>
            </thead>
            <tbody>
              {records.length === 0 ? (
                <tr>
                  <td colSpan={5} style={{ textAlign: 'center', padding: 28, color: 'var(--text-muted)' }}>
                    No active students enrolled in this class.
                  </td>
                </tr>
              ) : (
                records.map((r) => (
                  <tr key={r.student_id}>
                    <td className="mono">{r.roll_no ?? '—'}</td>
                    <td className="mono">{r.admission_no}</td>
                    <td style={{ fontWeight: 600 }}>{r.name}</td>
                    <td>
                      <div className="att-group">
                        {STATUS_OPTIONS.map((opt) => (
                          <button
                            key={opt}
                            type="button"
                            className={`att-pill ${r.status === opt ? `active-${opt}` : ''}`}
                            onClick={() => updateRecord(r.student_id, { status: opt })}
                          >
                            {opt.charAt(0).toUpperCase() + opt.slice(1)}
                          </button>
                        ))}
                      </div>
                    </td>
                    <td>
                      <input
                        className="input"
                        style={{ height: 32, width: '100%', minWidth: 160 }}
                        placeholder="Optional note..."
                        value={r.remarks}
                        onChange={(e) => updateRecord(r.student_id, { remarks: e.target.value })}
                      />
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
