import React, { useState, useRef, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { Play, Send, RefreshCw, Terminal, Award, AwardIcon, Compass, Sparkles } from 'lucide-react';

const InterviewSimulator = () => {
  const { token, reloadProfile } = useAuth();
  
  // Selection States
  const [roleType, setRoleType] = useState('Software Engineer');
  const [roundType, setRoundType] = useState('Technical'); // Technical, HR, Managerial
  
  // Simulation Active states
  const [isPlaying, setIsPlaying] = useState(false);
  const [questions, setQuestions] = useState([]);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [chatLog, setChatLog] = useState([]);
  const [currentInput, setCurrentInput] = useState('');
  
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  
  // Evaluation summaries
  const [historyEvaluations, setHistoryEvaluations] = useState([]);
  const [isCompleted, setIsCompleted] = useState(false);

  const terminalBodyRef = useRef(null);

  // Auto scroll terminal
  useEffect(() => {
    if (terminalBodyRef.current) {
      terminalBodyRef.current.scrollTop = terminalBodyRef.current.scrollHeight;
    }
  }, [chatLog, loading]);

  const handleStartSimulation = async () => {
    setLoading(true);
    setError('');
    
    try {
      const response = await fetch('/api/ai/interview-simulator/', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Token ${token}`
        },
        body: JSON.stringify({
          action: 'start',
          type: roundType,
          role: roleType
        })
      });
      const data = await response.json();
      if (response.ok && data.questions) {
        setQuestions(data.questions);
        setCurrentIndex(0);
        setChatLog([
          { type: 'system', text: `INITIALIZING AI INTERVIEW COACH [ROUND: ${roundType.toUpperCase()} | ROLE: ${roleType.toUpperCase()}]` },
          { type: 'system', text: 'Seeding questions from Gemini AI engine...' },
          { type: 'bot', text: `Welcome to your mock interview. I am your interviewer. Here is my first question:\n\n"${data.questions[0]}"` }
        ]);
        setHistoryEvaluations([]);
        setIsPlaying(true);
        setIsCompleted(false);
      } else {
        setError(data.error || 'Failed to start interview.');
      }
    } catch (err) {
      setError('Error connecting to backend simulation API.');
    } finally {
      setLoading(false);
    }
  };

  const handleSendResponse = async (e) => {
    e.preventDefault();
    if (!currentInput.trim() || loading) return;

    const answer = currentInput.trim();
    setCurrentInput('');
    
    // Add student's response to log
    setChatLog(prev => [...prev, { type: 'user', text: answer }]);
    setLoading(true);

    try {
      // Evaluate current answer
      const response = await fetch('/api/ai/interview-simulator/', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Token ${token}`
        },
        body: JSON.stringify({
          action: 'submit',
          question: questions[currentIndex],
          answer: answer,
          type: roundType,
          role: roleType
        })
      });

      const evalData = await response.json();
      if (!response.ok) throw new Error(evalData.error || 'Evaluation failed');

      setHistoryEvaluations(prev => [
        ...prev, 
        { 
          ...evalData, 
          question: questions[currentIndex], 
          answer: answer 
        }
      ]);

      // Print evaluation in terminal
      setChatLog(prev => [
        ...prev, 
        { 
          type: 'evaluation', 
          text: `[EVALUATION - CONFIDENCE: ${evalData.confidence_score}% | TECH: ${evalData.technical_score}% | COMM: ${evalData.communication_score}%]\nFeedback: ${evalData.feedback}` 
        }
      ]);

      // Move to next question or complete
      const nextIndex = currentIndex + 1;
      if (nextIndex < questions.length) {
        setCurrentIndex(nextIndex);
        setTimeout(() => {
          setChatLog(prev => [
            ...prev,
            { type: 'bot', text: `Next Question:\n\n"${questions[nextIndex]}"` }
          ]);
        }, 1000);
      } else {
        // Completed all rounds
        setTimeout(() => {
          setIsCompleted(true);
          setIsPlaying(false);
          reloadProfile(); // Update dashboard readiness scores
        }, 1200);
      }
    } catch (err) {
      setChatLog(prev => [...prev, { type: 'system', text: `ERROR: ${err.message}` }]);
    } finally {
      setLoading(false);
    }
  };

  const handleReset = () => {
    setIsPlaying(false);
    setIsCompleted(false);
    setChatLog([]);
    setQuestions([]);
    setHistoryEvaluations([]);
    setError('');
  };

  // Compile overall reports
  const compileFinalReport = () => {
    if (historyEvaluations.length === 0) return { confidence: 0, technical: 0, communication: 0, overall: 0 };
    const len = historyEvaluations.length;
    
    const confidence = Math.round(historyEvaluations.reduce((acc, e) => acc + e.confidence_score, 0) / len);
    const technical = Math.round(historyEvaluations.reduce((acc, e) => acc + e.technical_score, 0) / len);
    const communication = Math.round(historyEvaluations.reduce((acc, e) => acc + e.communication_score, 0) / len);
    const overall = Math.round((confidence + technical + communication) / 3);

    return { confidence, technical, communication, overall };
  };

  const finalReport = compileFinalReport();

  return (
    <div style={{ animation: 'slideUp 0.3s cubic-bezier(0.16, 1, 0.3, 1)' }}>
      {/* Title */}
      <div style={{ marginBottom: '2rem' }}>
        <h1 style={{ fontSize: '1.75rem', fontWeight: 800, letterSpacing: '-0.03em' }}>AI Interview Coach</h1>
        <p style={{ color: 'var(--text-secondary)', fontSize: '0.95rem' }}>Practice customized role-specific HR, technical, and managerial interviews</p>
      </div>

      {!isPlaying && !isCompleted ? (
        /* Configuration Screen */
        <div className="card" style={{ maxWidth: '600px', margin: '0 auto' }}>
          <h3 className="card-title" style={{ marginBottom: '1.25rem', display: 'flex', alignItems: 'center', gap: '8px' }}>
            <Terminal size={18} />
            <span>Configure Mock Session</span>
          </h3>

          <div className="form-group">
            <label className="form-label">Target Role</label>
            <select value={roleType} onChange={(e) => setRoleType(e.target.value)} className="form-select">
              <option value="Software Engineer">Software Engineer</option>
              <option value="Full Stack Developer">Full Stack Developer</option>
              <option value="Data Analyst">Data Analyst</option>
              <option value="AI Engineer">AI Engineer</option>
            </select>
          </div>

          <div className="form-group" style={{ marginBottom: '2rem' }}>
            <label className="form-label">Interview Round Type</label>
            <div style={{ display: 'flex', gap: '0.5rem' }}>
              {['Technical', 'HR', 'Managerial'].map((round) => (
                <button
                  key={round}
                  type="button"
                  onClick={() => setRoundType(round)}
                  className={`btn ${roundType === round ? 'btn-primary' : 'btn-secondary'}`}
                  style={{ flex: 1 }}
                >
                  {round} Round
                </button>
              ))}
            </div>
          </div>

          {error && <div style={{ color: 'var(--danger)', fontSize: '0.85rem', margin: '0.5rem 0 1rem 0', textAlign: 'center' }}>{error}</div>}

          <button onClick={handleStartSimulation} disabled={loading} className="btn btn-primary" style={{ width: '100%', padding: '0.75rem' }}>
            <Play size={16} />
            <span>{loading ? 'Initializing Engine...' : 'Begin Mock Interview'}</span>
          </button>
        </div>
      ) : isPlaying ? (
        /* Terminal Simulation Screen */
        <div style={{ maxWidth: '800px', margin: '0 auto' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem' }}>
            <div style={{ fontSize: '0.9rem', color: 'var(--text-secondary)' }}>
              Question <strong style={{ color: 'var(--text-primary)' }}>{currentIndex + 1}</strong> of {questions.length}
            </div>
            <button onClick={handleReset} className="btn btn-secondary" style={{ fontSize: '0.8rem', padding: '0.25rem 0.5rem' }}>
              Abort Session
            </button>
          </div>

          <div className="interview-terminal">
            <div className="terminal-header">
              <div className="terminal-dot red"></div>
              <div className="terminal-dot yellow"></div>
              <div className="terminal-dot green"></div>
              <span className="terminal-title">placementpilot_ai_coach.exe</span>
            </div>

            <div className="terminal-body" ref={terminalBodyRef}>
              {chatLog.map((log, index) => {
                if (log.type === 'system') {
                  return (
                    <div key={index} className="terminal-line" style={{ color: '#71717a', fontSize: '0.8rem' }}>
                      &gt;&gt; {log.text}
                    </div>
                  );
                }
                if (log.type === 'evaluation') {
                  return (
                    <div key={index} className="terminal-line" style={{ color: '#eab308', fontSize: '0.85rem', backgroundColor: '#18181b', padding: '8px', borderRadius: '4px', borderLeft: '3px solid #eab308' }}>
                      {log.text}
                    </div>
                  );
                }
                if (log.type === 'bot') {
                  return (
                    <div key={index} className="terminal-line terminal-bot-q">
                      <strong>AI Interviewer:</strong> {log.text}
                    </div>
                  );
                }
                return (
                  <div key={index} className="terminal-line terminal-user-a">
                    <strong>Student Response:</strong> {log.text}
                  </div>
                );
              })}
              {loading && (
                <div className="terminal-line" style={{ color: '#10b981' }}>
                  Evaluating response and syncing models...
                </div>
              )}
            </div>

            <form onSubmit={handleSendResponse} className="terminal-input-container">
              <span className="terminal-prompt">$</span>
              <input
                type="text"
                placeholder="Type your verbal response and press enter to submit..."
                value={currentInput}
                onChange={(e) => setCurrentInput(e.target.value)}
                disabled={loading}
                className="terminal-input"
                autoFocus
              />
              <button type="submit" disabled={loading} className="btn-icon" style={{ borderColor: '#27272a', color: '#10b981' }}>
                <Send size={14} />
              </button>
            </form>
          </div>
        </div>
      ) : (
        /* Completed Summary Dashboard Screen */
        <div className="card" style={{ maxWidth: '680px', margin: '0 auto', animation: 'scaleIn 0.3s ease' }}>
          <div style={{ textAlign: 'center', marginBottom: '2rem' }}>
            <div style={{ display: 'inline-flex', padding: '1rem', backgroundColor: 'var(--success-bg)', borderRadius: '50%', color: 'var(--success)', marginBottom: '1rem' }}>
              <Award size={48} />
            </div>
            <h2 style={{ fontSize: '1.5rem', fontWeight: 800 }}>Interview Completed</h2>
            <p style={{ color: 'var(--text-secondary)', marginTop: '0.25rem' }}>AI evaluation profile generated successfully</p>
          </div>

          {/* Scores Overview */}
          <div className="grid grid-3" style={{ marginBottom: '2rem' }}>
            <div className="card" style={{ textAlign: 'center', padding: '1rem' }}>
              <div style={{ fontSize: '0.8rem', color: 'var(--text-secondary)' }}>Technical Score</div>
              <div style={{ fontSize: '2rem', fontWeight: 800, marginTop: '0.25rem', color: 'var(--info)' }}>{finalReport.technical}%</div>
            </div>
            
            <div className="card" style={{ textAlign: 'center', padding: '1rem' }}>
              <div style={{ fontSize: '0.8rem', color: 'var(--text-secondary)' }}>Communication</div>
              <div style={{ fontSize: '2rem', fontWeight: 800, marginTop: '0.25rem', color: 'var(--success)' }}>{finalReport.communication}%</div>
            </div>

            <div className="card" style={{ textAlign: 'center', padding: '1rem' }}>
              <div style={{ fontSize: '0.8rem', color: 'var(--text-secondary)' }}>Confidence Score</div>
              <div style={{ fontSize: '2rem', fontWeight: 800, marginTop: '0.25rem', color: 'var(--warning)' }}>{finalReport.confidence}%</div>
            </div>
          </div>

          <div style={{ marginBottom: '2rem' }}>
            <h3 style={{ fontSize: '1.1rem', fontWeight: 700, marginBottom: '1rem', letterSpacing: '-0.02em' }}>Question-by-Question Performance & Feedback</h3>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
              {historyEvaluations.map((ev, i) => (
                <div key={i} className="card" style={{ padding: '1.25rem', display: 'flex', flexDirection: 'column', gap: '0.75rem', backgroundColor: 'var(--bg-secondary)', border: '1px solid var(--border-color)' }}>
                  {/* Question and Scores */}
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: '0.5rem' }}>
                    <span style={{ fontSize: '0.9rem', fontWeight: 700, color: 'var(--text-primary)', flex: 1 }}>
                      Q{i + 1}: {ev.question || `Question ${i + 1}`}
                    </span>
                    <div style={{ display: 'flex', gap: '0.4rem', flexWrap: 'wrap' }}>
                      <span className="badge badge-info" style={{ fontSize: '0.7rem' }}>Tech: {ev.technical_score}%</span>
                      <span className="badge badge-success" style={{ fontSize: '0.7rem' }}>Comm: {ev.communication_score}%</span>
                      <span className="badge badge-warning" style={{ fontSize: '0.7rem' }}>Confidence: {ev.confidence_score}%</span>
                    </div>
                  </div>

                  {/* Student Answer */}
                  {ev.answer && (
                    <div style={{ fontSize: '0.85rem', padding: '0.75rem', backgroundColor: 'var(--bg-surface)', borderLeft: '3px solid var(--text-muted)', borderRadius: 'var(--radius-sm)', color: 'var(--text-secondary)' }}>
                      <strong>Your Answer:</strong> "{ev.answer}"
                    </div>
                  )}

                  {/* AI Feedback */}
                  {ev.feedback && (
                    <div style={{ fontSize: '0.85rem', color: 'var(--text-primary)', lineHeight: '1.4' }}>
                      <strong>Feedback:</strong> {ev.feedback}
                    </div>
                  )}

                  {/* Suggestions List */}
                  {ev.suggestions && ev.suggestions.length > 0 && (
                    <div style={{ fontSize: '0.8rem', color: 'var(--text-secondary)', borderTop: '1px solid var(--border-color)', paddingTop: '0.5rem' }}>
                      <strong>Suggestions for Improvement:</strong>
                      <ul style={{ paddingLeft: '1.25rem', marginTop: '4px', listStyleType: 'disc', display: 'flex', flexDirection: 'column', gap: '2px' }}>
                        {ev.suggestions.map((s, idx) => (
                          <li key={idx}>{s}</li>
                        ))}
                      </ul>
                    </div>
                  )}
                </div>
              ))}
            </div>
          </div>

          <div style={{ display: 'flex', gap: '1rem' }}>
            <button onClick={handleReset} className="btn btn-secondary" style={{ flex: 1 }}>
              Back to Start
            </button>
            <button onClick={handleStartSimulation} className="btn btn-primary" style={{ flex: 1 }}>
              <RefreshCw size={16} />
              <span>Retry Session</span>
            </button>
          </div>
        </div>
      )}
    </div>
  );
};

export default InterviewSimulator;
