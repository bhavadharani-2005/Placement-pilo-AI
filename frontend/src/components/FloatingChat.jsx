import React, { useState, useRef, useEffect } from 'react';
import { MessageSquare, X, Send, CornerDownLeft, AlertCircle } from 'lucide-react';
import { useAuth } from '../context/AuthContext';

const FloatingChat = () => {
  const { token, role } = useAuth();
  const [isOpen, setIsOpen] = useState(false);
  const [messages, setMessages] = useState([
    { text: "Hi! I am your AI Placement Assistant. Ask me anything about placement drives, eligibility criteria, interview rounds, salary packages, resume tips, or preparation roadmaps!", isBot: true, source: 'System' }
  ]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const bodyRef = useRef(null);

  // Auto scroll to bottom
  useEffect(() => {
    if (bodyRef.current) {
      bodyRef.current.scrollTop = bodyRef.current.scrollHeight;
    }
  }, [messages, isOpen]);

  // Don't show chatbot for officers to avoid confusion, or keep it as a coordinator FAQ assistant
  if (role === 'officer') return null;

  const handleSend = async (e) => {
    e.preventDefault();
    if (!input.trim() || loading) return;

    const userText = input.trim();
    setInput('');
    setMessages(prev => [...prev, { text: userText, isBot: false }]);
    setLoading(true);

    try {
      const response = await fetch('/api/ai/chat/', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Token ${token}`
        },
        body: JSON.stringify({ question: userText })
      });

      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.error || 'Failed to fetch AI answer');
      }

      setMessages(prev => [...prev, {
        text: data.answer,
        isBot: true,
        source: data.source,
        escalated: data.escalated,
        ticketId: data.ticket_id
      }]);
    } catch (err) {
      setMessages(prev => [...prev, {
        text: "Sorry, I am facing connectivity issues. Please try again or create a ticket manually.",
        isBot: true,
        source: 'Error'
      }]);
    } finally {
      setLoading(false);
    }
  };

  return (
    <>
      {/* Floating Button Trigger */}
      <button onClick={() => setIsOpen(!isOpen)} className="floating-chat-trigger">
        {isOpen ? <X size={24} /> : <MessageSquare size={24} />}
      </button>

      {/* Chat Window Popup */}
      {isOpen && (
        <div className="chat-window">
          <div className="chat-header">
            <div>
              <h3 style={{ fontSize: '1rem', fontWeight: 700 }}>Placement Assistant</h3>
              <p style={{ fontSize: '0.75rem', opacity: 0.8 }}>Powered by Gemini AI</p>
            </div>
            <button onClick={() => setIsOpen(false)} style={{ background: 'none', border: 'none', color: 'white', cursor: 'pointer' }}>
              <X size={18} />
            </button>
          </div>

          <div className="chat-body" ref={bodyRef}>
            {messages.map((msg, index) => (
              <div key={index} className={`chat-message ${msg.isBot ? 'bot' : 'user'}`}>
                <div>{msg.text}</div>
                {msg.isBot && msg.source && (
                  <div className="chat-source-tag">
                    Source: {msg.source}
                  </div>
                )}
                {msg.escalated && (
                  <div style={{
                    marginTop: '0.5rem',
                    fontSize: '0.75rem',
                    backgroundColor: 'rgba(239, 68, 68, 0.1)',
                    border: '1px solid rgba(239, 68, 68, 0.2)',
                    borderRadius: '4px',
                    padding: '4px 8px',
                    display: 'flex',
                    alignItems: 'center',
                    gap: '4px',
                    color: 'var(--danger)'
                  }}>
                    <AlertCircle size={12} />
                    <span>Auto-escalated Ticket #{msg.ticketId} Created</span>
                  </div>
                )}
              </div>
            ))}
            {loading && (
              <div className="chat-message bot">
                <span style={{ fontSize: '0.8rem', color: 'var(--text-secondary)' }}>Thinking...</span>
              </div>
            )}
          </div>

          <form onSubmit={handleSend} className="chat-footer">
            <input
              type="text"
              placeholder="Ask about companies, deadlines, preps..."
              value={input}
              onChange={(e) => setInput(e.target.value)}
              disabled={loading}
              className="form-input"
              style={{ padding: '0.5rem 0.75rem', fontSize: '0.85rem' }}
            />
            <button type="submit" disabled={loading} className="btn btn-primary" style={{ padding: '0.5rem' }}>
              <Send size={16} />
            </button>
          </form>
        </div>
      )}
    </>
  );
};

export default FloatingChat;
