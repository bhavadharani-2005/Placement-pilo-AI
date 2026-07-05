import React, { useState, useEffect } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { 
  CheckCircle, HelpCircle, Briefcase, FileText, 
  MessageSquareCode, TrendingUp, Sparkles, AlertCircle, Edit2, Check
} from 'lucide-react';

const StudentDashboard = () => {
  const { token, studentProfile, reloadProfile, updateStudentProfile } = useAuth();
  const navigate = useNavigate();

  const [dashboardData, setDashboardData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  // Editing profile fields
  const [isEditing, setIsEditing] = useState(false);
  const [editCgpa, setEditCgpa] = useState(studentProfile?.cgpa || 0.0);
  const [editBranch, setEditBranch] = useState(studentProfile?.branch || '');
  const [editSkills, setEditSkills] = useState(studentProfile?.technical_skills || '');
  const [editTargetRole, setEditTargetRole] = useState(studentProfile?.target_role || 'Software Engineer');

  const fetchDashboardData = async () => {
    if (!token) return;
    try {
      const response = await fetch('/api/student/dashboard/', {
        headers: { 'Authorization': `Token ${token}` }
      });
      const data = await response.json();
      if (response.ok) {
        setDashboardData(data);
        // update profile states
        setEditCgpa(data.profile.cgpa);
        setEditBranch(data.profile.branch);
        setEditSkills(data.profile.technical_skills);
        setEditTargetRole(data.profile.target_role);
      } else {
        setError(data.error || 'Failed to load dashboard.');
      }
    } catch (err) {
      setError('Connection error. Please reload the page.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchDashboardData();
  }, [token]);

  const handleProfileSave = async (e) => {
    e.preventDefault();
    const result = await updateStudentProfile({
      cgpa: parseFloat(editCgpa),
      branch: editBranch,
      technical_skills: editSkills,
      target_role: editTargetRole
    });

    if (result.success) {
      setIsEditing(false);
      fetchDashboardData();
    } else {
      alert(result.error || 'Failed to update profile');
    }
  };

  if (loading) {
    return <div style={{ padding: '2rem', textAlign: 'center', color: 'var(--text-secondary)' }}>Loading student dashboard...</div>;
  }

  if (error) {
    return <div style={{ padding: '2rem', textAlign: 'center', color: 'var(--danger)' }}>{error}</div>;
  }

  const profile = dashboardData?.profile || studentProfile;
  const upcomingDrives = dashboardData?.upcoming_drives || [];
  const applications = dashboardData?.applications || [];
  const tickets = dashboardData?.tickets || [];
  const weeklyReports = dashboardData?.weekly_reports || [];

  // Generate SVG Coordinates for Weekly Reports Trend Line
  const renderTrendLine = () => {
    if (weeklyReports.length < 2) return null;
    
    const width = 500;
    const height = 150;
    const padding = 25;
    
    const maxScore = 100;
    const minScore = 0;
    
    const points = weeklyReports.map((report, index) => {
      const x = padding + (index * (width - 2 * padding)) / (weeklyReports.length - 1);
      // invert Y coordinate for SVG space
      const y = height - padding - ((report.readiness_score - minScore) / (maxScore - minScore)) * (height - 2 * padding);
      return { x, y, score: report.readiness_score, date: new Date(report.date).toLocaleDateString([], { month: 'short', day: 'numeric' }) };
    });
    
    const pathD = points.reduce((acc, p, i) => {
      return i === 0 ? `M ${p.x} ${p.y}` : `${acc} L ${p.x} ${p.y}`;
    }, '');

    return (
      <div style={{ marginTop: '1rem', width: '100%', overflowX: 'auto' }}>
        <svg width="100%" height={height} viewBox={`0 0 ${width} ${height}`} style={{ minWidth: '400px' }}>
          {/* Grid lines */}
          <line x1={padding} y1={padding} x2={width - padding} y2={padding} stroke="var(--border-color)" strokeDasharray="4 4" />
          <line x1={padding} y1={height/2} x2={width - padding} y2={height/2} stroke="var(--border-color)" strokeDasharray="4 4" />
          <line x1={padding} y1={height - padding} x2={width - padding} y2={height - padding} stroke="var(--border-color)" />
          
          {/* Trend line */}
          <path d={pathD} fill="none" stroke="var(--accent)" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
          
          {/* Data Points */}
          {points.map((p, i) => (
            <g key={i}>
              <circle cx={p.x} cy={p.y} r="5" fill="var(--bg-surface)" stroke="var(--accent)" strokeWidth="2" />
              <text x={p.x} y={p.y - 10} fontSize="10" textAnchor="middle" fill="var(--text-primary)" fontWeight="bold">
                {p.score}%
              </text>
              <text x={p.x} y={height - 8} fontSize="9" textAnchor="middle" fill="var(--text-secondary)">
                {p.date}
              </text>
            </g>
          ))}
        </svg>
      </div>
    );
  };

  return (
    <div style={{ animation: 'slideUp 0.3s cubic-bezier(0.16, 1, 0.3, 1)' }}>
      {/* Top Banner Info */}
      <div style={{ 
        display: 'flex', 
        justifyContent: 'space-between', 
        alignItems: 'center', 
        marginBottom: '2rem',
        flexWrap: 'wrap',
        gap: '1rem'
      }}>
        <div>
          <h1 style={{ fontSize: '1.75rem', fontWeight: 800, letterSpacing: '-0.03em' }}>
            Welcome back, {profile.username}!
          </h1>
          <p style={{ color: 'var(--text-secondary)', fontSize: '0.95rem' }}>
            College Placement Dashboard • {profile.branch} Department
          </p>
        </div>

        <button 
          onClick={() => setIsEditing(!isEditing)} 
          className="btn btn-secondary"
          style={{ display: 'flex', alignItems: 'center', gap: '6px' }}
        >
          {isEditing ? <Check size={16} /> : <Edit2 size={16} />}
          <span>{isEditing ? 'Cancel Edit' : 'Edit Profile Stats'}</span>
        </button>
      </div>

      {/* Edit Profile Form Overlay */}
      {isEditing && (
        <div className="card" style={{ marginBottom: '2rem', borderColor: 'var(--border-hover)' }}>
          <h3 style={{ marginBottom: '1rem', fontSize: '1rem', fontWeight: 700 }}>Update Placement Profile Metrics</h3>
          <form onSubmit={handleProfileSave} style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '1rem', alignItems: 'end' }}>
            <div className="form-group" style={{ marginBottom: 0 }}>
              <label className="form-label">Current CGPA</label>
              <input 
                type="number" 
                step="0.01" 
                min="0" 
                max="10" 
                value={editCgpa} 
                onChange={(e) => setEditCgpa(e.target.value)} 
                className="form-input" 
              />
            </div>
            <div className="form-group" style={{ marginBottom: 0 }}>
              <label className="form-label">Branch</label>
              <select value={editBranch} onChange={(e) => setEditBranch(e.target.value)} className="form-select">
                <option value="Computer Science">Computer Science</option>
                <option value="Information Technology">Information Technology</option>
                <option value="Electronics & Communication">Electronics & Communication</option>
                <option value="Mechanical Engineering">Mechanical Engineering</option>
                <option value="Civil Engineering">Civil Engineering</option>
              </select>
            </div>
            <div className="form-group" style={{ marginBottom: 0 }}>
              <label className="form-label">Target Career Role</label>
              <select value={editTargetRole} onChange={(e) => setEditTargetRole(e.target.value)} className="form-select">
                <option value="Software Engineer">Software Engineer</option>
                <option value="Full Stack Developer">Full Stack Developer</option>
                <option value="Data Analyst">Data Analyst</option>
                <option value="AI Engineer">AI Engineer</option>
              </select>
            </div>
            <div className="form-group" style={{ marginBottom: 0, gridColumn: 'span 2' }}>
              <label className="form-label">Technical Skills (Comma-separated)</label>
              <input 
                type="text" 
                value={editSkills} 
                onChange={(e) => setEditSkills(e.target.value)} 
                className="form-input" 
                placeholder="e.g. Java, Python, React, SQL"
              />
            </div>
            <div style={{ gridColumn: 'span 1' }}>
              <button type="submit" className="btn btn-primary" style={{ width: '100%' }}>Save Profile</button>
            </div>
          </form>
        </div>
      )}

      {/* Main Grid: Left is Info/Stats, Right is gauge */}
      <div className="grid grid-3" style={{ marginBottom: '2rem' }}>
        {/* Readiness Gauge */}
        <div className="card" style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center' }}>
          <div className="card-header" style={{ width: '100%', marginBottom: 0 }}>
            <h3 className="card-title">Readiness Index</h3>
            <Sparkles size={16} style={{ color: 'var(--warning)' }} />
          </div>
          
          <div className="gauge-container" style={{ '--percentage': profile.readiness_score }}>
            <div className="gauge-circle">
              <div className="gauge-value">
                {profile.readiness_score}%
                <span>Ready</span>
              </div>
            </div>
          </div>
          
          <p style={{ fontSize: '0.8rem', color: 'var(--text-secondary)', textAlign: 'center', marginTop: '0.5rem' }}>
            Target: <strong style={{ color: 'var(--text-primary)' }}>{profile.target_role}</strong>. Update skills or complete interviews to boost score.
          </p>
        </div>

        {/* Aptitude & Interview Quick metrics */}
        <div className="card" style={{ display: 'flex', flexDirection: 'column', justifyItems: 'space-between' }}>
          <h3 className="card-title" style={{ marginBottom: '1.25rem' }}>Performance Metrics</h3>
          
          <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem', flex: 1, justifyContent: 'center' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderBottom: '1px solid var(--border-color)', paddingBottom: '0.5rem' }}>
              <div>
                <strong style={{ display: 'block', fontSize: '0.9rem' }}>Aptitude preparation</strong>
                <span style={{ fontSize: '0.75rem', color: 'var(--text-secondary)' }}>Based on completed tests</span>
              </div>
              <span className="badge badge-info" style={{ fontSize: '0.9rem' }}>{profile.aptitude_score}%</span>
            </div>

            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderBottom: '1px solid var(--border-color)', paddingBottom: '0.5rem' }}>
              <div>
                <strong style={{ display: 'block', fontSize: '0.9rem' }}>Mock AI Interview</strong>
                <span style={{ fontSize: '0.75rem', color: 'var(--text-secondary)' }}>Average interview score</span>
              </div>
              <span className="badge badge-success" style={{ fontSize: '0.9rem' }}>{profile.mock_interview_score}%</span>
            </div>

            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <div>
                <strong style={{ display: 'block', fontSize: '0.9rem' }}>Academic CGPA</strong>
                <span style={{ fontSize: '0.75rem', color: 'var(--text-secondary)' }}>Registered in system</span>
              </div>
              <span className="badge badge-neutral" style={{ fontSize: '0.9rem', color: 'var(--text-primary)' }}>{profile.cgpa.toFixed(2)}</span>
            </div>
          </div>
        </div>

        {/* Trend Line Summary */}
        <div className="card">
          <div className="card-header">
            <h3 className="card-title">Readiness Index Trend</h3>
            <TrendingUp size={16} />
          </div>
          {weeklyReports.length < 2 ? (
            <div style={{ height: '120px', display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'var(--text-secondary)', fontSize: '0.85rem' }}>
              Need more weekly metrics to display trend line.
            </div>
          ) : (
            renderTrendLine()
          )}
        </div>
      </div>

      {/* Quick Actions Grid */}
      <h3 style={{ fontSize: '1.2rem', fontWeight: 700, letterSpacing: '-0.02em', marginBottom: '1rem' }}>Quick Actions</h3>
      <div className="grid grid-3" style={{ marginBottom: '2.5rem' }}>
        <Link to="/drives" className="card" style={{ display: 'flex', gap: '1rem', alignItems: 'center', cursor: 'pointer' }}>
          <div style={{ padding: '0.75rem', backgroundColor: 'var(--accent-muted)', borderRadius: '10px', color: 'var(--text-primary)' }}>
            <Briefcase size={24} />
          </div>
          <div>
            <h4 style={{ fontSize: '0.95rem', fontWeight: 600 }}>Check Eligibility</h4>
            <p style={{ fontSize: '0.8rem', color: 'var(--text-secondary)', marginTop: '2px' }}>Verify matching companies</p>
          </div>
        </Link>

        <Link to="/resume" className="card" style={{ display: 'flex', gap: '1rem', alignItems: 'center', cursor: 'pointer' }}>
          <div style={{ padding: '0.75rem', backgroundColor: 'var(--accent-muted)', borderRadius: '10px', color: 'var(--text-primary)' }}>
            <FileText size={24} />
          </div>
          <div>
            <h4 style={{ fontSize: '0.95rem', fontWeight: 600 }}>Upload Resume</h4>
            <p style={{ fontSize: '0.8rem', color: 'var(--text-secondary)', marginTop: '2px' }}>Analyze ATS compatibility</p>
          </div>
        </Link>

        <Link to="/interviews" className="card" style={{ display: 'flex', gap: '1rem', alignItems: 'center', cursor: 'pointer' }}>
          <div style={{ padding: '0.75rem', backgroundColor: 'var(--accent-muted)', borderRadius: '10px', color: 'var(--text-primary)' }}>
            <MessageSquareCode size={24} />
          </div>
          <div>
            <h4 style={{ fontSize: '0.95rem', fontWeight: 600 }}>Practice Interview</h4>
            <p style={{ fontSize: '0.8rem', color: 'var(--text-secondary)', marginTop: '2px' }}>Simulate HR & Technical rounds</p>
          </div>
        </Link>

        <Link to="/skills" className="card" style={{ display: 'flex', gap: '1rem', alignItems: 'center', cursor: 'pointer' }}>
          <div style={{ padding: '0.75rem', backgroundColor: 'var(--accent-muted)', borderRadius: '10px', color: 'var(--text-primary)' }}>
            <TrendingUp size={24} />
          </div>
          <div>
            <h4 style={{ fontSize: '0.95rem', fontWeight: 600 }}>Learning Roadmap</h4>
            <p style={{ fontSize: '0.8rem', color: 'var(--text-secondary)', marginTop: '2px' }}>Review skill gaps & suggestions</p>
          </div>
        </Link>

        <Link to="/tickets" className="card" style={{ display: 'flex', gap: '1rem', alignItems: 'center', cursor: 'pointer' }}>
          <div style={{ padding: '0.75rem', backgroundColor: 'var(--accent-muted)', borderRadius: '10px', color: 'var(--text-primary)' }}>
            <HelpCircle size={24} />
          </div>
          <div>
            <h4 style={{ fontSize: '0.95rem', fontWeight: 600 }}>Support Tickets</h4>
            <p style={{ fontSize: '0.8rem', color: 'var(--text-secondary)', marginTop: '2px' }}>View escalated query answers</p>
          </div>
        </Link>
      </div>

      {/* Drives & Applications Lists */}
      <div className="grid grid-2" style={{ marginBottom: '2rem' }}>
        {/* Upcoming drives */}
        <div className="card" style={{ display: 'flex', flexDirection: 'column' }}>
          <div className="card-header">
            <h3 className="card-title">Active Placement Drives</h3>
            <Link to="/drives" style={{ fontSize: '0.8rem', textDecoration: 'underline', fontWeight: 500 }}>View all</Link>
          </div>
          
          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem', flex: 1 }}>
            {upcomingDrives.length === 0 ? (
              <div style={{ color: 'var(--text-secondary)', padding: '1rem 0', fontSize: '0.85rem' }}>No active drives visiting soon.</div>
            ) : (
              upcomingDrives.map(drive => (
                <div key={drive.id} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderBottom: '1px solid var(--border-color)', paddingBottom: '0.75rem' }}>
                  <div>
                    <strong style={{ fontSize: '0.9rem', color: 'var(--text-primary)' }}>{drive.company_name}</strong>
                    <div style={{ fontSize: '0.75rem', color: 'var(--text-secondary)', marginTop: '2px' }}>
                      Package: {drive.salary_package} LPA • Min CGPA: {drive.min_cgpa}
                    </div>
                  </div>
                  <div style={{ textAlign: 'right' }}>
                    <span className="badge badge-neutral" style={{ fontSize: '0.7rem' }}>
                      Deadline: {new Date(drive.registration_deadline).toLocaleDateString([], { month: 'short', day: 'numeric' })}
                    </span>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>

        {/* Application status tracker */}
        <div className="card" style={{ display: 'flex', flexDirection: 'column' }}>
          <div className="card-header">
            <h3 className="card-title">My Applied Companies</h3>
            <span style={{ fontSize: '0.8rem', color: 'var(--text-secondary)', fontWeight: 500 }}>Total: {applications.length}</span>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem', flex: 1 }}>
            {applications.length === 0 ? (
              <div style={{ color: 'var(--text-secondary)', padding: '1rem 0', fontSize: '0.85rem' }}>You have not applied to any companies yet.</div>
            ) : (
              applications.map(app => (
                <div key={app.id} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderBottom: '1px solid var(--border-color)', paddingBottom: '0.75rem' }}>
                  <div>
                    <strong style={{ fontSize: '0.9rem', color: 'var(--text-primary)' }}>{app.drive_details?.company_name}</strong>
                    <div style={{ fontSize: '0.75rem', color: 'var(--text-secondary)', marginTop: '2px' }}>
                      Applied on: {new Date(app.applied_at).toLocaleDateString()}
                    </div>
                  </div>
                  <div>
                    <span className={`badge ${
                      app.status === 'Selected' ? 'badge-success' :
                      app.status === 'Rejected' ? 'badge-danger' :
                      app.status === 'Applied' ? 'badge-neutral' : 'badge-warning'
                    }`}>
                      {app.status}
                    </span>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default StudentDashboard;
