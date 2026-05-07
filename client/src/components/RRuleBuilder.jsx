import React, { useState, useEffect } from 'react';
import { RRule } from 'rrule';

const FREQ_OPTIONS = [
  { value: 'none', label: 'Does not repeat' },
  { value: 'daily', label: 'Daily' },
  { value: 'weekly', label: 'Weekly' },
  { value: 'monthly', label: 'Monthly' },
  { value: 'custom', label: 'Custom (RRULE)' },
];

const WEEKDAYS = [
  { label: 'Su', value: RRule.SU },
  { label: 'Mo', value: RRule.MO },
  { label: 'Tu', value: RRule.TU },
  { label: 'We', value: RRule.WE },
  { label: 'Th', value: RRule.TH },
  { label: 'Fr', value: RRule.FR },
  { label: 'Sa', value: RRule.SA },
];

function parseRRule(rruleStr) {
  if (!rruleStr) return { freq: 'none', interval: 1, byweekday: [], bymonthday: null, custom: '' };
  try {
    const rule = RRule.fromString(rruleStr);
    const opts = rule.origOptions;
    if (opts.freq === RRule.DAILY) {
      return { freq: 'daily', interval: opts.interval || 1, byweekday: [], bymonthday: null, custom: '' };
    }
    if (opts.freq === RRule.WEEKLY) {
      return { freq: 'weekly', interval: opts.interval || 1, byweekday: (opts.byweekday || []).map(d => d.weekday ?? d), bymonthday: null, custom: '' };
    }
    if (opts.freq === RRule.MONTHLY) {
      return { freq: 'monthly', interval: opts.interval || 1, byweekday: [], bymonthday: opts.bymonthday?.[0] ?? null, custom: '' };
    }
    return { freq: 'custom', interval: 1, byweekday: [], bymonthday: null, custom: rruleStr };
  } catch {
    return { freq: 'custom', interval: 1, byweekday: [], bymonthday: null, custom: rruleStr };
  }
}

function buildRRule(state, dtstart) {
  if (state.freq === 'none') return null;
  if (state.freq === 'custom') return state.custom.trim() || null;
  try {
    const opts = { dtstart };
    if (state.freq === 'daily') {
      opts.freq = RRule.DAILY;
      opts.interval = state.interval;
    } else if (state.freq === 'weekly') {
      opts.freq = RRule.WEEKLY;
      opts.interval = state.interval;
      if (state.byweekday.length) opts.byweekday = state.byweekday.map(d => WEEKDAYS[d].value);
    } else if (state.freq === 'monthly') {
      opts.freq = RRule.MONTHLY;
      opts.interval = state.interval;
      if (state.bymonthday) opts.bymonthday = [parseInt(state.bymonthday)];
    }
    return new RRule(opts).toString();
  } catch {
    return null;
  }
}

function humanize(rruleStr) {
  if (!rruleStr) return '';
  try {
    return RRule.fromString(rruleStr).toText();
  } catch {
    return rruleStr;
  }
}

export default function RRuleBuilder({ value, onChange, dtstart }) {
  const [state, setState] = useState(() => parseRRule(value));

  useEffect(() => {
    setState(parseRRule(value));
  }, [value]);

  function update(patch) {
    const next = { ...state, ...patch };
    setState(next);
    onChange(buildRRule(next, dtstart ? new Date(dtstart) : new Date()));
  }

  function toggleWeekday(idx) {
    const set = new Set(state.byweekday);
    if (set.has(idx)) set.delete(idx);
    else set.add(idx);
    update({ byweekday: [...set] });
  }

  const preview = value ? humanize(value) : '';

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
      <select value={state.freq} onChange={e => update({ freq: e.target.value, byweekday: [], bymonthday: null })}>
        {FREQ_OPTIONS.map(o => <option key={o.value} value={o.value}>{o.label}</option>)}
      </select>

      {(state.freq === 'daily' || state.freq === 'weekly' || state.freq === 'monthly') && (
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
          <span style={{ fontSize: '0.82rem', color: 'var(--text-muted)' }}>Every</span>
          <input
            type="number" min="1" max="99"
            value={state.interval}
            onChange={e => update({ interval: parseInt(e.target.value) || 1 })}
            style={{ width: 60 }}
          />
          <span style={{ fontSize: '0.82rem', color: 'var(--text-muted)' }}>
            {state.freq === 'daily' ? 'day(s)' : state.freq === 'weekly' ? 'week(s)' : 'month(s)'}
          </span>
        </div>
      )}

      {state.freq === 'weekly' && (
        <div style={{ display: 'flex', gap: '0.3rem', flexWrap: 'wrap' }}>
          {WEEKDAYS.map((d, i) => (
            <button
              key={i}
              type="button"
              onClick={() => toggleWeekday(i)}
              style={{
                width: 34, height: 34, borderRadius: '50%', padding: 0,
                background: state.byweekday.includes(i) ? 'var(--primary)' : 'var(--bg)',
                color: state.byweekday.includes(i) ? '#fff' : 'var(--text)',
                border: '1px solid var(--border)',
                fontWeight: 600, fontSize: '0.75rem',
              }}
            >{d.label}</button>
          ))}
        </div>
      )}

      {state.freq === 'monthly' && (
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
          <span style={{ fontSize: '0.82rem', color: 'var(--text-muted)' }}>On day</span>
          <input
            type="number" min="1" max="31"
            value={state.bymonthday ?? ''}
            onChange={e => update({ bymonthday: e.target.value })}
            style={{ width: 60 }}
            placeholder="e.g. 15"
          />
        </div>
      )}

      {state.freq === 'custom' && (
        <textarea
          rows={3}
          placeholder="RRULE:FREQ=WEEKLY;BYDAY=MO,FR"
          value={state.custom}
          onChange={e => update({ custom: e.target.value })}
        />
      )}

      {preview && (
        <p style={{ fontSize: '0.78rem', color: 'var(--primary)', fontStyle: 'italic' }}>
          {preview.charAt(0).toUpperCase() + preview.slice(1)}
        </p>
      )}
    </div>
  );
}
