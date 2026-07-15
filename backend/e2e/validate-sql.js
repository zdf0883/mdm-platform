/* Validate database/init.sql against a real (embedded) PostgreSQL. */
const EmbeddedPostgres = require('embedded-postgres').default || require('embedded-postgres');
const { Client } = require('pg');
const path = require('path');
const fs = require('fs');

const DATA_DIR = path.join(__dirname, '.pgdata-sql');
const PORT = 55433;

async function main() {
  fs.rmSync(DATA_DIR, { recursive: true, force: true });
  const pg = new EmbeddedPostgres({ databaseDir: DATA_DIR, user: 'mdm', password: 'mdm_password', port: PORT, persistent: false });
  await pg.initialise();
  await pg.start();
  await pg.createDatabase('mdm');

  const sql = fs.readFileSync(path.join(__dirname, '..', '..', 'database', 'init.sql'), 'utf8');
  const client = new Client({ host: 'localhost', port: PORT, user: 'mdm', password: 'mdm_password', database: 'mdm' });
  await client.connect();
  try {
    await client.query(sql);
    // Verify a few expectations
    const t = await client.query("SELECT count(*)::int AS n FROM information_schema.tables WHERE table_schema='public'");
    const roles = await client.query('SELECT count(*)::int AS n FROM roles');
    const perms = await client.query('SELECT count(*)::int AS n FROM permissions');
    const kw = await client.query('SELECT count(*)::int AS n FROM keywords');
    console.log(`✓ init.sql executed cleanly`);
    console.log(`  tables=${t.rows[0].n} roles=${roles.rows[0].n} permissions=${perms.rows[0].n} keywords=${kw.rows[0].n}`);
    // Idempotency: run the INSERT ... ON CONFLICT parts again shouldn't error
    await client.query(sql);
    console.log('✓ init.sql is re-runnable (idempotent inserts)');
  } finally {
    await client.end();
    await pg.stop();
    fs.rmSync(DATA_DIR, { recursive: true, force: true });
  }
}
main().catch((e) => { console.error('SQL VALIDATION FAILED:', e.message); process.exit(1); });
