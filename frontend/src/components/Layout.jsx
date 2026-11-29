import {
  Award,
  Bell,
  BookOpen,
  CalendarCheck,
  CreditCard,
  FileText,
  GraduationCap,
  LayoutDashboard,
  LogOut,
  Menu,
  Users,
  UserCheck,
} from 'lucide-react';
import { useState } from 'react';

const NAV_ITEMS = [
  { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard, roles: ['admin', 'teacher', 'student'] },
  { id: 'students', label: 'Students', icon: Users, roles: ['admin', 'teacher', 'student'] },
  { id: 'teachers', label: 'Teachers & Staff', icon: UserCheck, roles: ['admin', 'teacher', 'student'] },
  { id: 'academics', label: 'Classes & Timetable', icon: BookOpen, roles: ['admin', 'teacher', 'student'] },
  { id: 'attendance', label: 'Attendance', icon: CalendarCheck, roles: ['admin', 'teacher'] },
  { id: 'leaves', label: 'Leave Requests', icon: FileText, roles: ['admin', 'teacher', 'student'] },
  { id: 'grades', label: 'Exams & Grades', icon: Award, roles: ['admin', 'teacher', 'student'] },
  { id: 'fees', label: 'Fee Management', icon: CreditCard, roles: ['admin', 'student'] },
  { id: 'announcements', label: 'Notice Board', icon: Bell, roles: ['admin', 'teacher', 'student'] },
];

export function Layout({ user, activePage, onNavigate, onLogout, children }) {
  const [sidebarOpen, setSidebarOpen] = useState(false);

  const visibleItems = NAV_ITEMS.filter((item) => item.roles.includes(user.role));
  const currentNav = visibleItems.find((item) => item.id === activePage) || visibleItems[0];

  const handleSelect = (id) => {
    onNavigate(id);
    setSidebarOpen(false);
  };

  return (
    <div className="app-shell">
      <aside className={`sidebar ${sidebarOpen ? 'open' : ''}`}>
        <div className="sidebar-brand">
          <div className="brand-icon">
            <GraduationCap size={20} />
          </div>
          <div>
            <div className="brand-title">GGSESTC</div>
            <div className="brand-sub">School Management</div>
          </div>
        </div>

        <nav className="sidebar-nav">
          {visibleItems.map((item) => {
            const Icon = item.icon;
            return (
              <button
                key={item.id}
                type="button"
                className={`nav-item ${activePage === item.id ? 'active' : ''}`}
                onClick={() => handleSelect(item.id)}
              >
                <Icon size={18} />
                <span>{item.label}</span>
              </button>
            );
          })}
        </nav>

        <div className="sidebar-footer">
          <div className="user-chip">
            <div className="avatar-circle">{user.avatar_initials || user.name.slice(0, 2).toUpperCase()}</div>
            <div className="user-meta">
              <div className="user-name">{user.name}</div>
              <div className="user-role">{user.role} Portal</div>
            </div>
          </div>
          <button
            type="button"
            className="icon-btn"
            style={{ color: '#cbd5e1' }}
            onClick={onLogout}
            title="Sign out"
            aria-label="Sign out"
          >
            <LogOut size={18} />
          </button>
        </div>
      </aside>

      <div className="main-area">
        <header className="topbar">
          <div className="topbar-left">
            <button
              type="button"
              className="icon-btn mobile-menu-btn"
              onClick={() => setSidebarOpen((v) => !v)}
              aria-label="Toggle navigation"
            >
              <Menu size={20} />
            </button>
            <h1>{currentNav?.label || 'Dashboard'}</h1>
          </div>
          <div className="toolbar-group">
            <span className="term-pill">Academic Year 2026–2027</span>
          </div>
        </header>

        <main className="page-content">{children}</main>
      </div>
    </div>
  );
}
