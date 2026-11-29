import { GraduationCap } from 'lucide-react';
import { useState } from 'react';
import { apiRequest } from '../api/client.js';

const DEMO_ACCOUNTS = [
  { label: 'Admin', email: 'admin@oakridge.edu', password: 'admin123' },
  { label: 'Teacher', email: 'teacher@oakridge.edu', password: 'teacher123' },
  { label: 'Student', email: 'student@oakridge.edu', password: 'student123' },
];

const EMPTY_SIGNUP = {
  name: '',
  email: '',
  password: '',
  confirmPassword: '',
  otp: '',
  gender: 'Male',
  dob: '',
  guardian_name: '',
  guardian_phone: '',
  department: '',
  qualification: '',
  phone: '',
};

export function LoginPage({ onLoginSuccess }) {
  const [mode, setMode] = useState('login');
  const [email, setEmail] = useState('admin@oakridge.edu');
  const [password, setPassword] = useState('admin123');
  const [signup, setSignup] = useState(EMPTY_SIGNUP);
  const [otpSent, setOtpSent] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [loading, setLoading] = useState(false);

  const performLogin = async (loginEmail, loginPassword) => {
    setError('');
    setLoading(true);
    try {
      const data = await apiRequest('/auth/login', {
        method: 'POST',
        body: JSON.stringify({ email: loginEmail, password: loginPassword }),
      });
      onLoginSuccess(data.token, data.user);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const handleLogin = (event) => {
    event.preventDefault();
    performLogin(email, password);
  };

  const handleSignup = async (event) => {
    event.preventDefault();
    setError('');
    setNotice('');
    if (signup.password.length < 6) {
      setError('Password must be at least 6 characters');
      return;
    }
    if (signup.password !== signup.confirmPassword) {
      setError('Passwords do not match');
      return;
    }

    setLoading(true);
    try {
      const role = mode === 'student-signup' ? 'student' : 'teacher';
      const data = await apiRequest(`/auth/signup/${role}`, {
        method: 'POST',
        body: JSON.stringify(signup),
      });
      if (data.pending) {
        setNotice(data.message);
        return;
      }
      onLoginSuccess(data.token, data.user);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const requestOtp = async () => {
    setError('');
    setNotice('');
    if (!signup.email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(signup.email)) {
      setError('Enter a valid email address first');
      return;
    }

    setLoading(true);
    try {
      const role = mode === 'student-signup' ? 'student' : 'teacher';
      await apiRequest(`/auth/send-otp/${role}`, {
        method: 'POST',
        body: JSON.stringify({ email: signup.email }),
      });
      setOtpSent(true);
      setSignup((current) => ({ ...current, otp: '' }));
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const updateSignup = (event) => {
    const { name, value } = event.target;
    if (name === 'email') {
      setOtpSent(false);
      setSignup((current) => ({ ...current, email: value, otp: '' }));
      return;
    }
    setSignup((current) => ({ ...current, [name]: value }));
  };

  const switchMode = (nextMode) => {
    setMode(nextMode);
    setError('');
    setNotice('');
    setOtpSent(false);
    setSignup((current) => ({ ...current, otp: '' }));
  };

  return (
    <div className="login-page">
      <div className="login-card">
        <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 20 }}>
          <div className="brand-icon" style={{ width: 44, height: 44 }}>
            <GraduationCap size={24} />
          </div>
          <div>
            <h2 style={{ margin: 0, fontSize: '1.3rem' }}>GGSESTC</h2>
            <p style={{ margin: '2px 0 0', color: 'var(--text-muted)', fontSize: '0.85rem' }}>
              School Management System Portal
            </p>
          </div>
        </div>

        <div className="auth-tabs">
          <button type="button" className={mode === 'login' ? 'active' : ''} onClick={() => switchMode('login')}>Sign In</button>
          <button type="button" className={mode === 'student-signup' ? 'active' : ''} onClick={() => switchMode('student-signup')}>Student Sign Up</button>
          <button type="button" className={mode === 'teacher-signup' ? 'active' : ''} onClick={() => switchMode('teacher-signup')}>Teacher Sign Up</button>
        </div>

        {error && <div className="toast-banner toast-error">{error}</div>}
        {notice && <div className="toast-banner toast-success">{notice}</div>}

        {mode === 'login' ? (
          <>
            <form onSubmit={handleLogin} style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
              <div className="form-field">
                <label htmlFor="email">Email Address</label>
                <input id="email" type="email" className="input" value={email} onChange={(e) => setEmail(e.target.value)} required />
              </div>
              <div className="form-field">
                <label htmlFor="password">Password</label>
                <input id="password" type="password" className="input" value={password} onChange={(e) => setPassword(e.target.value)} required />
              </div>
              <button type="submit" className="btn btn-primary" disabled={loading} style={{ marginTop: 4 }}>
                {loading ? 'Signing in...' : 'Sign In'}
              </button>
            </form>

            <div className="demo-box">
              <div style={{ fontSize: '0.78rem', fontWeight: 600, color: 'var(--text-muted)' }}>
                Quick Demo Sign-In (Click a role)
              </div>
              <div className="demo-grid">
                {DEMO_ACCOUNTS.map((account) => (
                  <button
                    key={account.label}
                    type="button"
                    className="btn btn-secondary btn-sm"
                    disabled={loading}
                    onClick={() => {
                      setEmail(account.email);
                      setPassword(account.password);
                      performLogin(account.email, account.password);
                    }}
                  >
                    {account.label}
                  </button>
                ))}
              </div>
            </div>
          </>
        ) : (
          <form onSubmit={handleSignup} className="signup-form">
            <div className="form-grid">
              <div className="form-field full">
                <label htmlFor="signup-name">Full Name</label>
                <input id="signup-name" name="name" className="input" value={signup.name} onChange={updateSignup} required />
              </div>
              <div className="form-field full">
                <label htmlFor="signup-email">Email Address</label>
                <div className="signup-email-row">
                  <input id="signup-email" name="email" type="email" className="input" value={signup.email} onChange={updateSignup} required />
                  <button type="button" className="btn btn-secondary" onClick={requestOtp} disabled={loading}>
                    {loading ? 'Sending...' : otpSent ? 'Resend Code' : 'Send Code'}
                  </button>
                </div>
              </div>
              <div className="form-field full">
                <label htmlFor="signup-otp">Email Verification Code</label>
                <input id="signup-otp" name="otp" type="text" inputMode="numeric" maxLength={6} className="input" value={signup.otp} onChange={updateSignup} />
                {otpSent && <span className="otp-help">A 6-digit code was sent to your email.</span>}
              </div>
              {mode === 'student-signup' ? (
                <>
                  <div className="form-field">
                    <label htmlFor="gender">Gender</label>
                    <select id="gender" name="gender" className="input" value={signup.gender} onChange={updateSignup}>
                      <option>Male</option>
                      <option>Female</option>
                      <option>Other</option>
                    </select>
                  </div>
                  <div className="form-field">
                    <label htmlFor="dob">Date of Birth</label>
                    <input id="dob" name="dob" type="date" className="input" value={signup.dob} onChange={updateSignup} required />
                  </div>
                  <div className="form-field">
                    <label htmlFor="guardian-name">Guardian Name</label>
                    <input id="guardian-name" name="guardian_name" className="input" value={signup.guardian_name} onChange={updateSignup} required />
                  </div>
                  <div className="form-field">
                    <label htmlFor="guardian-phone">Guardian Phone</label>
                    <input id="guardian-phone" name="guardian_phone" className="input" value={signup.guardian_phone} onChange={updateSignup} required />
                  </div>
                </>
              ) : (
                <>
                  <div className="form-field">
                    <label htmlFor="department">Department</label>
                    <input id="department" name="department" className="input" value={signup.department} onChange={updateSignup} placeholder="Mathematics" />
                  </div>
                  <div className="form-field">
                    <label htmlFor="phone">Phone Number</label>
                    <input id="phone" name="phone" className="input" value={signup.phone} onChange={updateSignup} required />
                  </div>
                  <div className="form-field full">
                    <label htmlFor="qualification">Qualification</label>
                    <input id="qualification" name="qualification" className="input" value={signup.qualification} onChange={updateSignup} placeholder="M.Sc., B.Ed." />
                  </div>
                </>
              )}
              <div className="form-field">
                <label htmlFor="signup-password">Password</label>
                <input id="signup-password" name="password" type="password" className="input" value={signup.password} onChange={updateSignup} required />
              </div>
              <div className="form-field">
                <label htmlFor="confirm-password">Confirm Password</label>
                <input id="confirm-password" name="confirmPassword" type="password" className="input" value={signup.confirmPassword} onChange={updateSignup} required />
              </div>
            </div>
            <button type="submit" className="btn btn-primary" disabled={loading} style={{ width: '100%', marginTop: 16 }}>
              {loading ? 'Creating account...' : `Create ${mode === 'student-signup' ? 'Student' : 'Teacher'} Account`}
            </button>
          </form>
        )}
      </div>
    </div>
  );
}
