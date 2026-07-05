import React, { useState, useEffect, lazy, Suspense } from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider, useAuth } from './context/AuthContext';
import Sidebar from './components/Sidebar';
import FloatingChat from './components/FloatingChat';
import NotificationCenter from './components/NotificationCenter';

// Lazy Load Pages
const Login = lazy(() => import('./pages/Login'));
const StudentDashboard = lazy(() => import('./pages/StudentDashboard'));
const OfficerDashboard = lazy(() => import('./pages/OfficerDashboard'));
const Drives = lazy(() => import('./pages/Drives'));
const Applications = lazy(() => import('./pages/Applications'));
const InterviewSimulator = lazy(() => import('./pages/InterviewSimulator'));
const ResumeAnalyzer = lazy(() => import('./pages/ResumeAnalyzer'));
const SkillGap = lazy(() => import('./pages/SkillGap'));
const Tickets = lazy(() => import('./pages/Tickets'));

const ProtectedRoute = ({ children, allowedRoles = [] }) => {
  const { token, role, loading } = useAuth();

  if (loading) {
    return <div style={{ display: 'flex', minHeight: '100vh', alignItems: 'center', justifyContent: 'center' }}>Loading PlacementPilot...</div>;
  }

  if (!token) {
    return <Navigate to="/login" replace />;
  }

  if (allowedRoles.length > 0 && !allowedRoles.includes(role)) {
    return <Navigate to="/" replace />;
  }

  return children;
};

const AppContent = () => {
  const { token, role } = useAuth();
  const [theme, setTheme] = useState(localStorage.getItem('theme') || 'light');

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme);
    localStorage.setItem('theme', theme);
  }, [theme]);

  const toggleTheme = () => {
    setTheme(prev => (prev === 'light' ? 'dark' : 'light'));
  };

  if (!token) {
    return (
      <Suspense fallback={<div style={{ display: 'flex', minHeight: '100vh', alignItems: 'center', justifyContent: 'center', color: 'var(--text-secondary)' }}>Loading Login Portal...</div>}>
        <Routes>
          <Route path="/login" element={<Login />} />
          <Route path="*" element={<Navigate to="/login" replace />} />
        </Routes>
      </Suspense>
    );
  }

  return (
    <div className="app-container">
      <Sidebar currentTheme={theme} toggleTheme={toggleTheme} />
      
      <div style={{ flex: 1, display: 'flex', flexDirection: 'column' }}>
        <header style={{ 
          display: 'flex', 
          justifyContent: 'space-between', 
          alignItems: 'center', 
          padding: '1rem 2rem', 
          borderBottom: '1px solid var(--border-color)',
          backgroundColor: 'var(--bg-surface)'
        }}>
          <div>
            <h2 style={{ fontSize: '1.1rem', fontWeight: 700 }}>PlacementPilot AI</h2>
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
            <NotificationCenter />
          </div>
        </header>

        <main className="main-content">
          <Suspense fallback={<div style={{ padding: '2rem', textAlign: 'center', color: 'var(--text-secondary)' }}>Loading Section...</div>}>
            <Routes>
              <Route 
                path="/" 
                element={
                  role === 'officer' 
                    ? <ProtectedRoute allowedRoles={['officer']}><OfficerDashboard /></ProtectedRoute>
                    : <ProtectedRoute allowedRoles={['student']}><StudentDashboard /></ProtectedRoute>
                } 
              />
              <Route path="/drives" element={<ProtectedRoute><Drives /></ProtectedRoute>} />
              <Route path="/applications" element={<ProtectedRoute allowedRoles={['officer']}><Applications /></ProtectedRoute>} />
              <Route path="/interviews" element={<ProtectedRoute allowedRoles={['student']}><InterviewSimulator /></ProtectedRoute>} />
              <Route path="/resume" element={<ProtectedRoute allowedRoles={['student']}><ResumeAnalyzer /></ProtectedRoute>} />
              <Route path="/skills" element={<ProtectedRoute allowedRoles={['student']}><SkillGap /></ProtectedRoute>} />
              <Route path="/tickets" element={<ProtectedRoute><Tickets /></ProtectedRoute>} />
              <Route path="*" element={<Navigate to="/" replace />} />
            </Routes>
          </Suspense>
        </main>
      </div>

      <FloatingChat />
    </div>
  );
};

function App() {
  return (
    <Router>
      <AuthProvider>
        <AppContent />
      </AuthProvider>
    </Router>
  );
}

export default App;

