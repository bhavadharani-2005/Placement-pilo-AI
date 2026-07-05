import React, { useState, useEffect, useRef } from 'react';
import { Bell, Award, Sparkles, BookOpen, Volume2, Check } from 'lucide-react';
import { useAuth } from '../context/AuthContext';

const NotificationCenter = () => {
  const { token } = useAuth();
  const [notifications, setNotifications] = useState([]);
  const [isOpen, setIsOpen] = useState(false);
  const dropdownRef = useRef(null);

  const fetchNotifications = async () => {
    if (!token) return;
    try {
      const response = await fetch('/api/notifications/', {
        headers: { 'Authorization': `Token ${token}` }
      });
      if (response.ok) {
        const data = await response.json();
        setNotifications(data);
      }
    } catch (err) {
      console.error('Error fetching notifications:', err);
    }
  };

  useEffect(() => {
    fetchNotifications();
    // Poll every 30 seconds for live notifications
    const interval = setInterval(fetchNotifications, 30000);
    return () => clearInterval(interval);
  }, [token]);

  useEffect(() => {
    const handleOutsideClick = (e) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target)) {
        setIsOpen(false);
      }
    };
    document.addEventListener('mousedown', handleOutsideClick);
    return () => document.removeEventListener('mousedown', handleOutsideClick);
  }, []);

  const markAllAsRead = async () => {
    try {
      const response = await fetch('/api/notifications/', {
        method: 'POST',
        headers: { 'Authorization': `Token ${token}` }
      });
      if (response.ok) {
        setNotifications(prev => prev.map(n => ({ ...n, is_read: true })));
      }
    } catch (err) {
      console.error('Error marking notifications as read:', err);
    }
  };

  const unreadCount = notifications.filter(n => !n.is_read).length;

  const getCategoryIcon = (category) => {
    switch (category) {
      case 'Drive': return <Award size={16} style={{ color: 'var(--info)' }} />;
      case 'Learning': return <BookOpen size={16} style={{ color: 'var(--success)' }} />;
      case 'Motivation': return <Sparkles size={16} style={{ color: 'var(--warning)' }} />;
      default: return <Volume2 size={16} style={{ color: 'var(--text-primary)' }} />;
    }
  };

  return (
    <div style={{ position: 'relative' }} ref={dropdownRef}>
      <button onClick={() => setIsOpen(!isOpen)} className="btn-icon" style={{ position: 'relative' }}>
        <Bell size={18} />
        {unreadCount > 0 && (
          <span style={{
            position: 'absolute',
            top: '-5px',
            right: '-5px',
            backgroundColor: 'var(--danger)',
            color: 'white',
            fontSize: '0.65rem',
            fontWeight: 700,
            borderRadius: '50%',
            padding: '2px 5px',
            minWidth: '16px',
            textAlign: 'center'
          }}>
            {unreadCount}
          </span>
        )}
      </button>

      {isOpen && (
        <div className="notification-panel">
          <div className="notification-header">
            <span>Notifications</span>
            {unreadCount > 0 && (
              <button 
                onClick={markAllAsRead} 
                style={{ 
                  background: 'none', 
                  border: 'none', 
                  fontSize: '0.75rem', 
                  color: 'var(--text-primary)', 
                  cursor: 'pointer',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '2px',
                  fontWeight: 600
                }}
              >
                <Check size={12} />
                Mark all read
              </button>
            )}
          </div>
          <div className="notification-list">
            {notifications.length === 0 ? (
              <div style={{ padding: '2rem', textCombineUpright: 'center', color: 'var(--text-secondary)', fontSize: '0.85rem', textAlign: 'center' }}>
                No notifications yet.
              </div>
            ) : (
              notifications.map((notif) => (
                <div 
                  key={notif.id} 
                  className="notification-item" 
                  style={{ 
                    borderLeft: notif.is_read ? 'none' : '3px solid var(--accent)',
                    backgroundColor: notif.is_read ? 'transparent' : 'var(--accent-muted)'
                  }}
                >
                  <div style={{ display: 'flex', gap: '0.5rem', alignItems: 'flex-start' }}>
                    <div style={{ marginTop: '2px' }}>
                      {getCategoryIcon(notif.category)}
                    </div>
                    <div style={{ flex: 1 }}>
                      <p style={{ fontWeight: notif.is_read ? 400 : 500, color: 'var(--text-primary)' }}>{notif.message}</p>
                      <div className="notification-meta" style={{ marginTop: '0.25rem' }}>
                        <span style={{ fontWeight: 600, fontSize: '0.7rem' }}>{notif.category}</span>
                        <span>{new Date(notif.created_at).toLocaleDateString([], { hour: '2-digit', minute: '2-digit' })}</span>
                      </div>
                    </div>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      )}
    </div>
  );
};

export default NotificationCenter;
