const express = require('express');
const { RRule, RRuleSet, rrulestr } = require('rrule');
const pool = require('../db/pool');

const router = express.Router();

// Expand a chore series into individual occurrences within [start, end]
function expandChore(chore, exceptions, rangeStart, rangeEnd) {
  const duration = new Date(chore.end_time) - new Date(chore.start_time);
  const exceptionMap = {};
  for (const ex of exceptions) {
    exceptionMap[new Date(ex.original_start).toISOString()] = ex;
  }

  let occurrences = [];

  if (!chore.rrule) {
    const s = new Date(chore.start_time);
    if (s >= rangeStart && s <= rangeEnd) {
      occurrences.push({ date: s, exception: exceptionMap[s.toISOString()] || null });
    }
  } else {
    try {
      const rule = rrulestr(chore.rrule, { dtstart: new Date(chore.start_time) });
      const dates = rule.between(rangeStart, rangeEnd, true);
      for (const d of dates) {
        occurrences.push({ date: d, exception: exceptionMap[d.toISOString()] || null });
      }
    } catch (e) {
      console.error('RRULE parse error:', e.message);
    }
  }

  return occurrences
    .filter(({ exception }) => !exception?.is_deleted)
    .map(({ date, exception }) => {
      const effectiveStart = exception?.start_time ? new Date(exception.start_time) : date;
      const effectiveEnd = exception?.end_time
        ? new Date(exception.end_time)
        : new Date(effectiveStart.getTime() + duration);
      return {
        id: `${chore.id}_${date.toISOString()}`,
        choreId: chore.id,
        title: exception?.title ?? chore.title,
        description: exception?.description ?? chore.description,
        start: effectiveStart.toISOString(),
        end: effectiveEnd.toISOString(),
        rrule: chore.rrule,
        originalStart: date.toISOString(),
        exceptionId: exception?.id ?? null,
        memberIds: exception?.member_ids ?? chore.member_ids,
        members: exception?.members ?? chore.members,
        isException: !!exception,
      };
    });
}

// GET /api/chores?start=&end=
router.get('/', async (req, res) => {
  const { start, end } = req.query;
  if (!start || !end) return res.status(400).json({ error: 'start and end required' });

  const rangeStart = new Date(start);
  const rangeEnd = new Date(end);

  // Fetch all chores with their default assignees
  const { rows: chores } = await pool.query(`
    SELECT c.*,
      COALESCE(json_agg(DISTINCT jsonb_build_object('id', tm.id, 'name', tm.name, 'color', tm.color)) FILTER (WHERE tm.id IS NOT NULL), '[]') AS members,
      COALESCE(array_agg(DISTINCT ca.member_id) FILTER (WHERE ca.member_id IS NOT NULL), '{}') AS member_ids
    FROM chores c
    LEFT JOIN chore_assignments ca ON ca.chore_id = c.id
    LEFT JOIN team_members tm ON tm.id = ca.member_id
    GROUP BY c.id
  `);

  // Fetch exceptions in range (with a buffer for recurring events)
  const bufferStart = new Date(rangeStart.getTime() - 1000 * 60 * 60 * 24 * 7);
  const { rows: exceptions } = await pool.query(`
    SELECT ce.*,
      COALESCE(json_agg(DISTINCT jsonb_build_object('id', tm.id, 'name', tm.name, 'color', tm.color)) FILTER (WHERE tm.id IS NOT NULL), NULL) AS members,
      COALESCE(array_agg(DISTINCT ea.member_id) FILTER (WHERE ea.member_id IS NOT NULL), NULL) AS member_ids
    FROM chore_exceptions ce
    LEFT JOIN exception_assignments ea ON ea.exception_id = ce.id
    LEFT JOIN team_members tm ON tm.id = ea.member_id
    GROUP BY ce.id
  `);

  const exceptionsByChore = {};
  for (const ex of exceptions) {
    if (!exceptionsByChore[ex.chore_id]) exceptionsByChore[ex.chore_id] = [];
    exceptionsByChore[ex.chore_id].push(ex);
  }

  const events = [];
  for (const chore of chores) {
    const choreExceptions = exceptionsByChore[chore.id] || [];
    events.push(...expandChore(chore, choreExceptions, rangeStart, rangeEnd));
  }

  res.json(events);
});

