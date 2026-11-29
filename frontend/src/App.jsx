import { useEffect, useState } from 'react';
import { apiRequest, clearStoredAuth, getStoredAuth, setStoredAuth } from './api/client.js';
import { Layout } from './components/Layout.jsx';
import { AcademicsPage } from './pages/AcademicsPage.jsx';
import { AnnouncementsPage } from './pages/AnnouncementsPage.jsx';
import { AttendancePage } from './pages/AttendancePage.jsx';
import { DashboardPage } from './pages/DashboardPage.jsx';
import { FeesPage } from './pages/FeesPage.jsx';
import { GradesPage } from './pages/GradesPage.jsx';
import { LeavesPage } from './pages/LeavesPage.jsx';
import { LoginPage } from './pages/LoginPage.jsx';
import { StudentsPage } from './pages/StudentsPage.jsx';
import { TeachersPage } from './pages/TeachersPage.jsx';

export default function App() {
  const [auth, setAuth] = useState(() => getStoredAuth());
  const [activePage, setActivePage] = useState('dashboard');

  useEffect(() => {
    if (!auth?.token) return;
    apiRequest('/auth/me')
      .then((res) => {
        setAuth((prev) => (prev ? { ...prev, user: res.user } : null));
      })
      .catch(() => {
        clearStoredAuth();
        setAuth(null);
      });
  }, []);

  const handleLoginSuccess = (token, user) => {
    setStoredAuth(token, user);
    setAuth({ token, user });
    setActivePage('dashboard');
  };

  const handleLogout = () => {
    clearStoredAuth();
    setAuth(null);
  };

  if (!auth?.user) {
    return <LoginPage onLoginSuccess={handleLoginSuccess} />;
  }

  const renderPage = () => {
    switch (activePage) {
      case 'dashboard':
        return <DashboardPage user={auth.user} onNavigate={setActivePage} />;
      case 'students':
        return <StudentsPage user={auth.user} />;
      case 'teachers':
        return <TeachersPage user={auth.user} />;
      case 'academics':
        return <AcademicsPage user={auth.user} />;
      case 'attendance':
        return <AttendancePage user={auth.user} />;
      case 'leaves':
        return <LeavesPage user={auth.user} />;
      case 'grades':
        return <GradesPage user={auth.user} />;
      case 'fees':
        return <FeesPage user={auth.user} />;
      case 'announcements':
        return <AnnouncementsPage user={auth.user} />;
      default:
        return <DashboardPage user={auth.user} onNavigate={setActivePage} />;
    }
  };

  return (
    <Layout user={auth.user} activePage={activePage} onNavigate={setActivePage} onLogout={handleLogout}>
      {renderPage()}
    </Layout>
  );
}
