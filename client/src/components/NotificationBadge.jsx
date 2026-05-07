import React, { useState, useEffect, useRef } from 'react';
import { format, isWithinInterval, addHours } from 'date-fns';
import { Avatar } from './TeamPanel.jsx';

const DISMISSED_KEY = 'chore_dismissed_ids';

function getDismissed() {
  try { return new Set(JSON.parse(sessionStorage.getItem(DISMISSED_KEY) || '[]')); }
  catch { return new Set(); }
}

function saveDismissed(set) {
  sessionStorage.setItem(DISMISSED_KEY, JSON.stringify([...set]));
}

export default function NotificationBadge({ events }) {
  const [open, setOpen] = useState(false);
  const [dismissed, setDismissed] = useState(getDismissed);
  const ref = useRef(null);

  const now = new Date();
  const soon = addHours(now, 2);

  const upcoming = events.filter(e => {
    const s = new Date(e.start);
    return isWithinInterval(s, { start: now, end: soon }) && !dismissed.has(e.id);
  });

  function dismiss(id) {
    const next = new Set(dismissed);
    next.add(id);
    setDismissed(next);
    saveDismissed(next);
  }

  function dismissAll() {
    const next = new Set(dismissed);
    upcoming.forEach(e => next.add(e.id));
    setDismissed(next);
    saveDismissed(next);
    setOpen(false);
  }

  // Close on outside click
  useEffect(() => {
    function handler(e) {
      if (ref.current && !ref.current.contains(e.target)) setOpen(false);
    }
    document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, []);

  return (
    <div ref={ref} style={{ position: 'relative' }}>
      <button
        onClick={() => setOpen(o => !o)}
        style={{
          background: 'none', border: 'none', fontSize: '1.3rem',
          padding: '0.3rem 0.5rem', borderRadius: 8, position: 'relative',
          color: upcoming.length ? 'var(--primary)' : 'var(--text-muted)',
        }}
        title="Upcoming chores"
      >
        🔔
        {upcoming.length > 0 && (
          <span style={{
            position: 'absolute', top: 2, right: 2,
            background: '#d93025', color: '#fff',
            borderRadius: '50%', width: 16, height: 16,
            fontSize: '0.65rem', fontWeight: 700,
            display: 'flex', alignItems: 'center', justifyContent: 'center',
          }}>{upcoming.length}</span>
        )}
      </button>

      {open && (
        <div style={{
          position: 'absolute', right: 0, top: '110%',
          background: 'var(--surface)', border: '1px solid var(--border)',
          borderRadius: 12, boxShadow: 'var(--shadow)',
          width: 300, zIndex: 500, padding: '0.75rem',
        }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.5rem' }}>
            <span style={{ fontWeight: 700, fontSize: '0.85rem' }}>Starting soon</span>
            {upcoming.length > 0 && (
              <button onClick={dismissAll} style={{ background: 'none', color: 'var(--text-muted)', fontSize: '0.75rem', padding: '0.1rem 0.3rem' }}>
                Dismiss all
              </button>
            )}
          </div>

          {upcoming.length === 0 ? (
            <p style={{ color: 'var(--text-muted)', fontSize: '0.82rem', textAlign: 'center', padding: '1rem 0' }}>
              No chores in the next 2 hours.
            </p>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
              {upcoming.map(e => (
                <div key={e.id} style={{
                  display: 'flex', gap: '0.5rem', alignItems: 'flex-start',
                  padding: '0.5rem', background: 'var(--bg)', borderRadius: 8,
                }}>
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div style={{ fontWeight: 600, fontSize: '0.85rem' }}>{e.title}</div>
                    <div style={{ fontSize: '0.76rem', color: 'var(--text-muted)' }}>
                      {format(new Date(e.start), 'h:mm a')} – {format(new Date(e.end), 'h:mm a')}
                    </div>
                    {e.members?.length > 0 && (
                      <div style={{ display: 'flex', gap: 4, marginTop: 4 }}>
                        {e.members.map(m => <Avatar key={m.id} member={m} size={18} />)}
                      </div>
                    )}
                  </div>
                  <button onClick={() => dismiss(e.id)} style={{ background: 'none', color: 'var(--text-muted)', fontSize: '0.75rem', padding: '0.1rem 0.3rem', flexShrink: 0 }}>✕</button>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