// POST /api/chores
router.post('/', async (req, res) => {
  const { title, description, start_time, end_time, rrule, memberIds } = req.body;
  if (!title || !start_time || !end_time)
    return res.status(400).json({ error: 'title, start_time, end_time required' });

  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    const { rows } = await client.query(
      'INSERT INTO chores (title, description, start_time, end_time, rrule) VALUES ($1,$2,$3,$4,$5) RETURNING *',
      [title, description || null, start_time, end_time, rrule || null]
    );
    const chore = rows[0];
    if (memberIds?.length) {
      for (const mid of memberIds) {
        await client.query(
          'INSERT INTO chore_assignments (chore_id, member_id) VALUES ($1,$2) ON CONFLICT DO NOTHING',
          [chore.id, mid]
        );
      }
    }
    await client.query('COMMIT');
    res.status(201).json(chore);
  } catch (e) {
    await client.query('ROLLBACK');
    throw e;
  } finally {
    client.release();
  }
});

// PUT /api/chores/:id — edit entire series
router.put('/:id', async (req, res) => {
  const { id } = req.params;
  const { title, description, start_time, end_time, rrule, memberIds } = req.body;

  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    const { rows } = await client.query(
      `UPDATE chores SET title=$1, description=$2, start_time=$3, end_time=$4, rrule=$5
       WHERE id=$6 RETURNING *`,
      [title, description || null, start_time, end_time, rrule || null, id]
    );
    if (!rows.length) {
      await client.query('ROLLBACK');
      return res.status(404).json({ error: 'not found' });
    }
    await client.query('DELETE FROM chore_assignments WHERE chore_id=$1', [id]);
    if (memberIds?.length) {
      for (const mid of memberIds) {
        await client.query(
          'INSERT INTO chore_assignments (chore_id, member_id) VALUES ($1,$2)',
          [id, mid]
        );
      }
    }
    await client.query('COMMIT');
    res.json(rows[0]);
  } catch (e) {
    await client.query('ROLLBACK');
    throw e;
  } finally {
    client.release();
  }
});

// DELETE /api/chores/:id
router.delete('/:id', async (req, res) => {
  await pool.query('DELETE FROM chores WHERE id=$1', [req.params.id]);
  res.status(204).end();
});

// POST /api/chores/:id/exceptions — edit/delete one occurrence
router.post('/:id/exceptions', async (req, res) => {
  const { id } = req.params;
  const { original_start, title, description, start_time, end_time, memberIds, is_deleted } = req.body;
  if (!original_start) return res.status(400).json({ error: 'original_start required' });

  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    const { rows } = await client.query(
      `INSERT INTO chore_exceptions (chore_id, original_start, title, description, start_time, end_time, is_deleted)
       VALUES ($1,$2,$3,$4,$5,$6,$7)
       ON CONFLICT (chore_id, original_start) DO UPDATE SET
         title=EXCLUDED.title, description=EXCLUDED.description,
         start_time=EXCLUDED.start_time, end_time=EXCLUDED.end_time,
         is_deleted=EXCLUDED.is_deleted
       RETURNING *`,
      [id, original_start, title || null, description || null, start_time || null, end_time || null, is_deleted || false]
    );
    const ex = rows[0];
    await client.query('DELETE FROM exception_assignments WHERE exception_id=$1', [ex.id]);
    if (memberIds?.length) {
      for (const mid of memberIds) {
        await client.query(
          'INSERT INTO exception_assignments (exception_id, member_id) VALUES ($1,$2)',
          [ex.id, mid]
        );
      }
    }
    await client.query('COMMIT');
    res.status(201).json(ex);
  } catch (e) {
    await client.query('ROLLBACK');
    throw e;
  } finally {
    client.release();
  }
});

module.exports = router;
