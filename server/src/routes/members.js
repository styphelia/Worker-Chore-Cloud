const express = require('express');
const pool = require('../db/pool');

const router = express.Router();

router.get('/', async (req, res) => {
  const { rows } = await pool.query(
    'SELECT * FROM team_members ORDER BY created_at'
  );
  res.json(rows);
});

router.post('/', async (req, res) => {
  const { name, email, color } = req.body;
  if (!name) return res.status(400).json({ error: 'name is required' });
  const { rows } = await pool.query(
    'INSERT INTO team_members (name, email, color) VALUES ($1, $2, $3) RETURNING *',
    [name, email || null, color || '#4A90D9']
  );
  res.status(201).json(rows[0]);
});

router.delete('/:id', async (req, res) => {
  const { id } = req.params;
  await pool.query('DELETE FROM team_members WHERE id = $1', [id]);
  res.status(204).end();
});

module.exports = router;
