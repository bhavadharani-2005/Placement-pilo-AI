import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { ClipboardList, CheckCircle2, User, Building, Search, Filter } from 'lucide-react';

const Applications = () => {
  const { token } = useAuth();
  const [apps, setApps] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  
  // Search and filter
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState('');

  const fetchApplications = async () => {
    try {
      const response = await fetch('/api/applications/', {
        headers: { 'Authorization': `Token ${token}` }
      });
      const data = await response.json();
      if (response.ok) {
        setApps(data);
      } else {
        setError(data.error || 'Failed to load applications.');
      }
    } catch (err) {
      setError('Connection error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchApplications();
  }, [token]);

  const handleStatusChange = async (appId, newStatus) => {
    try {
      const response = await fetch(`/api/applications/${appId}/`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Token ${token}`
        },
        body: JSON.stringify({ status: newStatus })
      });
      
      if (response.ok) {
        setApps(prev => prev.map(app => app.id === appId ? { ...app, status: newStatus } : app));
      } else {
        const data = await response.json();
        alert(data.error || 'Failed to update application status.');
      }
    } catch (err) {
      alert('Connection error');
    }
  };

  if (loading) {
    return <div style={{ padding: '2rem', textAlign: 'center', color: 'var(--text-secondary)' }}>Loading student applications...</div>;
  }

  if (error) {
    return <div style={{ padding: '2rem', textAlign: 'center', color: 'var(--danger)' }}>{error}</div>;
  }

  // Filter application list
  const filteredApps = apps.filter(app => {
    const matchesSearch = app.student_name.toLowerCase().includes(searchTerm.toLowerCase()) || 
                          app.drive_details?.company_name.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesStatus = statusFilter === '' || app.status === statusFilter;
    return matchesSearch && matchesStatus;
  });

  return (
    <div style={{ animation: 'slideUp 0.3s cubic-bezier(0.16, 1, 0.3, 1)' }}>
      {/* Top title */}
      <div style={{ marginBottom: '2rem' }}>
        <h1 style={{ fontSize: '1.75rem', fontWeight: 800, letterSpacing: '-0.03em' }}>Applications Tracker</h1>
        <p style={{ color: 'var(--text-secondary)', fontSize: '0.95rem' }}>Review student registrations and update recruitment stages</p>
      </div>

      {/* Filter panel */}
      <div className="card" style={{ display: 'flex', gap: '1rem', flexWrap: 'wrap', alignItems: 'center', marginBottom: '1.5rem', padding: '1rem' }}>
        <div style={{ position: 'relative', flex: 1, minWidth: '200px' }}>
          <Search size={16} style={{ position: 'absolute', left: '10px', top: '50%', transform: 'translateY(-50%)', color: 'var(--text-secondary)' }} />
          <input 
            type="text" 
            placeholder="Search by student or company name..." 
            value={searchTerm} 
            onChange={(e) => setSearchTerm(e.target.value)} 
            className="form-input" 
            style={{ paddingLeft: '35px' }}
          />
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
          <Filter size={16} style={{ color: 'var(--text-secondary)' }} />
          <select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)} className="form-select" style={{ width: '200px' }}>
            <option value="">All Statuses</option>
            <option value="Applied">Applied</option>
            <option value="Shortlisted">Shortlisted</option>
            <option value="Interview Scheduled">Interview Scheduled</option>
            <option value="Selected">Selected</option>
            <option value="Rejected">Rejected</option>
          </select>
        </div>
      </div>

      {/* Table grid */}
      <div className="table-container">
        <table>
          <thead>
            <tr>
              <th>Student</th>
              <th>Branch</th>
              <th>CGPA</th>
              <th>Company</th>
              <th>Package (LPA)</th>
              <th>Applied Date</th>
              <th>Current Stage</th>
              <th>Update Action</th>
            </tr>
          </thead>
          <tbody>
            {filteredApps.length === 0 ? (
              <tr>
                <td colSpan="8" style={{ textAlign: 'center', padding: '3rem', color: 'var(--text-secondary)' }}>
                  No matching applications found.
                </td>
              </tr>
            ) : (
              filteredApps.map(app => (
                <tr key={app.id}>
                  <td>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                      <User size={14} style={{ color: 'var(--text-secondary)' }} />
                      <strong style={{ color: 'var(--text-primary)' }}>{app.student_name}</strong>
                    </div>
                  </td>
                  <td>{app.student_branch}</td>
                  <td>{app.student_cgpa.toFixed(2)}</td>
                  <td>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                      <Building size={14} style={{ color: 'var(--text-secondary)' }} />
                      <span>{app.drive_details?.company_name}</span>
                    </div>
                  </td>
                  <td>{app.drive_details?.salary_package} LPA</td>
                  <td>{new Date(app.applied_at).toLocaleDateString()}</td>
                  <td>
                    <span className={`badge ${
                      app.status === 'Selected' ? 'badge-success' :
                      app.status === 'Rejected' ? 'badge-danger' :
                      app.status === 'Applied' ? 'badge-neutral' : 'badge-warning'
                    }`}>
                      {app.status}
                    </span>
                  </td>
                  <td>
                    <select 
                      value={app.status} 
                      onChange={(e) => handleStatusChange(app.id, e.target.value)} 
                      className="form-select" 
                      style={{ fontSize: '0.8rem', padding: '0.25rem 0.5rem', width: '160px' }}
                    >
                      <option value="Applied">Applied</option>
                      <option value="Shortlisted">Shortlisted</option>
                      <option value="Interview Scheduled">Interview Scheduled</option>
                      <option value="Selected">Selected</option>
                      <option value="Rejected">Rejected</option>
                    </select>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
};

export default Applications;
