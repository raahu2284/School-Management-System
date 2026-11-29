import { Bell, BookOpen, CalendarCheck, CreditCard, UserCheck, Users } from 'lucide-react';
import { useEffect, useState } from 'react';
import { apiRequest } from '../api/client.js';

function AttendanceBarChart({ data }) {
  if (!data || data.length === 0) {
    return <p style={{ color: 'var(--text-muted)', fontSize: '0.88rem' }}>No attendance data recorded yet.</p>;
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
      <div style={{ display: 'flex', alignItems: 'flex-end', gap: 12, height: 170, paddingTop: 10 }}>
        {data.map((day) => {
          const total = day.total || 1;
          const presentPct = Math.round(((day.present + day.late) / total) * 100);
          const barHeight = Math.max(12, Math.round((presentPct / 100) * 135));
          const label = day.date.slice(5);
          return (
            <div
              key={day.date}
              style={{ flex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 6 }}
              title={`${day.date}: ${day.present} present, ${day.late} late, ${day.absent} absent`}
            >
              <span style={{ fontSize: '0.72rem', fontWeight: 600, color: 'var(--text-secondary)' }}>
                {presentPct}%
              </span>
              <div
                style={{
                  width: '100%',
                  maxWidth: 36,
                  height: barHeight,
                  borderRadius: '6px 6px 2px 2px',
                  background: presentPct >= 85 ? 'var(--accent)' : 'var(--warning)',
                  transition: 'height 0.25s ease',
                }}
              />
              <span className="mono" style={{ fontSize: '0.72rem', color: 'var(--text-muted)' }}>
                {label}
              </span>
            </div>
          );
        })}
      </div>
    </div>
  );
}

export function DashboardPage({ user, onNavigate }) {
  const [data, setData] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    apiRequest('/dashboard')
      .then(setData)
      .catch((err) => setError(err.message));
  }, []);

  if (error) return <div className="toast-banner toast-error">{error}</div>;
  if (!data) return <div className="card">Loading dashboard metrics...</div>;

  const { stats, attendanceTrend, classBreakdown, recentAnnouncements, mySummary } = data;
  const collected = Number(stats.feeStats.total_collected || 0);
  const pending = Number(stats.feeStats.total_pending || 0);

  return (
    <div>
      {mySummary && (
        <div className="card" style={{ marginBottom: 20, borderLeft: '4px solid var(--accent)' }}>
          <div className="card-header" style={{ marginBottom: 10 }}>
            <h3 className="card-title">My Academic Snapshot ({user.name})</h3>
            <button type="button" className="btn btn-primary btn-sm" onClick={() => onNavigate('leaves')}>
              Request Leave
            </button>
          </div>
          <div className="toolbar-group" style={{ gap: 28 }}>
            <div>
              <div className="kpi-label">Attendance Rate</div>
              <div style={{ fontSize: '1.25rem', fontWeight: 700 }}>{mySummary.attendancePct}%</div>
            </div>
            <div>
              <div className="kpi-label">Average Exam Score</div>
              <div style={{ fontSize: '1.25rem', fontWeight: 700 }}>
                {mySummary.averageScore !== null ? `${mySummary.averageScore}%` : 'N/A'}
              </div>
            </div>
            <div>
              <div className="kpi-label">Fee Balance Due</div>
              <div style={{ fontSize: '1.25rem', fontWeight: 700 }}>${mySummary.pendingFees.toLocaleString()}</div>
            </div>
          </div>
        </div>
      )}

      <div className="kpi-grid">
        <div className="card kpi-card">
          <div>
            <div className="kpi-label">Active Students</div>
            <div className="kpi-value">{stats.totalStudents}</div>
            <div className="kpi-sub">Across {stats.totalClasses} active classes</div>
          </div>
          <div className="kpi-icon" style={{ background: '#eff6ff', color: '#2563eb' }}>
            <Users size={20} />
          </div>
        </div>

        <div className="card kpi-card">
          <div>
            <div className="kpi-label">Faculty & Teachers</div>
            <div className="kpi-value">{stats.totalTeachers}</div>
            <div className="kpi-sub">Full-time teaching staff</div>
          </div>
          <div className="kpi-icon" style={{ background: '#f0fdf4', color: '#16a34a' }}>
            <UserCheck size={20} />
          </div>
        </div>

        <div className="card kpi-card">
          <div>
            <div className="kpi-label">Today&apos;s Attendance</div>
            <div className="kpi-value">{stats.attendanceRate}%</div>
            <div className="kpi-sub">Present &amp; late combined</div>
          </div>
          <div className="kpi-icon" style={{ background: '#fef3c7', color: '#d97706' }}>
            <CalendarCheck size={20} />
          </div>
        </div>

        <div className="card kpi-card">
          <div>
            <div className="kpi-label">Fees Collected</div>
            <div className="kpi-value">${collected.toLocaleString()}</div>
            <div className="kpi-sub">${pending.toLocaleString()} pending</div>
          </div>
          <div className="kpi-icon" style={{ background: '#f5f3ff', color: '#7c3aed' }}>
            <CreditCard size={20} />
          </div>
        </div>
      </div>

      <div className="two-col">
        <div className="card">
          <div className="card-header">
            <h3 className="card-title">7-Day Attendance Trend</h3>
            {user.role !== 'student' && (
              <button type="button" className="btn btn-secondary btn-sm" onClick={() => onNavigate('attendance')}>
                Mark Attendance
              </button>
            )}
          </div>
          <AttendanceBarChart data={attendanceTrend} />
        </div>

        <div className="card">
          <div className="card-header">
            <h3 className="card-title">Class Enrollment</h3>
            <button type="button" className="btn btn-secondary btn-sm" onClick={() => onNavigate('academics')}>
              View Classes
            </button>
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
            {classBreakdown.map((cls) => {
              const pct = Math.min(100, Math.round((cls.student_count / (cls.capacity || 35)) * 100));
              return (
                <div key={cls.id}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.84rem', marginBottom: 5 }}>
                    <span style={{ fontWeight: 600 }}>
                      {cls.name}{' '}
                      <span style={{ fontWeight: 400, color: 'var(--text-muted)' }}>({cls.room})</span>
                    </span>
                    <span className="mono" style={{ color: 'var(--text-secondary)' }}>
                      {cls.student_count}/{cls.capacity}
                    </span>
                  </div>
                  <div style={{ height: 7, background: '#e2e8f0', borderRadius: 999, overflow: 'hidden' }}>
                    <div style={{ width: `${pct}%`, height: '100%', background: 'var(--accent)' }} />
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      <div className="card">
        <div className="card-header">
          <h3 className="card-title" style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <Bell size={17} /> Recent School Notices
          </h3>
          <button type="button" className="btn btn-secondary btn-sm" onClick={() => onNavigate('announcements')}>
            All Notices
          </button>
        </div>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))', gap: 14 }}>
          {recentAnnouncements.map((item) => (
            <div
              key={item.id}
              style={{ padding: 14, border: '1px solid var(--border)', borderRadius: 10, background: '#f8fafc' }}
            >
              <div style={{ display: 'flex', justifyContent: 'space-between', gap: 8, marginBottom: 6 }}>
                <span style={{ fontWeight: 600, fontSize: '0.9rem' }}>{item.title}</span>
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
              </div>
              <p style={{ margin: '0 0 8px', fontSize: '0.83rem', color: 'var(--text-secondary)', lineHeight: 1.45 }}>
                {item.content}
              </p>
              <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>
                By {item.author_name} • Audience: {item.audience}
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
