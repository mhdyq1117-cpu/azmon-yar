-- Built-in teacher auth (email + password) on D1, replacing Supabase Auth.
-- The app also creates these tables idempotently at runtime
-- (src/lib/auth.ts ensureAuthSchema), so applying this migration manually
-- is optional.
CREATE TABLE IF NOT EXISTS auth_users (
  email TEXT PRIMARY KEY,
  teacher_id TEXT NOT NULL,
  password_hash TEXT NOT NULL,
  salt TEXT NOT NULL,
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now'))
);
CREATE TABLE IF NOT EXISTS sessions (
  token_hash TEXT PRIMARY KEY,
  teacher_id TEXT NOT NULL,
  expires_at TEXT NOT NULL,
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now'))
);
CREATE INDEX IF NOT EXISTS idx_sessions_teacher ON sessions(teacher_id);
