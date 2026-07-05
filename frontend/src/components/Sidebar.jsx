import React from 'react';
import { NavLink } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import {
  LayoutDashboard,
  Building2,
  MessageSquareCode,
  FileText,
  Compass,
  Ticket,
  ClipboardList,
  LogOut,
  Sun,
  Moon,
  Compass as RoadmapIcon,
  HelpCircle
} from 'lucide-react';

const Sidebar = ({ currentTheme, toggleTheme }) => {
  const { role, logout, user } = useAuth();

  const studentLinks = [
    { path: '/', label: 'Dashboard', icon: LayoutDashboard },
    { path: '/drives', label: 'Company Drives', icon: Building2 },
    { path: '/interviews', label: 'AI Interview Coach', icon: MessageSquareCode },
    { path: '/resume', label: 'Resume Analyzer', icon: FileText },
    { path: '/skills', label: 'Skill Gap & Roadmap', icon: Compass },
    { path: '/tickets', label: 'Support Tickets', icon: Ticket }
  ];

  const officerLinks = [
    { path: '/', label: 'Analytics Dashboard', icon: LayoutDashboard },
    { path: '/drives', label: 'Manage Drives', icon: Building2 },
    { path: '/applications', label: 'Applications Tracker', icon: ClipboardList },
    { path: '/tickets', label: 'Escalated Q&A', icon: Ticket }
  ];

  const activeLinks = role === 'officer' ? officerLinks : studentLinks;

  return (
    <aside className="sidebar">
      <div className="sidebar-logo">
        <span>PlacementPilot AI</span>
      </div>

      <nav className="sidebar-nav">
        {activeLinks.map((link) => {
          const Icon = link.icon;
          return (
            <NavLink
              key={link.path}
              to={link.path}
              className={({ isActive }) => `sidebar-link ${isActive ? 'active' : ''}`}
            >
              <Icon size={18} />
              <span>{link.label}</span>
            </NavLink>
          );
        })}
      </nav>

      <div className="sidebar-footer">
        <div style={{ padding: '0.5rem', fontSize: '0.8rem', color: 'var(--text-secondary)' }}>
          Logged in as: <strong style={{ color: 'var(--text-primary)' }}>{user?.username}</strong>
          <div style={{ textTransform: 'capitalize', fontSize: '0.75rem', marginTop: '2px' }}>Role: {role}</div>
        </div>

        <button onClick={toggleTheme} className="sidebar-link" style={{ background: 'none', border: 'none', width: '100%', textAlign: 'left' }}>
          {currentTheme === 'dark' ? <Sun size={18} /> : <Moon size={18} />}
          <span>{currentTheme === 'dark' ? 'Light Mode' : 'Dark Mode'}</span>
        </button>

        <button
          onClick={logout}
          className="sidebar-link"
          style={{ background: 'none', border: 'none', width: '100%', textAlign: 'left', color: 'var(--danger)' }}
        >
          <LogOut size={18} />
          <span>Logout</span>
        </button>
      </div>
    </aside>
  );
};

export default Sidebar;
