import React, { useState, useEffect, useCallback } from 'react';
import { Toaster } from 'react-hot-toast';
import TeamPanel from './components/TeamPanel.jsx';
import CalendarView from './components/CalendarView.jsx';
import ChoreModal from './components/ChoreModal.jsx';
import NotificationBadge from './components/NotificationBadge.jsx';
import { getMembers, getChores } from './api.js';

export default function App() {
  const [members, setMembers] = useState([]);
  const [events, setEvents] = useState([]);
  const [range, setRange] = useState(null); // { start, end }
  const [modal, setModal] = useState(null); // null | { type: 'new', start, end } | { type: 'edit', event }
  const [loading, setLoading] = useState(false);

  // Load members once
  useEffect(() => {
    getMembers().then(setMembers).catch(console.error);
  }, []);

  const loadEvents = useCallback(async (start, end) => {
    setLoading(true);
    try {
      const data = await getChores(start, end);
      setEvents(data);
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  }, []);

  function handleDatesSet(start, end) {
    setRange({ start, end });
    loadEvents(start, end);
  }

  function refresh() {
    if (range) loadEvents(range.start, range.end);
    setModal(null);
  }

  function handleDateClick(startStr, startDate, endStr, endDate) {
    const start = startDate ?? new Date(startStr);
    // Default duration: 1 hour if no end given
    const end = endDate ?? new Date(start.getTime() + 60 * 60 * 1000);
    setModal({ type: 'new', start: start.toISOString(), end: end.toISOString() });
  }

  function handleEventClick(eventData) {
    setModal({ type: 'edit', event: eventData });
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', height: '100vh' }}>
      <Toaster position="top-right" />

      {/* Header */}
      <header style={{
        background: 'var(--surface)', borderBottom: '1px solid var(--border)',
        padding: '0 1rem', height: 52,
        display: 'flex', alignItems: 'center', justifyContent: 'space-between',
        flexShrink: 0,
      }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem' }}>
          <span style={{ fontSize: '1.3rem' }}>🧹</span>
          <span style={{ fontWeight: 700, fontSize: '1rem' }}>Office Chore Manager</span>
          {loading && <span style={{ color: 'var(--text-muted)', fontSize: '0.78rem' }}>Loading…</span>}
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
          <NotificationBadge events={events} />
          <button
            className="btn-primary"
            onClick={() => {
              const now = new Date();
              const end = new Date(now.getTime() + 60 * 60 * 1000);
              setModal({ type: 'new', start: now.toISOString(), end: end.toISOString() });
            }}
          >
            + New Chore
          </button>
        </div>
      </header>

      {/* Body */}
      <div style={{ flex: 1, display: 'flex', overflow: 'hidden' }}>
        <TeamPanel members={members} onMembersChange={setMembers} />
        <CalendarView
          events={events}
          onDateClick={handleDateClick}
          onEventClick={handleEventClick}
          onDatesSet={handleDatesSet}
        />
      </div>

      {/* Modals */}
      {modal?.type === 'new' && (
        <ChoreModal
          defaultStart={modal.start}
          defaultEnd={modal.end}
          members={members}
          onSaved={refresh}
          onDeleted={refresh}
          onClose={() => setModal(null)}
        />
      )}
      {modal?.type === 'edit' && (
        <ChoreModal
          event={modal.event}
          members={members}
          onSaved={refresh}
          onDeleted={refresh}
          onClose={() => setModal(null)}
        />
      )}
    </div>
  );
}
