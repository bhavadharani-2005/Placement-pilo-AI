import React, { useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { useNavigate } from 'react-router-dom';
import { KeyRound, Mail, User as UserIcon, Lock, ArrowRight, ShieldCheck } from 'lucide-react';

const Login = () => {
  const { login, changePassword, token } = useAuth();
  const navigate = useNavigate();
  
  const [role, setRole] = useState('student'); // 'student' or 'officer'
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  // First Login Password Reset Flow state
  const [mustReset, setMustReset] = useState(false);
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [resetError, setResetError] = useState('');
  const [resetSuccess, setResetSuccess] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!username.trim() || !password.trim()) {
      setError('Please fill in all fields.');
      return;
    }

    setError('');
    setLoading(true);

    const result = await login(username, password);
    setLoading(false);

    if (result.success) {
      if (result.role === 'student' && result.isFirstLogin) {
        setMustReset(true);
      } else {
        navigate('/');
      }
    } else {
      setError(result.error || 'Invalid credentials. Please try again.');
    }
  };

  const handlePasswordReset = async (e) => {
    e.preventDefault();
    if (newPassword.length < 6) {
      setResetError('Password must be at least 6 characters.');
      return;
    }
    if (newPassword !== confirmPassword) {
      setResetError('Passwords do not match.');
      return;
    }

    setResetError('');
    setLoading(true);

    const result = await changePassword(newPassword);
    setLoading(false);

    if (result.success) {
      setResetSuccess(true);
      setTimeout(() => {
        setMustReset(false);
        navigate('/');
      }, 1500);
    } else {
      setResetError(result.error || 'Failed to change password. Try again.');
    }
  };

  if (mustReset) {
    return (
      <div className="login-container">
        <div className="card login-card" style={{ animation: 'scaleIn 0.3s ease' }}>
          <div className="login-header">
            <div style={{ display: 'inline-flex', padding: '0.75rem', backgroundColor: 'var(--accent-muted)', borderRadius: '50%', color: 'var(--accent)', marginBottom: '1rem' }}>
              <KeyRound size={32} />
            </div>
            <h2>First Login Security</h2>
            <p>You are logging in with a temporary password. Please set a new secure password to activate your account.</p>
          </div>

          {resetSuccess ? (
            <div style={{
              backgroundColor: 'var(--success-bg)',
              border: '1px solid rgba(22, 163, 74, 0.2)',
              color: 'var(--success)',
              padding: '1rem',
              borderRadius: 'var(--radius-sm)',
              textAlign: 'center',
              fontSize: '0.9rem',
              fontWeight: 500
            }}>
              Password updated successfully! Loading dashboard...
            </div>
          ) : (
            <form onSubmit={handlePasswordReset}>
              {resetError && <div style={{ color: 'var(--danger)', fontSize: '0.85rem', marginBottom: '1rem', textAlign: 'center' }}>{resetError}</div>}
              
              <div className="form-group">
                <label className="form-label">New Password</label>
                <div style={{ position: 'relative' }}>
                  <Lock size={16} style={{ position: 'absolute', left: '10px', top: '50%', transform: 'translateY(-50%)', color: 'var(--text-secondary)' }} />
                  <input
                    type="password"
                    placeholder="Min 6 characters"
                    value={newPassword}
                    onChange={(e) => setNewPassword(e.target.value)}
                    required
                    className="form-input"
                    style={{ paddingLeft: '35px' }}
                  />
                </div>
              </div>

              <div className="form-group">
                <label className="form-label">Confirm New Password</label>
                <div style={{ position: 'relative' }}>
                  <Lock size={16} style={{ position: 'absolute', left: '10px', top: '50%', transform: 'translateY(-50%)', color: 'var(--text-secondary)' }} />
                  <input
                    type="password"
                    placeholder="Repeat new password"
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    required
                    className="form-input"
                    style={{ paddingLeft: '35px' }}
                  />
                </div>
              </div>

              <button type="submit" disabled={loading} className="btn btn-primary" style={{ width: '100%', marginTop: '1rem' }}>
                {loading ? 'Updating...' : 'Set Password & Continue'}
                <ArrowRight size={16} />
              </button>
            </form>
          )}
        </div>
      </div>
    );
  }

  return (
    <div className="login-container">
      <div className="card login-card">
        <div className="login-header">
          <div style={{ display: 'inline-flex', padding: '0.75rem', backgroundColor: 'var(--accent)', borderRadius: '50%', color: 'var(--accent-foreground)', marginBottom: '1.25rem' }}>
            <ShieldCheck size={32} />
          </div>
          <h2>PlacementPilot AI</h2>
          <p>Login to your portal below</p>
        </div>

        <div className="role-toggle">
          <button 
            type="button" 
            className={role === 'student' ? 'active' : ''} 
            onClick={() => { setRole('student'); setError(''); }}
          >
            Student
          </button>
          <button 
            type="button" 
            className={role === 'officer' ? 'active' : ''} 
            onClick={() => { setRole('officer'); setError(''); }}
          >
            Placement Officer
          </button>
        </div>

        {error && <div style={{ color: 'var(--danger)', fontSize: '0.85rem', marginBottom: '1rem', textAlign: 'center' }}>{error}</div>}

        <form onSubmit={handleSubmit}>
          <div className="form-group">
            <label className="form-label">Username</label>
            <div style={{ position: 'relative' }}>
              <UserIcon size={16} style={{ position: 'absolute', left: '10px', top: '50%', transform: 'translateY(-50%)', color: 'var(--text-secondary)' }} />
              <input
                type="text"
                placeholder="Enter username"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                required
                className="form-input"
                style={{ paddingLeft: '35px' }}
              />
            </div>
          </div>

          <div className="form-group">
            <label className="form-label">Password</label>
            <div style={{ position: 'relative' }}>
              <Lock size={16} style={{ position: 'absolute', left: '10px', top: '50%', transform: 'translateY(-50%)', color: 'var(--text-secondary)' }} />
              <input
                type="password"
                placeholder="Enter password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
                className="form-input"
                style={{ paddingLeft: '35px' }}
              />
            </div>
          </div>

          <button type="submit" disabled={loading} className="btn btn-primary" style={{ width: '100%', marginTop: '1rem' }}>
            {loading ? 'Authenticating...' : 'Sign In'}
            <ArrowRight size={16} />
          </button>
        </form>

        <div style={{ marginTop: '1.5rem', textAlign: 'center', fontSize: '0.75rem', color: 'var(--text-secondary)' }}>
          <div>For Demo logins:</div>
          <div style={{ marginTop: '4px' }}>
            Student: <code style={{ padding: '2px 4px', backgroundColor: 'var(--accent-muted)', borderRadius: '3px' }}>student</code> / <code style={{ padding: '2px 4px', backgroundColor: 'var(--accent-muted)', borderRadius: '3px' }}>studentpassword</code>
          </div>
          <div style={{ marginTop: '2px' }}>
            Officer: <code style={{ padding: '2px 4px', backgroundColor: 'var(--accent-muted)', borderRadius: '3px' }}>admin</code> / <code style={{ padding: '2px 4px', backgroundColor: 'var(--accent-muted)', borderRadius: '3px' }}>adminpassword</code>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Login;
