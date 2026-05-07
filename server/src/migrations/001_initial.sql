CREATE TABLE IF NOT EXISTS team_members (
  id         SERIAL PRIMARY KEY,
  name       TEXT NOT NULL,
  email      TEXT,
  color      TEXT NOT NULL DEFAULT '#4A90D9',
  created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS chores (
  id          SERIAL PRIMARY KEY,
  title       TEXT NOT NULL,
  description TEXT,
  start_time  TIMESTAMPTZ NOT NULL,
  end_time    TIMESTAMPTZ NOT NULL,
  rrule       TEXT,
  created_at  TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS chore_assignments (
  chore_id  INT REFERENCES chores(id) ON DELETE CASCADE,
  member_id INT REFERENCES team_members(id) ON DELETE CASCADE,
  PRIMARY KEY (chore_id, member_id)
);

CREATE TABLE IF NOT EXISTS chore_exceptions (
  id             SERIAL PRIMARY KEY,
  chore_id       INT REFERENCES chores(id) ON DELETE CASCADE,
  original_start TIMESTAMPTZ NOT NULL,
  title          TEXT,
  description    TEXT,
  start_time     TIMESTAMPTZ,
  end_time       TIMESTAMPTZ,
  is_deleted     BOOLEAN DEFAULT FALSE,
  created_at     TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE (chore_id, original_start)
);

CREATE TABLE IF NOT EXISTS exception_assignments (
  exception_id INT REFERENCES chore_exceptions(id) ON DELETE CASCADE,
  member_id    INT REFERENCES team_members(id) ON DELETE CASCADE,
  PRIMARY KEY (exception_id, member_id)
);
