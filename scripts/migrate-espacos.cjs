const { createClient } = require('@libsql/client');
const client = createClient({ url: 'file:sqlite.db' });

async function run() {
  const statements = [
    `CREATE TABLE IF NOT EXISTS espacos (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      description TEXT,
      color TEXT NOT NULL DEFAULT '#6366f1',
      ownerId INTEGER NOT NULL,
      createdAt INTEGER NOT NULL DEFAULT (strftime('%s','now')),
      updatedAt INTEGER NOT NULL DEFAULT (strftime('%s','now'))
    )`,
    `CREATE TABLE IF NOT EXISTS espacoMembros (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      espacoId INTEGER NOT NULL,
      userId INTEGER NOT NULL,
      role TEXT NOT NULL DEFAULT 'member',
      createdAt INTEGER NOT NULL DEFAULT (strftime('%s','now'))
    )`,
  ];

  for (const sql of statements) {
    await client.execute(sql);
    console.log('OK:', sql.trim().split('\n')[0]);
  }

  // Try adding the column (might already exist)
  try {
    await client.execute('ALTER TABLE projects ADD COLUMN espacoId INTEGER');
    console.log('OK: ALTER TABLE projects ADD COLUMN espacoId');
  } catch (e) {
    console.log('Column espacoId already exists - OK');
  }

  console.log('Migration complete!');
  process.exit(0);
}

run().catch(e => {
  console.error('Migration failed:', e.message);
  process.exit(1);
});
