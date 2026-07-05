import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { HelpCircle, AlertCircle, CheckCircle, Send, Search, User } from 'lucide-react';

const Tickets = () => {
  const { token, role } = useAuth();
  
  const [tickets, setTickets] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  
  // Submit ticket (student only)
  const [newQuestion, setNewQuestion] = useState('');
  const [submitLoading, setSubmitLoading] = useState(false);
  const [submitSuccess, setSubmitSuccess] = useState('');

  // Answering ticket (officer only)
  const [activeTicket, setActiveTicket] = useState(null);
  const [ticketAnswer, setTicketAnswer] = useState('');

  const fetchTickets = async () => {
    try {
      const response = await fetch('/api/tickets/', {
        headers: { 'Authorization': `Token ${token}` }
      });
      const data = await response.json();
      if (response.ok) {
        setTickets(data);
      } else {
        setError(data.error || 'Failed to fetch tickets.');
      }
    } catch (err) {
      setError('Connection error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchTickets();
  }, [token]);

  const handleTicketSubmit = async (e) => {
    e.preventDefault();
    if (!newQuestion.trim()) return;

    setSubmitLoading(true);
    setSubmitSuccess('');
    setError('');

    try {
      const response = await fetch('/api/tickets/', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Token ${token}`
        },
        body: JSON.stringify({ question: newQuestion })
      });
      const data = await response.json();
      if (response.ok) {
        setSubmitSuccess('Your ticket has been raised successfully! Placement Officer will review and answer it shortly.');
        setNewQuestion('');
        fetchTickets();
      } else {
        setError(data.error || 'Failed to raise ticket.');
      }
    } catch (err) {
      setError('Network connection error.');
    } finally {
      setSubmitLoading(false);
    }
  };

  const handleAnswerSubmit = async (e) => {
    e.preventDefault();
    if (!ticketAnswer.trim() || !activeTicket) return;

    try {
      const response = await fetch(`/api/tickets/${activeTicket.id}/answer/`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Token ${token}`
        },
        body: JSON.stringify({ answer: ticketAnswer })
      });

      if (response.ok) {
        setActiveTicket(null);
        setTicketAnswer('');
        fetchTickets();
      } else {
        const data = await response.json();
        alert(data.error || 'Failed to update response');
      }
    } catch (err) {
      alert('Network connection error.');
    }
  };

  if (loading) {
    return <div style={{ padding: '2rem', textAlign: 'center', color: 'var(--text-secondary)' }}>Loading support tickets...</div>;
  }

  if (error) {
    return <div style={{ padding: '2rem', textAlign: 'center', color: 'var(--danger)' }}>{error}</div>;
  }

  return (
    <div style={{ animation: 'slideUp 0.3s cubic-bezier(0.16, 1, 0.3, 1)' }}>
      {/* Title */}
      <div style={{ marginBottom: '2rem' }}>
        <h1 style={{ fontSize: '1.75rem', fontWeight: 800, letterSpacing: '-0.03em' }}>Support & Ticket Escalations</h1>
        <p style={{ color: 'var(--text-secondary)', fontSize: '0.95rem' }}>Track questions escalated to coordinators and review answers</p>
      </div>

      <div className="grid grid-2">
        {/* Left column: Raise ticket (for Student) or Answer module preview (for Officer) */}
        <div>
          {role === 'student' ? (
            <div className="card">
              <h3 className="card-title" style={{ marginBottom: '1rem', display: 'flex', alignItems: 'center', gap: '8px' }}>
                <HelpCircle size={18} />
                <span>Raise Ticket to Placement Officer</span>
              </h3>

              {submitSuccess && <div style={{ backgroundColor: 'var(--success-bg)', border: '1px solid rgba(22, 163, 74, 0.2)', color: 'var(--success)', padding: '0.75rem', borderRadius: 'var(--radius-sm)', fontSize: '0.85rem', marginBottom: '1rem' }}>{submitSuccess}</div>}

              <form onSubmit={handleTicketSubmit}>
                <div className="form-group">
                  <label className="form-label">Type Your Question</label>
                  <textarea
                    value={newQuestion}
                    onChange={(e) => setNewQuestion(e.target.value)}
                    placeholder="Enter your specific question about campus drives, registration deadlines, schedule modifications, or eligibility overrides..."
                    className="form-textarea"
                    required
                  ></textarea>
                </div>
                <button type="submit" disabled={submitLoading} className="btn btn-primary" style={{ width: '100%' }}>
                  <Send size={16} />
                  <span>{submitLoading ? 'Raising Ticket...' : 'Escalate to Officer'}</span>
                </button>
              </form>
            </div>
          ) : activeTicket ? (
            <div className="card">
              <h3 className="card-title" style={{ marginBottom: '1rem' }}>Answering Ticket #{activeTicket.id}</h3>
              <div style={{ backgroundColor: 'var(--accent-muted)', padding: '0.75rem 1rem', borderRadius: '4px', marginBottom: '1rem', fontSize: '0.85rem' }}>
                <div><strong>Student:</strong> {activeTicket.student_name}</div>
                <div style={{ marginTop: '4px', fontStyle: 'italic' }}>"{activeTicket.question}"</div>
              </div>
              <form onSubmit={handleAnswerSubmit}>
                <div className="form-group">
                  <label className="form-label">Official Answer</label>
                  <textarea
                    value={ticketAnswer}
                    onChange={(e) => setTicketAnswer(e.target.value)}
                    placeholder="Provide detailed instructions. Answering this ticket syncs it directly into the AI knowledge base automatically!"
                    className="form-textarea"
                    required
                  ></textarea>
                </div>
                <div style={{ display: 'flex', gap: '0.5rem' }}>
                  <button type="button" onClick={() => setActiveTicket(null)} className="btn btn-secondary" style={{ flex: 1 }}>
                    Cancel
                  </button>
                  <button type="submit" className="btn btn-primary" style={{ flex: 1 }}>
                    Save & Sync AI
                  </button>
                </div>
              </form>
            </div>
          ) : (
            <div className="card" style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', minHeight: '260px', color: 'var(--text-secondary)' }}>
              <HelpCircle size={48} style={{ color: 'var(--text-muted)', strokeWidth: 1 }} />
              <p style={{ marginTop: '1rem', fontSize: '0.85rem' }}>Select a pending ticket from the queue list to answer it.</p>
            </div>
          )}
        </div>

        {/* Right column: Tickets List */}
        <div className="card" style={{ display: 'flex', flexDirection: 'column' }}>
          <h3 className="card-title" style={{ marginBottom: '1rem' }}>Tickets History</h3>
          
          <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem', overflowY: 'auto', maxHeight: '420px', flex: 1 }}>
            {tickets.length === 0 ? (
              <div style={{ textAlign: 'center', color: 'var(--text-secondary)', padding: '3rem 0', fontSize: '0.9rem' }}>
                No tickets logged in the system.
              </div>
            ) : (
              tickets.map(ticket => (
                <div key={ticket.id} style={{ borderBottom: '1px solid var(--border-color)', paddingBottom: '1rem' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: '0.5rem' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                      <User size={14} style={{ color: 'var(--text-muted)' }} />
                      <strong style={{ fontSize: '0.85rem' }}>{ticket.student_name}</strong>
                    </div>
                    <span className={`badge ${ticket.status === 'Answered' ? 'badge-success' : 'badge-warning'}`} style={{ fontSize: '0.65rem' }}>
                      {ticket.status}
                    </span>
                  </div>

                  <p style={{ fontSize: '0.9rem', color: 'var(--text-primary)', marginTop: '6px', fontWeight: 500 }}>
                    "{ticket.question}"
                  </p>

                  {ticket.status === 'Answered' ? (
                    <div style={{ fontSize: '0.85rem', color: 'var(--text-secondary)', backgroundColor: 'var(--accent-muted)', padding: '8px 12px', borderRadius: '4px', marginTop: '8px' }}>
                      <strong>A:</strong> {ticket.answer}
                    </div>
                  ) : role === 'officer' ? (
                    <button 
                      onClick={() => { setActiveTicket(ticket); setTicketAnswer(''); }} 
                      className="btn btn-secondary" 
                      style={{ fontSize: '0.75rem', padding: '0.25rem 0.5rem', marginTop: '8px' }}
                    >
                      Answer & Sync AI
                    </button>
                  ) : (
                    <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)', marginTop: '6px', display: 'flex', alignItems: 'center', gap: '4px' }}>
                      <AlertCircle size={12} />
                      <span>Pending placement officer response.</span>
                    </div>
                  )}
                </div>
              ))
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default Tickets;
