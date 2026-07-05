import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { 
  Users, Briefcase, HelpCircle, GraduationCap, 
  UserPlus, RefreshCw, CheckCircle, Clock, AlertCircle, FileText
} from 'lucide-react';

const OfficerDashboard = () => {
  const { token } = useAuth();
  
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  
  // Student Creation states
  const [newUsername, setNewUsername] = useState('');
  const [newEmail, setNewEmail] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [newBranch, setNewBranch] = useState('Computer Science');
  const [newCgpa, setNewCgpa] = useState('');
  const [newSkills, setNewSkills] = useState('');
  const [creationSuccess, setCreationSuccess] = useState('');
  const [creationError, setCreationError] = useState('');

  // Password reset states
  const [resetStudentId, setResetStudentId] = useState('');
  const [resetNewPass, setResetNewPass] = useState('');
  const [resetSuccess, setResetSuccess] = useState('');
  const [resetError, setResetError] = useState('');

  // Tickets answer state
  const [answeringTicket, setAnsweringTicket] = useState(null);
  const [ticketAnswer, setTicketAnswer] = useState('');
  const [tickets, setTickets] = useState([]);

  const fetchStats = async () => {
    if (!token) return;
    try {
      const response = await fetch('/api/admin/analytics/', {
        headers: { 'Authorization': `Token ${token}` }
      });
      const data = await response.json();
      if (response.ok) {
        setStats(data);
      } else {
        setError(data.error || 'Failed to fetch analytics.');
      }
    } catch (err) {
      setError('Connection error. Please try again.');
    }
  };

  const fetchTickets = async () => {
    if (!token) return;
    try {
      const response = await fetch('/api/tickets/', {
        headers: { 'Authorization': `Token ${token}` }
      });
      const data = await response.json();
      if (response.ok) {
        setTickets(data);
      }
    } catch (err) {
      console.error('Failed to fetch tickets:', err);
    }
  };

  useEffect(() => {
    const loadAllData = async () => {
      setLoading(true);
      await Promise.all([fetchStats(), fetchTickets()]);
      setLoading(false);
    };
    loadAllData();
  }, [token]);

  const handleCreateStudent = async (e) => {
    e.preventDefault();
    setCreationError('');
    setCreationSuccess('');

    try {
      const response = await fetch('/api/auth/create-student/', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Token ${token}`
        },
        body: JSON.stringify({
          username: newUsername,
          email: newEmail,
          password: newPassword,
          branch: newBranch,
          cgpa: newCgpa,
          skills: newSkills
        })
      });

      const data = await response.json();
      if (response.ok) {
        setCreationSuccess(`Student account for '${data.username}' created successfully! Temporary Password: ${data.password}`);
        setNewUsername('');
        setNewEmail('');
        setNewPassword('');
        setNewCgpa('');
        setNewSkills('');
        fetchStats(); // Refresh students list
      } else {
        setCreationError(data.error || 'Failed to create student account.');
      }
    } catch (err) {
      setCreationError('Server connection error.');
    }
  };

  const handleResetPassword = async (e) => {
    e.preventDefault();
    setResetError('');
    setResetSuccess('');

    if (!resetStudentId) {
      setResetError('Please select a student.');
      return;
    }

    try {
      const response = await fetch('/api/auth/reset-password/', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Token ${token}`
        },
        body: JSON.stringify({
          student_id: resetStudentId,
          new_password: resetNewPass
        })
      });

      const data = await response.json();
      if (response.ok) {
        setResetSuccess('Password reset successfully!');
        setResetNewPass('');
      } else {
        setResetError(data.error || 'Failed to reset password.');
      }
    } catch (err) {
      setResetError('Server connection error.');
    }
  };

  const handleAnswerTicketSubmit = async (e) => {
    e.preventDefault();
    if (!ticketAnswer.trim()) return;

    try {
      const response = await fetch(`/api/tickets/${answeringTicket.id}/answer/`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Token ${token}`
        },
        body: JSON.stringify({ answer: ticketAnswer })
      });

      if (response.ok) {
        setAnsweringTicket(null);
        setTicketAnswer('');
        fetchTickets();
        fetchStats(); // Update pending tickets count
      } else {
        const data = await response.json();
        alert(data.error || 'Failed to answer ticket');
      }
    } catch (err) {
      alert('Connection error');
    }
  };

  if (loading) {
    return <div style={{ padding: '2rem', textAlign: 'center', color: 'var(--text-secondary)' }}>Loading analytics dashboard...</div>;
  }

  if (error) {
    return <div style={{ padding: '2rem', textAlign: 'center', color: 'var(--danger)' }}>{error}</div>;
  }

  // Branch statistics calculation
  const deptStats = stats?.department_statistics || {};
  const deptNames = Object.keys(deptStats);
  const deptValues = Object.values(deptStats);
  const maxDeptVal = Math.max(...deptValues, 1);

  return (
    <div style={{ animation: 'slideUp 0.3s cubic-bezier(0.16, 1, 0.3, 1)' }}>
      {/* Top Title Banner */}
      <div style={{ marginBottom: '2rem' }}>
        <h1 style={{ fontSize: '1.75rem', fontWeight: 800, letterSpacing: '-0.03em' }}>Analytics Dashboard</h1>
        <p style={{ color: 'var(--text-secondary)', fontSize: '0.95rem' }}>Overview of Placement Drives, Student Readiness, and Coordination Tasks</p>
      </div>

      {/* Metrics Row */}
      <div className="grid grid-3" style={{ marginBottom: '2rem' }}>
        <div className="card metric-card">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <span className="metric-label">Registered Students</span>
            <Users size={18} style={{ color: 'var(--text-secondary)' }} />
          </div>
          <span className="metric-value">{stats?.total_students}</span>
          <span style={{ fontSize: '0.75rem', color: 'var(--text-secondary)' }}>Placed ratio: <strong>{stats?.placed_ratio}%</strong> ({stats?.placed_students} Placed)</span>
        </div>

        <div className="card metric-card">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <span className="metric-label">Active Recruitment Drives</span>
            <Briefcase size={18} style={{ color: 'var(--text-secondary)' }} />
          </div>
          <span className="metric-value">{stats?.active_drives}</span>
          <span style={{ fontSize: '0.75rem', color: 'var(--text-secondary)' }}>Ongoing registration/interviews</span>
        </div>

        <div className="card metric-card">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <span className="metric-label">Unanswered Ticket Escalations</span>
            <HelpCircle size={18} style={{ color: 'var(--danger)' }} />
          </div>
          <span className="metric-value" style={{ color: stats?.pending_tickets > 0 ? 'var(--danger)' : 'inherit' }}>
            {stats?.pending_tickets}
          </span>
          <span style={{ fontSize: '0.75rem', color: 'var(--text-secondary)' }}>Requires immediate officer response</span>
        </div>
      </div>

      {/* Middle row: SVG Bar Chart for selections, Tickets list */}
      <div className="grid grid-2" style={{ marginBottom: '2rem' }}>
        {/* Department selections bar chart */}
        <div className="card">
          <h3 className="card-title" style={{ marginBottom: '1.25rem' }}>Branch Wise Placements</h3>
          {deptNames.length === 0 ? (
            <div style={{ height: '180px', display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'var(--text-secondary)', fontSize: '0.85rem' }}>
              No selection statistics available yet.
            </div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem', padding: '0.5rem 0' }}>
              {deptNames.map((name) => {
                const count = deptStats[name];
                const widthPct = (count / maxDeptVal) * 100;
                return (
                  <div key={name} style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.85rem' }}>
                      <strong>{name}</strong>
                      <span>{count} Student(s)</span>
                    </div>
                    <div style={{ width: '100%', height: '8px', backgroundColor: 'var(--accent-muted)', borderRadius: '4px', overflow: 'hidden' }}>
                      <div style={{ width: `${widthPct}%`, height: '100%', backgroundColor: 'var(--accent)', borderRadius: '4px' }}></div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Tickets queue */}
        <div className="card" style={{ display: 'flex', flexDirection: 'column' }}>
          <h3 className="card-title" style={{ marginBottom: '1rem' }}>Support Tickets Queue</h3>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem', overflowY: 'auto', maxHeight: '250px', flex: 1 }}>
            {tickets.length === 0 ? (
              <div style={{ color: 'var(--text-secondary)', padding: '2rem 0', textAlign: 'center', fontSize: '0.85rem' }}>No student tickets raised.</div>
            ) : (
              tickets.map(ticket => (
                <div key={ticket.id} style={{ borderBottom: '1px solid var(--border-color)', paddingBottom: '0.75rem' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: '0.5rem' }}>
                    <div>
                      <strong style={{ fontSize: '0.85rem', color: 'var(--text-primary)' }}>Student: {ticket.student_name}</strong>
                      <p style={{ fontSize: '0.85rem', color: 'var(--text-secondary)', marginTop: '4px', fontStyle: 'italic' }}>
                        "{ticket.question}"
                      </p>
                    </div>
                    <span className={`badge ${ticket.status === 'Answered' ? 'badge-success' : 'badge-warning'}`} style={{ fontSize: '0.65rem', whiteSpace: 'nowrap' }}>
                      {ticket.status}
                    </span>
                  </div>
                  {ticket.status === 'Pending' && (
                    <button 
                      onClick={() => { setAnsweringTicket(ticket); setTicketAnswer(''); }} 
                      className="btn btn-secondary" 
                      style={{ fontSize: '0.75rem', padding: '0.25rem 0.5rem', marginTop: '8px' }}
                    >
                      Answer & Sync AI
                    </button>
                  )}
                  {ticket.status === 'Answered' && (
                    <div style={{ fontSize: '0.8rem', color: 'var(--text-primary)', backgroundColor: 'var(--accent-muted)', padding: '6px 10px', borderRadius: '4px', marginTop: '6px' }}>
                      <strong>A:</strong> {ticket.answer}
                    </div>
                  )}
                </div>
              ))
            )}
          </div>
        </div>
      </div>

      {/* Ticket Answering Modal */}
      {answeringTicket && (
        <div className="modal-overlay">
          <div className="modal-content">
            <div className="modal-header">
              <h3 className="modal-title">Answer Escalated Question</h3>
              <button onClick={() => setAnsweringTicket(null)} className="btn-icon" style={{ border: 'none' }}>×</button>
            </div>
            <form onSubmit={handleAnswerTicketSubmit}>
              <div className="modal-body">
                <div style={{ marginBottom: '1rem', backgroundColor: 'var(--accent-muted)', padding: '1rem', borderRadius: 'var(--radius-sm)' }}>
                  <div style={{ fontSize: '0.75rem', color: 'var(--text-secondary)', fontWeight: 600 }}>QUESTION BY STUDENT ({answeringTicket.student_name}):</div>
                  <div style={{ fontSize: '0.9rem', color: 'var(--text-primary)', marginTop: '4px', fontWeight: 500 }}>"{answeringTicket.question}"</div>
                </div>
                <div className="form-group">
                  <label className="form-label">Your Official Response</label>
                  <textarea
                    value={ticketAnswer}
                    onChange={(e) => setTicketAnswer(e.target.value)}
                    placeholder="Provide a clear, detailed response. This answer will be saved in the AI Knowledge Base to auto-respond to similar future queries!"
                    className="form-textarea"
                    required
                  ></textarea>
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" onClick={() => setAnsweringTicket(null)} className="btn btn-secondary">Cancel</button>
                <button type="submit" className="btn btn-primary">Save & Sync AI</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Bottom row: Create Student, Reset Pass, Student Directory */}
      <div className="grid grid-2" style={{ marginBottom: '2rem' }}>
        {/* Create student credentials */}
        <div className="card">
          <div className="card-header">
            <h3 className="card-title">Add Student Credentials</h3>
            <UserPlus size={18} />
          </div>
          
          {creationSuccess && <div style={{ backgroundColor: 'var(--success-bg)', border: '1px solid rgba(22, 163, 74, 0.2)', color: 'var(--success)', padding: '0.75rem', borderRadius: 'var(--radius-sm)', fontSize: '0.8rem', marginBottom: '1rem' }}>{creationSuccess}</div>}
          {creationError && <div style={{ color: 'var(--danger)', fontSize: '0.8rem', marginBottom: '1rem', textAlign: 'center' }}>{creationError}</div>}

          <form onSubmit={handleCreateStudent} style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.75rem' }}>
            <div className="form-group" style={{ marginBottom: 0 }}>
              <label className="form-label">Username</label>
              <input type="text" value={newUsername} onChange={(e) => setNewUsername(e.target.value)} placeholder="e.g. jdoe" required className="form-input" />
            </div>
            
            <div className="form-group" style={{ marginBottom: 0 }}>
              <label className="form-label">Email</label>
              <input type="email" value={newEmail} onChange={(e) => setNewEmail(e.target.value)} placeholder="e.g. jdoe@college.edu" required className="form-input" />
            </div>

            <div className="form-group" style={{ marginBottom: 0 }}>
              <label className="form-label">Temp Password</label>
              <input type="password" value={newPassword} onChange={(e) => setNewPassword(e.target.value)} placeholder="Min 6 chars" required className="form-input" />
            </div>

            <div className="form-group" style={{ marginBottom: 0 }}>
              <label className="form-label">Academic CGPA</label>
              <input type="number" step="0.01" min="0" max="10" value={newCgpa} onChange={(e) => setNewCgpa(e.target.value)} placeholder="e.g. 8.2" required className="form-input" />
            </div>

            <div className="form-group" style={{ marginBottom: 0 }}>
              <label className="form-label">Branch</label>
              <select value={newBranch} onChange={(e) => setNewBranch(e.target.value)} className="form-select">
                <option value="Computer Science">Computer Science</option>
                <option value="Information Technology">Information Technology</option>
                <option value="Electronics & Communication">Electronics & Communication</option>
                <option value="Mechanical Engineering">Mechanical Engineering</option>
                <option value="Civil Engineering">Civil Engineering</option>
              </select>
            </div>

            <div className="form-group" style={{ marginBottom: 0 }}>
              <label className="form-label">Skills (Comma-separated)</label>
              <input type="text" value={newSkills} onChange={(e) => setNewSkills(e.target.value)} placeholder="e.g. Java, Python" className="form-input" />
            </div>

            <div style={{ gridColumn: 'span 2', marginTop: '0.5rem' }}>
              <button type="submit" className="btn btn-primary" style={{ width: '100%' }}>Create Account</button>
            </div>
          </form>
        </div>

        {/* Reset student passwords */}
        <div className="card" style={{ display: 'flex', flexDirection: 'column' }}>
          <div className="card-header">
            <h3 className="card-title">Reset Student Password</h3>
            <RefreshCw size={18} />
          </div>

          {resetSuccess && <div style={{ backgroundColor: 'var(--success-bg)', border: '1px solid rgba(22, 163, 74, 0.2)', color: 'var(--success)', padding: '0.75rem', borderRadius: 'var(--radius-sm)', fontSize: '0.8rem', marginBottom: '1rem' }}>{resetSuccess}</div>}
          {resetError && <div style={{ color: 'var(--danger)', fontSize: '0.8rem', marginBottom: '1rem', textAlign: 'center' }}>{resetError}</div>}

          <form onSubmit={handleResetPassword} style={{ display: 'flex', flexDirection: 'column', gap: '1rem', flex: 1, justifyContent: 'center' }}>
            <div className="form-group" style={{ marginBottom: 0 }}>
              <label className="form-label">Select Student Account</label>
              <select value={resetStudentId} onChange={(e) => setResetStudentId(e.target.value)} className="form-select" required>
                <option value="">-- Select Student --</option>
                {stats?.students_list?.map(std => (
                  <option key={std.id} value={std.id}>{std.username} ({std.branch})</option>
                ))}
              </select>
            </div>

            <div className="form-group" style={{ marginBottom: 0 }}>
              <label className="form-label">New Password</label>
              <input 
                type="password" 
                value={resetNewPass} 
                onChange={(e) => setResetNewPass(e.target.value)} 
                placeholder="Enter new password" 
                required 
                className="form-input" 
              />
            </div>

            <button type="submit" className="btn btn-secondary" style={{ width: '100%' }}>Reset Password</button>
          </form>
        </div>
      </div>

      {/* Student List Table */}
      <h3 style={{ fontSize: '1.2rem', fontWeight: 700, letterSpacing: '-0.02em', marginBottom: '1rem' }}>Student Performance Directory</h3>
      <div className="table-container">
        <table>
          <thead>
            <tr>
              <th>Username</th>
              <th>Email</th>
              <th>Branch</th>
              <th>CGPA</th>
              <th>Target Role</th>
              <th>Aptitude Score</th>
              <th>Interview Score</th>
              <th>Readiness Score</th>
            </tr>
          </thead>
          <tbody>
            {stats?.students_list?.map((std) => (
              <tr key={std.id}>
                <td><strong style={{ color: 'var(--text-primary)' }}>{std.username}</strong></td>
                <td>{std.email}</td>
                <td>{std.branch}</td>
                <td>{std.cgpa.toFixed(2)}</td>
                <td>{std.target_role}</td>
                <td>{std.aptitude_score}%</td>
                <td>{std.mock_interview_score}%</td>
                <td>
                  <span className="badge badge-info" style={{ fontWeight: 700 }}>{std.readiness_score}%</span>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
};

export default OfficerDashboard;
