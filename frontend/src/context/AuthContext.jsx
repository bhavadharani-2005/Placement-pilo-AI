import React, { createContext, useState, useEffect, useContext } from 'react';

const AuthContext = createContext(null);

export const AuthProvider = ({ children }) => {
  // Guard against stale/partial localStorage data from other apps running on the same port
  const initialToken = localStorage.getItem('token');
  const initialUserRaw = localStorage.getItem('user');
  const initialRole = localStorage.getItem('role');

  let initialUser = null;
  try {
    initialUser = initialUserRaw ? JSON.parse(initialUserRaw) : null;
  } catch (e) {
    console.error("Corrupted session user payload in local storage", e);
  }

  const hasValidAuth = !!(initialToken && initialUser && initialRole);

  const [token, setToken] = useState(hasValidAuth ? initialToken : null);
  const [user, setUser] = useState(hasValidAuth ? initialUser : null);
  const [role, setRole] = useState(hasValidAuth ? initialRole : null);
  const [isFirstLogin, setIsFirstLogin] = useState(localStorage.getItem('isFirstLogin') === 'true');
  const [studentProfile, setStudentProfile] = useState(JSON.parse(localStorage.getItem('studentProfile')) || null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!hasValidAuth) {
      // Clear out stale/incomplete credentials
      localStorage.removeItem('token');
      localStorage.removeItem('user');
      localStorage.removeItem('role');
      localStorage.removeItem('isFirstLogin');
      localStorage.removeItem('studentProfile');
    }
    setLoading(false);
  }, []);

  const login = async (username, password) => {
    try {
      const response = await fetch('/api/auth/login/', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ username, password })
      });
      
      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.error || 'Authentication failed');
      }

      localStorage.setItem('token', data.token);
      localStorage.setItem('user', JSON.stringify(data.user));
      localStorage.setItem('role', data.role);
      
      setToken(data.token);
      setUser(data.user);
      setRole(data.role);

      if (data.role === 'student') {
        localStorage.setItem('isFirstLogin', String(data.is_first_login));
        localStorage.setItem('studentProfile', JSON.stringify(data.student_profile));
        setIsFirstLogin(data.is_first_login);
        setStudentProfile(data.student_profile);
      } else {
        localStorage.setItem('isFirstLogin', 'false');
        setIsFirstLogin(false);
        setStudentProfile(null);
      }

      return { success: true, role: data.role, isFirstLogin: data.is_first_login };
    } catch (error) {
      console.error('Login error:', error);
      return { success: false, error: error.message };
    }
  };

  const logout = () => {
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    localStorage.removeItem('role');
    localStorage.removeItem('isFirstLogin');
    localStorage.removeItem('studentProfile');
    
    setToken(null);
    setUser(null);
    setRole(null);
    setIsFirstLogin(false);
    setStudentProfile(null);
  };

  const changePassword = async (newPassword) => {
    if (!token) return { success: false, error: 'Not authenticated' };

    try {
      const response = await fetch('/api/auth/change-password/', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Token ${token}`
        },
        body: JSON.stringify({ new_password: newPassword })
      });
      
      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.error || 'Password update failed');
      }

      localStorage.setItem('isFirstLogin', 'false');
      setIsFirstLogin(false);

      if (studentProfile) {
        const updated = { ...studentProfile, is_first_login: false };
        localStorage.setItem('studentProfile', JSON.stringify(updated));
        setStudentProfile(updated);
      }

      return { success: true };
    } catch (error) {
      return { success: false, error: error.message };
    }
  };

  const updateStudentProfile = async (profileData) => {
    if (!token || role !== 'student') return { success: false, error: 'Access denied' };

    try {
      const response = await fetch('/api/student/profile/', {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Token ${token}`
        },
        body: JSON.stringify(profileData)
      });

      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.error || 'Failed to update profile');
      }

      localStorage.setItem('studentProfile', JSON.stringify(data));
      setStudentProfile(data);
      return { success: true, profile: data };
    } catch (error) {
      return { success: false, error: error.message };
    }
  };

  const reloadProfile = async () => {
    if (!token || role !== 'student') return;
    try {
      const response = await fetch('/api/student/profile/', {
        headers: { 'Authorization': `Token ${token}` }
      });
      if (response.ok) {
        const data = await response.json();
        localStorage.setItem('studentProfile', JSON.stringify(data));
        setStudentProfile(data);
      }
    } catch (err) {
      console.error("Error reloading profile:", err);
    }
  };

  return (
    <AuthContext.Provider value={{
      token, user, role, isFirstLogin, studentProfile, loading,
      login, logout, changePassword, updateStudentProfile, reloadProfile
    }}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => useContext(AuthContext);
