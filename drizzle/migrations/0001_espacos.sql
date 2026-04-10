-- Migration: Add espacos (workspaces) and espacoMembros tables
-- and link existing projects to a default Espaço

CREATE TABLE IF NOT EXISTS espacos (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  name TEXT NOT NULL,
  description TEXT,
  color TEXT NOT NULL DEFAULT '#6366f1',
  ownerId INTEGER NOT NULL REFERENCES users(id),
  createdAt INTEGER NOT NULL DEFAULT (strftime('%s', 'now')),
  updatedAt INTEGER NOT NULL DEFAULT (strftime('%s', 'now'))
);

CREATE TABLE IF NOT EXISTS espacoMembros (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  espacoId INTEGER NOT NULL REFERENCES espacos(id) ON DELETE CASCADE,
  userId INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  role TEXT NOT NULL DEFAULT 'member' CHECK(role IN ('owner', 'admin', 'member')),
  createdAt INTEGER NOT NULL DEFAULT (strftime('%s', 'now'))
);

-- Add espacoId to projects
ALTER TABLE projects ADD COLUMN espacoId INTEGER REFERENCES espacos(id);

-- Create default Espaço for each existing project owner
-- (run via seeding logic in db.ts)
