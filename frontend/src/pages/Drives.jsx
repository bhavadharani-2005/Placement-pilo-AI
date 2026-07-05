import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { Briefcase, Calendar, Award, FileText, CheckCircle2, AlertTriangle, Plus, X } from 'lucide-react';

const Drives = () => {
  const { token, role, studentProfile } = useAuth();
  
  const [drives, setDrives] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  
  // Apply state
  const [appliedIds, setAppliedIds] = useState(new Set());
  
  // Selected Drive details modal
  const [selectedDrive, setSelectedDrive] = useState(null);
  
  // Add Drive modal (officer only)
  const [showAddModal, setShowAddModal] = useState(false);
  const [companyName, setCompanyName] = useState('');
  const [minCgpa, setMinCgpa] = useState('');
  const [eligibleBranches, setEligibleBranches] = useState('');
  const [requiredSkills, setRequiredSkills] = useState('');
  const [salaryPackage, setSalaryPackage] = useState('');
  const [jobDescription, setJobDescription] = useState('');
  const [registrationDeadline, setRegistrationDeadline] = useState('');
  const [interviewSchedule, setInterviewSchedule] = useState('');

  const fetchDrives = async () => {
    try {
      const response = await fetch('/api/drives/', {
        headers: { 'Authorization': `Token ${token}` }
      });
      const data = await response.json();
      if (response.ok) {
        setDrives(data);
      } else {
        setError(data.error || 'Failed to fetch drives.');
      }
    } catch (err) {
      setError('Connection error. Please try again.');
    }
  };

  const fetchApplications = async () => {
    if (role !== 'student') return;
    try {
      const response = await fetch('/api/applications/', {
        headers: { 'Authorization': `Token ${token}` }
      });
      const data = await response.json();
      if (response.ok) {
        const ids = new Set(data.map(app => app.drive));
        setAppliedIds(ids);
      }
    } catch (err) {
      console.error(err);
    }
  };

  useEffect(() => {
    const loadData = async () => {
      setLoading(true);
      await Promise.all([fetchDrives(), fetchApplications()]);
      setLoading(false);
    };
    loadData();
  }, [token]);

  const handleApply = async (driveId) => {
    try {
      const response = await fetch('/api/applications/', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Token ${token}`
        },
        body: JSON.stringify({ drive: driveId })
      });
      const data = await response.json();
      if (response.ok) {
        setAppliedIds(prev => new Set([...prev, driveId]));
        alert('Applied successfully!');
        if (selectedDrive) setSelectedDrive(null);
      } else {
        alert(data.error || 'Failed to apply.');
      }
    } catch (err) {
      alert('Network error. Please try again.');
    }
  };

  const handleCreateDriveSubmit = async (e) => {
    e.preventDefault();
    try {
      const response = await fetch('/api/drives/', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Token ${token}`
        },
        body: JSON.stringify({
          company_name: companyName,
          min_cgpa: minCgpa,
          eligible_branches: eligibleBranches,
          required_skills: requiredSkills,
          salary_package: salaryPackage,
          job_description: jobDescription,
          registration_deadline: registrationDeadline,
          interview_schedule: interviewSchedule
        })
      });

      if (response.ok) {
        setShowAddModal(false);
        setCompanyName('');
        setMinCgpa('');
        setEligibleBranches('');
        setRequiredSkills('');
        setSalaryPackage('');
        setJobDescription('');
        setRegistrationDeadline('');
        setInterviewSchedule('');
        fetchDrives();
      } else {
        const data = await response.json();
        alert(data.error || 'Failed to publish drive.');
      }
    } catch (err) {
      alert('Connection error');
    }
  };

  const checkEligibility = (drive) => {
    if (role !== 'student' || !studentProfile) return { eligible: true };
    
    const branches = drive.eligible_branches.split(',').map(b => b.trim().toLowerCase());
    const studentBranch = studentProfile.branch.toLowerCase();
    
    const branchMatch = branches.length === 0 || drive.eligible_branches.trim() === "" || branches.includes(studentBranch);
    const cgpaMatch = studentProfile.cgpa >= drive.min_cgpa;
    
    return {
      eligible: branchMatch && cgpaMatch,
      branchMatch,
      cgpaMatch
    };
  };

  if (loading) {
    return <div style={{ padding: '2rem', textAlign: 'center', color: 'var(--text-secondary)' }}>Loading drives...</div>;
  }

  if (error) {
    return <div style={{ padding: '2rem', textAlign: 'center', color: 'var(--danger)' }}>{error}</div>;
  }

  return (
    <div style={{ animation: 'slideUp 0.3s cubic-bezier(0.16, 1, 0.3, 1)' }}>
      {/* Page Header */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '2rem' }}>
        <div>
          <h1 style={{ fontSize: '1.75rem', fontWeight: 800, letterSpacing: '-0.03em' }}>Placement Drives</h1>
          <p style={{ color: 'var(--text-secondary)', fontSize: '0.95rem' }}>Active and upcoming campus recruitment drives</p>
        </div>
        {role === 'officer' && (
          <button onClick={() => setShowAddModal(true)} className="btn btn-primary" style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
            <Plus size={16} />
            <span>Publish New Drive</span>
          </button>
        )}
      </div>

      {/* Drives Grid */}
      <div className="grid grid-3">
        {drives.map(drive => {
          const { eligible, branchMatch, cgpaMatch } = checkEligibility(drive);
          const hasApplied = appliedIds.has(drive.id);
          const deadlineDate = new Date(drive.registration_deadline);
          const isExpired = deadlineDate < new Date();

          return (
            <div key={drive.id} className="card" style={{ display: 'flex', flexDirection: 'column', opacity: isExpired ? 0.7 : 1 }}>
              <div className="card-header" style={{ alignItems: 'flex-start' }}>
                <div>
                  <h3 className="card-title" style={{ fontSize: '1.15rem' }}>{drive.company_name}</h3>
                  <span className="badge badge-neutral" style={{ marginTop: '4px', fontSize: '0.75rem' }}>
                    {drive.salary_package} LPA
                  </span>
                </div>
                <Briefcase size={20} style={{ color: 'var(--text-secondary)' }} />
              </div>

              <div style={{ margin: '1rem 0', flex: 1, display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
                <div style={{ fontSize: '0.85rem', color: 'var(--text-secondary)' }}>
                  <strong>Min CGPA:</strong> {drive.min_cgpa}
                </div>
                <div style={{ fontSize: '0.85rem', color: 'var(--text-secondary)' }}>
                  <strong>Eligible Branches:</strong> {drive.eligible_branches || 'All Branches'}
                </div>
                <div style={{ fontSize: '0.85rem', color: 'var(--text-secondary)' }}>
                  <strong>Skills Needed:</strong> <span style={{ fontFamily: 'monospace' }}>{drive.required_skills}</span>
                </div>
                <div style={{ fontSize: '0.85rem', color: 'var(--text-secondary)', display: 'flex', alignItems: 'center', gap: '4px', marginTop: '4px' }}>
                  <Calendar size={14} />
                  <span>Deadline: {deadlineDate.toLocaleDateString()}</span>
                </div>
              </div>

              {/* Status Badges for student */}
              {role === 'student' && (
                <div style={{ marginBottom: '1rem' }}>
                  {hasApplied ? (
                    <div style={{ display: 'flex', alignItems: 'center', gap: '4px', color: 'var(--success)', fontSize: '0.8rem', fontWeight: 600 }}>
                      <CheckCircle2 size={16} />
                      <span>Registered for Drive</span>
                    </div>
                  ) : isExpired ? (
                    <div style={{ display: 'flex', alignItems: 'center', gap: '4px', color: 'var(--danger)', fontSize: '0.8rem', fontWeight: 600 }}>
                      <AlertTriangle size={16} />
                      <span>Registration Closed</span>
                    </div>
                  ) : !eligible ? (
                    <div style={{ display: 'flex', alignItems: 'center', gap: '4px', color: 'var(--danger)', fontSize: '0.8rem', fontWeight: 600 }}>
                      <AlertTriangle size={16} />
                      <span>Ineligible ({!cgpaMatch ? 'CGPA low' : 'Branch mismatch'})</span>
                    </div>
                  ) : (
                    <div style={{ display: 'flex', alignItems: 'center', gap: '4px', color: 'var(--success)', fontSize: '0.8rem', fontWeight: 600 }}>
                      <CheckCircle2 size={16} />
                      <span>Eligible to Register</span>
                    </div>
                  )}
                </div>
              )}

              <div style={{ display: 'flex', gap: '0.5rem', marginTop: 'auto' }}>
                <button onClick={() => setSelectedDrive(drive)} className="btn btn-secondary" style={{ flex: 1, padding: '0.5rem' }}>
                  Details
                </button>
                {role === 'student' && eligible && !hasApplied && !isExpired && (
                  <button onClick={() => handleApply(drive.id)} className="btn btn-primary" style={{ flex: 1, padding: '0.5rem' }}>
                    Apply
                  </button>
                )}
              </div>
            </div>
          );
        })}
      </div>

      {/* Drive Detail Modal */}
      {selectedDrive && (
        <div className="modal-overlay">
          <div className="modal-content">
            <div className="modal-header">
              <h3 className="modal-title">{selectedDrive.company_name} - Drive Details</h3>
              <button onClick={() => setSelectedDrive(null)} className="btn-icon" style={{ border: 'none' }}>×</button>
            </div>
            <div className="modal-body">
              <div style={{ marginBottom: '1.25rem' }}>
                <h4 style={{ fontSize: '0.9rem', color: 'var(--text-secondary)', textTransform: 'uppercase', letterSpacing: '0.05em' }}>Compensation Package</h4>
                <p style={{ fontSize: '1.5rem', fontWeight: 800, color: 'var(--text-primary)' }}>{selectedDrive.salary_package} LPA</p>
              </div>

              <div style={{ marginBottom: '1.25rem' }}>
                <h4 style={{ fontSize: '0.9rem', color: 'var(--text-secondary)', textTransform: 'uppercase', letterSpacing: '0.05em', marginBottom: '0.25rem' }}>Job Description</h4>
                <p style={{ fontSize: '0.95rem', color: 'var(--text-primary)', whiteSpace: 'pre-wrap' }}>{selectedDrive.job_description}</p>
              </div>

              <div style={{ marginBottom: '1.25rem' }}>
                <h4 style={{ fontSize: '0.9rem', color: 'var(--text-secondary)', textTransform: 'uppercase', letterSpacing: '0.05em', marginBottom: '0.25rem' }}>Interview Rounds & Schedule</h4>
                <p style={{ fontSize: '0.95rem', color: 'var(--text-primary)', whiteSpace: 'pre-wrap', backgroundColor: 'var(--accent-muted)', padding: '10px', borderRadius: '4px', fontStyle: 'italic' }}>
                  {selectedDrive.interview_schedule || 'Schedule will be announced shortly.'}
                </p>
              </div>

              <div style={{ borderTop: '1px solid var(--border-color)', paddingTop: '1rem', display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
                <div>
                  <h4 style={{ fontSize: '0.8rem', color: 'var(--text-secondary)', textTransform: 'uppercase' }}>Min CGPA Cutoff</h4>
                  <p style={{ fontWeight: 600 }}>{selectedDrive.min_cgpa}</p>
                </div>
                <div>
                  <h4 style={{ fontSize: '0.8rem', color: 'var(--text-secondary)', textTransform: 'uppercase' }}>Target Branches</h4>
                  <p style={{ fontWeight: 600 }}>{selectedDrive.eligible_branches || 'Open to all'}</p>
                </div>
              </div>
            </div>
            <div className="modal-footer">
              <button onClick={() => setSelectedDrive(null)} className="btn btn-secondary">Close</button>
              {role === 'student' && checkEligibility(selectedDrive).eligible && !appliedIds.has(selectedDrive.id) && (
                <button onClick={() => handleApply(selectedDrive.id)} className="btn btn-primary">
                  Apply Now
                </button>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Add Drive Modal (Officer Only) */}
      {showAddModal && (
        <div className="modal-overlay">
          <div className="modal-content">
            <div className="modal-header">
              <h3 className="modal-title">Publish Campus Drive</h3>
              <button onClick={() => setShowAddModal(false)} className="btn-icon" style={{ border: 'none' }}>×</button>
            </div>
            <form onSubmit={handleCreateDriveSubmit}>
              <div className="modal-body" style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.75rem' }}>
                <div className="form-group">
                  <label className="form-label">Company Name</label>
                  <input type="text" value={companyName} onChange={(e) => setCompanyName(e.target.value)} required placeholder="e.g. Amazon" className="form-input" />
                </div>
                <div className="form-group">
                  <label className="form-label">Salary Package (LPA)</label>
                  <input type="number" step="0.1" value={salaryPackage} onChange={(e) => setSalaryPackage(e.target.value)} required placeholder="e.g. 12.5" className="form-input" />
                </div>
                <div className="form-group">
                  <label className="form-label">Minimum CGPA Cutoff</label>
                  <input type="number" step="0.1" min="0" max="10" value={minCgpa} onChange={(e) => setMinCgpa(e.target.value)} required placeholder="e.g. 7.5" className="form-input" />
                </div>
                <div className="form-group">
                  <label className="form-label">Registration Deadline</label>
                  <input type="datetime-local" value={registrationDeadline} onChange={(e) => setRegistrationDeadline(e.target.value)} required className="form-input" />
                </div>
                <div className="form-group" style={{ gridColumn: 'span 2' }}>
                  <label className="form-label">Eligible Branches (Comma-separated, leave blank for all)</label>
                  <input type="text" value={eligibleBranches} onChange={(e) => setEligibleBranches(e.target.value)} placeholder="e.g. Computer Science, Information Technology" className="form-input" />
                </div>
                <div className="form-group" style={{ gridColumn: 'span 2' }}>
                  <label className="form-label">Required Skills (Comma-separated)</label>
                  <input type="text" value={requiredSkills} onChange={(e) => setRequiredSkills(e.target.value)} placeholder="e.g. React, SQL, Java" className="form-input" />
                </div>
                <div className="form-group" style={{ gridColumn: 'span 2' }}>
                  <label className="form-label">Job Description</label>
                  <textarea value={jobDescription} onChange={(e) => setJobDescription(e.target.value)} required placeholder="Roles, responsibilities..." className="form-textarea"></textarea>
                </div>
                <div className="form-group" style={{ gridColumn: 'span 2' }}>
                  <label className="form-label">Interview Rounds Schedule</label>
                  <textarea value={interviewSchedule} onChange={(e) => setInterviewSchedule(e.target.value)} placeholder="e.g. Round 1: Online Quiz, Round 2: Technical interview" className="form-textarea"></textarea>
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" onClick={() => setShowAddModal(false)} className="btn btn-secondary">Cancel</button>
                <button type="submit" className="btn btn-primary">Publish Drive</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default Drives;
