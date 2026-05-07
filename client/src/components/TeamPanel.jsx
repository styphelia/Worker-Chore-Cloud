import React, { useState } from 'react';
import toast from 'react-hot-toast';
import { addMember, deleteMember } from '../api.js';

const COLORS = [
  '#4A90D9','#E8544A','#6BBF59','#F5A623','#9B59B6',
  '#1ABC9C','#E91E63','#FF5722','#00BCD4','#8BC34A',
];

function Avatar({ member, size = 32 }) {
  return (
    <div style={{
      width: size, height: size, borderRadius: '50%',
      background: member.color, color: '#fff',
      display: 'flex', alignItems: 'center', justifyContent: 'center',
      fontWeight: 700, fontSize: size * 0.4,
      flexShrink: 0,
    }}>
      {member.name[0].toUpperCase()}
    </div>
  );
}

export { Avatar };

export default function TeamPanel({ members, onMembersChange }) {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [color, setColor] = useState(COLORS[0]);
  const [adding, setAdding] = useState(false);
  const [showForm, setShowForm] = useState(false);

  async function handleAdd(e) {
    e.preventDefault();
    if (!name.trim()) return;
    setAdding(true);
    try {
      const m = await addMember({ name: name.trim(), email: email.trim() || undefined, color });
      onMembersChange([...members, m]);
      setName(''); setEmail(''); setColor(COLORS[0]); setShowForm(false);
      toast.success(`${m.name} added`);
    } catch {
      toast.error('Failed to add member');
    } finally {
      setAdding(false);
    }
  }

  async function handleDelete(member) {
    if (!confirm(`Remove ${member.name} from the team?`)) return;
    try {
      await deleteMember(member.id);
      onMembersChange(members.filter(m => m.id !== member.id));
      toast.success(`${member.name} removed`);
    } catch {
      toast.error('Failed to remove member');
    }
  }

  return (
    <aside style={{
      width: 220, background: 'var(--surface)', borderRight: '1px solid var(--border)',
      display: 'flex', flexDirection: 'column', padding: '1rem 0.75rem', gap: '0.5rem',
      overflowY: 'auto', flexShrink: 0,
    }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.5rem' }}>
        <span style={{ fontWeight: 700, fontSize: '0.85rem', color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.05em' }}>Team</span>
        <button className="btn-primary" style={{ padding: '0.25rem 0.6rem', fontSize: '1.1rem' }} onClick={() => setShowForm(f => !f)}>+</button>
      </div>

      {showForm && (
        <form onSubmit={handleAdd} style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem', padding: '0.5rem', background: 'var(--bg)', borderRadius: 'var(--radius)', marginBottom: '0.5rem' }}>
          <input placeholder="Name *" value={name} onChange={e => setName(e.target.value)} required />
          <input placeholder="Email (optional)" value={email} onChange={e => setEmail(e.target.value)} type="email" />
          <div>
            <label>Color</label>
            <div style={{ display: 'flex', gap: '0.3rem', flexWrap: 'wrap' }}>
              {COLORS.map(c => (
                <div
                  key={c}
                  onClick={() => setColor(c)}
                  style={{
                    width: 22, height: 22, borderRadius: '50%', background: c, cursor: 'pointer',
                    outline: color === c ? `2px solid var(--text)` : '2px solid transparent',
                    outlineOffset: 1,
                  }}
                />
              ))}
            </div>
          </div>
          <div style={{ display: 'flex', gap: '0.4rem' }}>
            <button className="btn-primary" type="submit" disabled={adding} style={{ flex: 1 }}>Add</button>
            <button className="btn-secondary" type="button" onClick={() => setShowForm(false)}>Cancel</button>
          </div>
        </form>
      )}

      {members.length === 0 && (
        <p style={{ color: 'var(--text-muted)', fontSize: '0.8rem', textAlign: 'center', marginTop: '1rem' }}>No team members yet.</p>
      )}

      {members.map(m => (
        <div key={m.id} style={{
          display: 'flex', alignItems: 'center', gap: '0.5rem',
          padding: '0.4rem 0.3rem', borderRadius: 'var(--radius)',
          '&:hover': { background: 'var(--bg)' },
        }}>
          <Avatar member={m} />
          <div style={{ flex: 1, minWidth: 0 }}>
            <div style={{ fontWeight: 600, fontSize: '0.85rem', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{m.name}</div>
            {m.email && <div style={{ fontSize: '0.72rem', color: 'var(--text-muted)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{m.email}</div>}
          </div>
          <button
            onClick={() => handleDelete(m)}
            style={{ background: 'none', color: 'var(--text-muted)', padding: '0.1rem 0.3rem', fontSize: '0.75rem', borderRadius: 4 }}
            title="Remove"
          >✕</button>
        </div>
      ))}
    </aside>
  );
}
