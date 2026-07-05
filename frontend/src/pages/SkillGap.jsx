import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { Compass, BookOpen, AlertCircle, CheckCircle2, ChevronRight } from 'lucide-react';

const SkillGap = () => {
  const { token, studentProfile, reloadProfile } = useAuth();
  
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  
  // Selection
  const [targetRole, setTargetRole] = useState(studentProfile?.target_role || 'Software Engineer');

  const fetchRecommendations = async () => {
    try {
      const response = await fetch('/api/ai/recommendations/', {
        headers: { 'Authorization': `Token ${token}` }
      });
      const resData = await response.json();
      if (response.ok) {
        setData(resData);
      } else {
        setError(resData.error || 'Failed to fetch recommendations.');
      }
    } catch (err) {
      setError('Connection error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchRecommendations();
  }, [token]);

  const handleRoleChange = async (e) => {
    const role = e.target.value;
    setTargetRole(role);
    setLoading(true);

    try {
      // First update on backend profile
      const updateResponse = await fetch('/api/student/profile/', {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Token ${token}`
        },
        body: JSON.stringify({ target_role: role })
      });
      
      if (updateResponse.ok) {
        await reloadProfile();
        await fetchRecommendations();
      } else {
        setError('Failed to update target role.');
        setLoading(false);
      }
    } catch (err) {
      setError('Connection error');
      setLoading(false);
    }
  };

  if (loading) {
    return <div style={{ padding: '2rem', textAlign: 'center', color: 'var(--text-secondary)' }}>Analyzing skill gaps...</div>;
  }

  if (error) {
    return <div style={{ padding: '2rem', textAlign: 'center', color: 'var(--danger)' }}>{error}</div>;
  }

  const skillGap = data?.skill_gap || {};
  const currentSkills = skillGap.current_skills || [];
  const missingSkills = skillGap.missing_skills || [];
  const learningRecs = skillGap.learning_recommendations || [];

  return (
    <div style={{ animation: 'slideUp 0.3s cubic-bezier(0.16, 1, 0.3, 1)' }}>
      {/* Header */}
      <div style={{ marginBottom: '2rem' }}>
        <h1 style={{ fontSize: '1.75rem', fontWeight: 800, letterSpacing: '-0.03em' }}>Skill Gap & Roadmap</h1>
        <p style={{ color: 'var(--text-secondary)', fontSize: '0.95rem' }}>Match current profile skills against standard market requirements for target roles</p>
      </div>

      {/* Target selection */}
      <div className="card" style={{ display: 'flex', gap: '1.5rem', flexWrap: 'wrap', alignItems: 'center', marginBottom: '2rem', padding: '1.25rem' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
          <Compass size={20} style={{ color: 'var(--text-secondary)' }} />
          <strong>Select Target Career Role:</strong>
        </div>
        <select 
          value={targetRole} 
          onChange={handleRoleChange} 
          className="form-select" 
          style={{ width: '280px', margin: 0 }}
        >
          <option value="Software Engineer">Software Engineer</option>
          <option value="Full Stack Developer">Full Stack Developer</option>
          <option value="Data Analyst">Data Analyst</option>
          <option value="AI Engineer">AI Engineer</option>
        </select>
      </div>

      <div className="grid grid-2">
        {/* Left Column: Skills Matching lists */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
          {/* Current Skills vs Missing */}
          <div className="card">
            <h3 className="card-title" style={{ marginBottom: '1.25rem' }}>Skill Breakdown</h3>

            <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
              <div>
                <h4 style={{ fontSize: '0.85rem', color: 'var(--text-secondary)', textTransform: 'uppercase', marginBottom: '0.5rem', fontWeight: 600 }}>
                  Current Skills ({currentSkills.length})
                </h4>
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px' }}>
                  {currentSkills.length === 0 ? (
                    <span style={{ fontSize: '0.85rem', color: 'var(--text-secondary)' }}>No skills added. Update profile to add.</span>
                  ) : (
                    currentSkills.map((s, i) => (
                      <span key={i} className="badge badge-success" style={{ fontSize: '0.75rem' }}>
                        {s}
                      </span>
                    ))
                  )}
                </div>
              </div>

              <div>
                <h4 style={{ fontSize: '0.85rem', color: 'var(--text-secondary)', textTransform: 'uppercase', marginBottom: '0.5rem', fontWeight: 600 }}>
                  Missing / Recommended Skills ({missingSkills.length})
                </h4>
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px' }}>
                  {missingSkills.length === 0 ? (
                    <span className="badge badge-success" style={{ fontSize: '0.85rem' }}>No gaps found! Ready for target role.</span>
                  ) : (
                    missingSkills.map((s, i) => (
                      <span key={i} className="badge badge-warning" style={{ fontSize: '0.75rem' }}>
                        {s}
                      </span>
                    ))
                  )}
                </div>
              </div>
            </div>
          </div>

          {/* Placement Drive Match Percentages */}
          <div className="card">
            <h3 className="card-title" style={{ marginBottom: '1rem' }}>Matching Campus Drives</h3>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
              {data?.recommendations?.length === 0 ? (
                <div style={{ fontSize: '0.85rem', color: 'var(--text-secondary)' }}>No visiting drives match requirements.</div>
              ) : (
                data?.recommendations?.map(rec => (
                  <div key={rec.drive_id} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderBottom: '1px solid var(--border-color)', paddingBottom: '0.5rem' }}>
                    <div>
                      <strong style={{ fontSize: '0.9rem' }}>{rec.company_name}</strong>
                      <div style={{ fontSize: '0.75rem', color: 'var(--text-secondary)', marginTop: '2px' }}>
                        Package: {rec.salary_package} LPA • Required: {rec.required_skills}
                      </div>
                    </div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                      <span className={`badge ${rec.match_percentage >= 80 ? 'badge-success' : rec.match_percentage >= 50 ? 'badge-warning' : 'badge-danger'}`} style={{ fontWeight: 700 }}>
                        {rec.match_percentage}% Match
                      </span>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>

        {/* Right Column: Visual checklist Roadmap steps */}
        <div className="card" style={{ display: 'flex', flexDirection: 'column' }}>
          <h3 className="card-title" style={{ marginBottom: '1.25rem', display: 'flex', alignItems: 'center', gap: '8px' }}>
            <BookOpen size={18} />
            <span>Learning Roadmap Schedule</span>
          </h3>

          <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem', flex: 1, justifyContent: 'center' }}>
            {learningRecs.map((rec, i) => (
              <div key={i} className="roadmap-step">
                <h4 style={{ fontSize: '0.95rem', fontWeight: 750, display: 'flex', alignItems: 'center', gap: '6px' }}>
                  <span>Step {i + 1}: Target Prep</span>
                  <ChevronRight size={14} style={{ color: 'var(--text-muted)' }} />
                </h4>
                <p style={{ fontSize: '0.85rem', color: 'var(--text-secondary)', marginTop: '4px' }}>
                  {rec}
                </p>
              </div>
            ))}
            {learningRecs.length === 0 && (
              <div style={{ textAlign: 'center', color: 'var(--text-secondary)' }}>
                <CheckCircle2 size={48} style={{ color: 'var(--success)', strokeWidth: 1, marginBottom: '1rem' }} />
                <p style={{ fontSize: '0.9rem' }}>Roadmap complete! You meet all skill parameters for the {targetRole} target profile.</p>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default SkillGap;
