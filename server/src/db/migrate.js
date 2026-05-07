const fs = require('fs');
const path = require('path');
const pool = require('./pool');

async function migrate() {
  const sql = fs.readFileSync(
    path.join(__dirname, '../migrations/001_initial.sql'),
    'utf8'
  );
  await pool.query(sql);
  console.log('Database migrations applied.');
}

module.exports = migrate;
