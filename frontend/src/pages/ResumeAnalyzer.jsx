import React, { useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { FileText, Sparkles, AlertCircle, CheckCircle2, TrendingUp, HelpCircle } from 'lucide-react';

const ResumeAnalyzer = () => {
  const { token, studentProfile, reloadProfile } = useAuth();
  
  const [resumeText, setResumeText] = useState(studentProfile?.resume_text || '');
  const [analysis, setAnalysis] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleAnalyze = async (e) => {
    e.preventDefault();
    if (!resumeText.trim()) {
      setError('Please paste your resume content.');
      return;
    }

    setError('');
    setLoading(true);

    try {
      const response = await fetch('/api/ai/resume-analyzer/', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Token ${token}`
        },
        body: JSON.stringify({ resume_text: resumeText })
      });

      const data = await response.json();
      if (response.ok) {
        setAnalysis(data);
        reloadProfile(); // Sync readiness score
      } else {
        setError(data.error || 'Failed to analyze resume.');
      }
    } catch (err) {
      setError('Network connection error. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div style={{ animation: 'slideUp 0.3s cubic-bezier(0.16, 1, 0.3, 1)' }}>
      {/* Header */}
      <div style={{ marginBottom: '2rem' }}>
        <h1 style={{ fontSize: '1.75rem', fontWeight: 800, letterSpacing: '-0.03em' }}>AI Resume Analyzer</h1>
        <p style={{ color: 'var(--text-secondary)', fontSize: '0.95rem' }}>Audit your resume for ATS scanners, check grammar, and optimize project descriptions</p>
      </div>

      <div className="grid grid-2">
        {/* Paste Area Card */}
        <div className="card" style={{ display: 'flex', flexDirection: 'column' }}>
          <h3 className="card-title" style={{ marginBottom: '1rem', display: 'flex', alignItems: 'center', gap: '8px' }}>
            <FileText size={18} />
            <span>Resume Content Inputs</span>
          </h3>

          <form onSubmit={handleAnalyze} style={{ display: 'flex', flexDirection: 'column', flex: 1 }}>
            <div className="form-group" style={{ flex: 1, display: 'flex', flexDirection: 'column' }}>
              <label className="form-label" style={{ display: 'flex', justifyContent: 'space-between' }}>
                <span>Paste Resume Text</span>
                <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>Paste full text content from PDF/Word</span>
              </label>
              <textarea
                value={resumeText}
                onChange={(e) => setResumeText(e.target.value)}
                placeholder="e.g.&#10;JOHN DOE - CS STUDENT&#10;Email: johndoe@college.edu&#10;&#10;TECHNICAL SKILLS:&#10;Java, SQL, React, Git&#10;&#10;PROJECTS:&#10;1. E-Commerce portal..."
                className="form-textarea"
                style={{ flex: 1, minHeight: '300px', fontFamily: 'monospace', fontSize: '0.85rem' }}
                required
              ></textarea>
            </div>

            {error && <div style={{ color: 'var(--danger)', fontSize: '0.85rem', margin: '0.5rem 0' }}>{error}</div>}

            <button type="submit" disabled={loading} className="btn btn-primary" style={{ width: '100%', padding: '0.75rem', marginTop: '1rem' }}>
              <Sparkles size={16} />
              <span>{loading ? 'Evaluating Resume Content...' : 'Run ATS Audit'}</span>
            </button>
          </form>
        </div>

        {/* Results Area */}
        <div className="card" style={{ display: 'flex', flexDirection: 'column' }}>
          <h3 className="card-title" style={{ marginBottom: '1.25rem', display: 'flex', alignItems: 'center', gap: '8px' }}>
            <TrendingUp size={18} />
            <span>Audit Findings</span>
          </h3>

          {!analysis ? (
            <div style={{ flex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', color: 'var(--text-secondary)', minHeight: '300px' }}>
              <FileText size={48} style={{ strokeWidth: 1, marginBottom: '1rem', color: 'var(--text-muted)' }} />
              <p style={{ fontSize: '0.9rem' }}>Submit your resume text to generate compatibility reports.</p>
            </div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem', animation: 'scaleIn 0.3s ease' }}>
              {/* Overall Scores Grid */}
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
                <div style={{ border: '1px solid var(--border-color)', padding: '1rem', borderRadius: 'var(--radius-sm)', textAlign: 'center' }}>
                  <div style={{ fontSize: '0.75rem', color: 'var(--text-secondary)', fontWeight: 600 }}>ATS Compatibility</div>
                  <div style={{ fontSize: '2.25rem', fontWeight: 800, color: 'var(--accent)', marginTop: '0.25rem' }}>{analysis.ats_score}%</div>
                </div>

                <div style={{ border: '1px solid var(--border-color)', padding: '1rem', borderRadius: 'var(--radius-sm)', textAlign: 'center' }}>
                  <div style={{ fontSize: '0.75rem', color: 'var(--text-secondary)', fontWeight: 600 }}>Grammar / Structure</div>
                  <div style={{ fontSize: '2.25rem', fontWeight: 800, color: 'var(--success)', marginTop: '0.25rem' }}>{analysis.grammar_score}%</div>
                </div>
              </div>

              {/* Identified Skills Tag list */}
              <div>
                <h4 style={{ fontSize: '0.9rem', fontWeight: 700, marginBottom: '0.5rem' }}>Identified Skills Tags</h4>
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px' }}>
                  {analysis.identified_skills?.map((skill, index) => (
                    <span key={index} className="badge badge-neutral" style={{ fontSize: '0.75rem', fontWeight: 600, color: 'var(--text-primary)' }}>
                      {skill}
                    </span>
                  ))}
                </div>
              </div>

              {/* Suggestions */}
              <div>
                <h4 style={{ fontSize: '0.9rem', fontWeight: 700, marginBottom: '0.5rem' }}>Improvement Suggestions</h4>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
                  {analysis.suggestions?.map((suggestion, index) => (
                    <div key={index} style={{
                      display: 'flex', 
                      gap: '8px', 
                      alignItems: 'flex-start',
                      fontSize: '0.85rem',
                      color: 'var(--text-secondary)',
                      borderBottom: '1px solid var(--border-color)',
                      paddingBottom: '0.5rem'
                    }}>
                      <AlertCircle size={14} style={{ color: 'var(--danger)', marginTop: '2px', flexShrink: 0 }} />
                      <span>{suggestion}</span>
                    </div>
                  ))}
                </div>
              </div>

              <div style={{
                marginTop: 'auto',
                backgroundColor: 'var(--success-bg)',
                color: 'var(--success)',
                border: '1px solid rgba(22, 163, 74, 0.2)',
                borderRadius: 'var(--radius-sm)',
                padding: '0.75rem 1rem',
                fontSize: '0.85rem',
                display: 'flex',
                alignItems: 'center',
                gap: '8px'
              }}>
                <CheckCircle2 size={16} />
                <span>Model Sync Complete. Readiness score updated in profile dashboard.</span>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default ResumeAnalyzer;
