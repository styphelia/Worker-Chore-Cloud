import React, { useState, useEffect } from 'react';
import { format } from 'date-fns';
import toast from 'react-hot-toast';
import RRuleBuilder from './RRuleBuilder.jsx';
import { Avatar } from './TeamPanel.jsx';
import { createChore, updateChore, createException, deleteChore } from '../api.js';

function toLocalDatetimeValue(iso) {
  if (!iso) return '';
  const d = new Date(iso);
  const pad = n => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth()+1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

function fromLocalDatetimeValue(val) {
  if (!val) return null;
  return new Date(val).toISOString();
}

export default function ChoreModal({ event, defaultStart, defaultEnd, members, onSaved, onDeleted, onClose }) {
  const isEdit = !!event;
  const isRecurring = isEdit && !!event.rrule;

  const [title, setTitle] = useState(event?.title ?? '');
  const [description, setDescription] = useState(event?.description ?? '');
  const [start, setStart] = useState(toLocalDatetimeValue(event?.start ?? defaultStart));
  const [end, setEnd] = useState(toLocalDatetimeValue(event?.end ?? defaultEnd));
  const [rrule, setRrule] = useState(event?.rrule ?? null);
  const [selectedMemberIds, setSelectedMemberIds] = useState(event?.memberIds ?? []);
  const [saving, setSaving] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [editScope, setEditScope] = useState(null); // 'occurrence' | 'series' | null (ask)

  // When editing a recurring event, ask first
  const needsScope = isEdit && isRecurring && editScope === null;

  function toggleMember(id) {
    setSelectedMemberIds(ids =>
      ids.includes(id) ? ids.filter(i => i !== id) : [...ids, id]
    );
  }

  async function handleSave(e) {
    e.preventDefault();
    if (!title.trim()) return toast.error('Title is required');
    if (!start || !end) return toast.error('Start and end times required');

    setSaving(true);
    try {
      const payload = {
        title: title.trim(),
        description: description.trim() || null,
        start_time: fromLocalDatetimeValue(start),
        end_time: fromLocalDatetimeValue(end),
        rrule: rrule || null,
        memberIds: selectedMemberIds,
      };

      if (!isEdit) {
        await createChore(payload);
        toast.success('Chore created');
      } else if (editScope === 'occurrence') {
        await createException(event.choreId, {
          original_start: event.originalStart,
          title: payload.title,
          description: payload.description,
          start_time: payload.start_time,
          end_time: payload.end_time,
          memberIds: payload.memberIds,
        });
        toast.success('Occurrence updated');
      } else {
        await updateChore(event.choreId, payload);
        toast.success('Series updated');
      }
      onSaved();
    } catch {
      toast.error('Save failed');
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete(scope) {
    setDeleting(true);
    try {
      if (scope === 'occurrence') {
        await createException(event.choreId, {
          original_start: event.originalStart,
          is_deleted: true,
        });
        toast.success('Occurrence removed');
      } else {
        await deleteChore(event.choreId);
        toast.success('Chore deleted');
      }
      onDeleted();
    } catch {
      toast.error('Delete failed');
    } finally {
      setDeleting(false);
    }
  }

  // Scope picker for recurring chore edits
  if (needsScope) {
    return (
      <div className="modal-backdrop" onClick={onClose}>
        <div className="modal" onClick={e => e.stopPropagation()} style={{ width: 360 }}>
          <div className="modal-header">
            <h2>Edit recurring chore</h2>
            <button className="modal-close" onClick={onClose}>✕</button>
          </div>
          <p style={{ color: 'var(--text-muted)', fontSize: '0.9rem', marginBottom: '1rem' }}>
            <strong>{event.title}</strong> repeats. What would you like to edit?
          </p>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.6rem' }}>
            <button className="btn-primary" onClick={() => setEditScope('occurrence')}>
              This occurrence only
            </button>
            <button className="btn-secondary" onClick={() => setEditScope('series')}>
              The entire series
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal" onClick={e => e.stopPropagation()}>
        <div className="modal-header">
          <h2>{isEdit ? (editScope === 'occurrence' ? 'Edit occurrence' : 'Edit chore') : 'New chore'}</h2>
          <button className="modal-close" onClick={onClose}>✕</button>
        </div>

        <form onSubmit={handleSave}>
          <div className="field">
            <label>Title *</label>
            <input value={title} onChange={e => setTitle(e.target.value)} placeholder="Clean the kitchen" required />
          </div>

          <div className="field">
            <label>Description</label>
            <textarea rows={2} value={description} onChange={e => setDescription(e.target.value)} placeholder="Optional notes…" />
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.75rem' }}>
            <div className="field">
              <label>Start</label>
              <input type="datetime-local" value={start} onChange={e => setStart(e.target.value)} required />
            </div>
            <div className="field">
              <label>End</label>
              <input type="datetime-local" value={end} onChange={e => setEnd(e.target.value)} required />
            </div>
          </div>

          {/* Only show recurrence for new chores or series edits */}
          {(!isEdit || editScope === 'series') && (
            <div className="field">
              <label>Recurrence</label>
              <RRuleBuilder value={rrule} onChange={setRrule} dtstart={start} />
            </div>
          )}

          <div className="field">
            <label>Assign to</label>
            {members.length === 0 ? (
              <p style={{ color: 'var(--text-muted)', fontSize: '0.82rem' }}>Add team members first.</p>
            ) : (
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.4rem' }}>
                {members.map(m => {
                  const selected = selectedMemberIds.includes(m.id);
                  return (
                    <div
                      key={m.id}
                      onClick={() => toggleMember(m.id)}
                      style={{
                        display: 'flex', alignItems: 'center', gap: '0.4rem',
                        padding: '0.3rem 0.6rem', borderRadius: 20, cursor: 'pointer',
                        border: `2px solid ${selected ? m.color : 'var(--border)'}`,
                        background: selected ? m.color + '20' : 'transparent',
                        fontSize: '0.82rem', fontWeight: selected ? 600 : 400,
                        transition: 'all 0.15s',
                      }}
                    >
                      <Avatar member={m} size={20} />
                      {m.name}
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          <div className="modal-footer">
            {isEdit && (
              <div style={{ flex: 1 }}>
                {isRecurring ? (
                  <div style={{ display: 'flex', gap: '0.4rem' }}>
                    <button type="button" className="btn-danger" disabled={deleting} onClick={() => handleDelete('occurrence')}>
                      Delete occurrence
                    </button>
                    <button type="button" className="btn-danger" style={{ opacity: 0.7 }} disabled={deleting} onClick={() => handleDelete('series')}>
                      Delete series
                    </button>
                  </div>
                ) : (
                  <button type="button" className="btn-danger" disabled={deleting} onClick={() => handleDelete('series')}>
                    Delete
                  </button>
                )}
              </div>
            )}
            <button type="button" className="btn-secondary" onClick={onClose}>Cancel</button>
            <button type="submit" className="btn-primary" disabled={saving}>
              {saving ? 'Saving…' : 'Save'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
