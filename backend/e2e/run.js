/* eslint-disable no-console */
// End-to-end verification: boots a real (embedded) PostgreSQL, applies the
// Prisma schema, seeds, starts the API, and exercises the key flows.
// Run: node e2e/run.js   (from backend/)
const EmbeddedPostgres = require('embedded-postgres').default || require('embedded-postgres');
const { execSync, spawn } = require('child_process');
const path = require('path');
const http = require('http');
const fs = require('fs');

const DATA_DIR = path.join(__dirname, '.pgdata');
const PG_PORT = 55432;
const API_PORT = 8091;
const DATABASE_URL = `postgresql://mdm:mdm_password@localhost:${PG_PORT}/mdm?schema=public`;

function req(method, urlPath, { token, body } = {}) {
  return new Promise((resolve, reject) => {
    const data = body ? JSON.stringify(body) : null;
    const r = http.request(
      { host: 'localhost', port: API_PORT, path: urlPath, method,
        headers: {
          'Content-Type': 'application/json',
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
          ...(data ? { 'Content-Length': Buffer.byteLength(data) } : {}),
        } },
      (res) => {
        let buf = '';
        res.on('data', (c) => (buf += c));
        res.on('end', () => {
          let json = null;
          try { json = JSON.parse(buf); } catch { /* csv or empty */ }
          resolve({ status: res.statusCode, json, raw: buf });
        });
      },
    );
    r.on('error', reject);
    if (data) r.write(data);
    r.end();
  });
}

const results = [];
function check(name, cond, extra = '') {
  results.push({ name, ok: !!cond });
  console.log(`${cond ? '✓' : '✗'} ${name}${extra ? '  ' + extra : ''}`);
  if (!cond) process.exitCode = 1;
}

async function waitForApi(tries = 50) {
  for (let i = 0; i < tries; i++) {
    try {
      const r = await req('GET', '/health');
      if (r.status === 200) return true;
    } catch { /* not up yet */ }
    await new Promise((r) => setTimeout(r, 200));
  }
  throw new Error('API did not start');
}

async function main() {
  // Clean any prior data dir.
  fs.rmSync(DATA_DIR, { recursive: true, force: true });

  const pg = new EmbeddedPostgres({
    databaseDir: DATA_DIR,
    user: 'mdm',
    password: 'mdm_password',
    port: PG_PORT,
    persistent: false,
  });

  console.log('→ initializing embedded postgres...');
  await pg.initialise();
  await pg.start();
  await pg.createDatabase('mdm');
  console.log('→ postgres up on', PG_PORT);

  const env = { ...process.env, DATABASE_URL, JWT_SECRET: 'e2e-secret', PORT: String(API_PORT), NODE_ENV: 'test' };

  console.log('→ prisma db push...');
  execSync('npx prisma db push --skip-generate --accept-data-loss', { env, stdio: 'inherit' });
  console.log('→ seeding...');
  execSync('node dist/seed.js', { env, stdio: 'inherit' });

  console.log('→ starting API...');
  const api = spawn('node', ['dist/index.js'], { env, stdio: 'inherit' });

  let apiClosed = false;
  api.on('exit', () => (apiClosed = true));

  try {
    await waitForApi();

    // 1. Login
    const login = await req('POST', '/api/auth/login', { body: { username: 'admin', password: 'Admin@123' } });
    check('admin login returns token', login.status === 200 && login.json?.data?.token, `status=${login.status}`);
    const token = login.json?.data?.token;
    check('login exposes permissions', Array.isArray(login.json?.data?.user?.permissions) && login.json.data.user.permissions.length > 0);

    // 2. Wrong password rejected
    const bad = await req('POST', '/api/auth/login', { body: { username: 'admin', password: 'wrong' } });
    check('wrong password rejected (401)', bad.status === 401);

    // 3. Dashboard
    const dash = await req('GET', '/api/dashboard/stats', { token });
    check('dashboard stats', dash.status === 200 && typeof dash.json?.data?.users === 'number', `users=${dash.json?.data?.users}`);

    // 4. Keyword CRUD
    const kwCreate = await req('POST', '/api/keywords', { token, body: { term: 'e2e-secret-term', severity: 'HIGH', matchType: 'CONTAINS' } });
    check('create keyword', kwCreate.status === 201 && kwCreate.json?.data?.id, `id=${kwCreate.json?.data?.id}`);
    const kwId = kwCreate.json?.data?.id;
    const kwToggle = await req('PATCH', `/api/keywords/${kwId}/toggle`, { token });
    check('toggle keyword', kwToggle.status === 200 && kwToggle.json?.data?.enabled === false);
    const kwList = await req('GET', '/api/keywords?q=e2e-secret', { token });
    check('search keyword', kwList.status === 200 && kwList.json?.data?.total >= 1, `total=${kwList.json?.data?.total}`);

    // 5. Device enroll (client) — no token needed
    const enroll = await req('POST', '/api/client/enroll', { body: { deviceUid: 'E2E-DEVICE-1', model: 'TestPhone', manufacturer: 'ACME', osVersion: '14', appVersion: '1.0.0', ownerUsername: 'zhangsan' } });
    check('device enroll returns device token', enroll.status === 200 && enroll.json?.data?.token, `status=${enroll.status}`);
    const deviceToken = enroll.json?.data?.token;

    // 6. Heartbeat
    const hb = await req('POST', '/api/client/heartbeat', { token: deviceToken, body: { batteryLevel: 88 } });
    check('device heartbeat', hb.status === 200 && hb.json?.data?.status);

    // 7. Keyword sync (client)
    const sync = await req('GET', '/api/client/keywords', { token: deviceToken });
    check('client keyword sync', sync.status === 200 && Array.isArray(sync.json?.data));

    // 8. Hit upload (client)
    const hits = await req('POST', '/api/client/hits', { token: deviceToken, body: { hits: [{ keywordTerm: 'password', sourceModule: 'e2e-module', matchedText: 'my password here', severity: 'CRITICAL' }] } });
    check('client hit upload', hits.status === 200 && hits.json?.data?.inserted === 1, `inserted=${hits.json?.data?.inserted}`);

    // 9. Hits appear in admin query + stats + alerts
    const hitList = await req('GET', '/api/hits?sourceModule=e2e-module', { token });
    check('admin sees uploaded hit', hitList.status === 200 && hitList.json?.data?.total >= 1, `total=${hitList.json?.data?.total}`);
    const hitStats = await req('GET', '/api/hits/stats', { token });
    check('hit stats aggregate', hitStats.status === 200 && hitStats.json?.data?.total >= 1);
    const alerts = await req('GET', '/api/hits/alerts', { token });
    check('critical hit in alerts', alerts.status === 200 && alerts.json?.data?.total >= 1);

    // 10. Log upload (client)
    const logs = await req('POST', '/api/client/logs', { token: deviceToken, body: { logs: [{ level: 'INFO', tag: 'e2e', message: 'hello from e2e' }] } });
    check('client log upload', logs.status === 200 && logs.json?.data?.inserted === 1);

    // 11. Device appears online in admin
    const devices = await req('GET', '/api/devices?q=E2E-DEVICE-1', { token });
    check('device visible + online', devices.status === 200 && devices.json?.data?.items?.[0]?.online === true);

    // 12. Update check
    const version = await req('GET', '/api/client/version?versionCode=0', { token: deviceToken });
    check('update check', version.status === 200 && version.json?.data?.hasUpdate === true);

    // 13. CSV export
    const csv = await req('GET', '/api/hits/export?sourceModule=e2e-module', { token });
    check('CSV export', csv.status === 200 && /keyword/.test(csv.raw));

    // 14. RBAC: create limited user, ensure forbidden on user:write
    // login as seeded zhangsan (DEVICE_USER) and try to list users (needs user:read)
    const userLogin = await req('POST', '/api/auth/login', { body: { username: 'zhangsan', password: 'User@123' } });
    check('device-user login', userLogin.status === 200);
    const forbidden = await req('GET', '/api/users', { token: userLogin.json?.data?.token });
    check('RBAC blocks unauthorized (403)', forbidden.status === 403, `status=${forbidden.status}`);

    // 15. Operation log recorded the keyword create
    const oplog = await req('GET', '/api/logs/operation?q=keyword', { token });
    check('operation/audit log recorded', oplog.status === 200 && oplog.json?.data?.total >= 1);
  } finally {
    if (!apiClosed) api.kill('SIGTERM');
    await new Promise((r) => setTimeout(r, 300));
    await pg.stop();
    fs.rmSync(DATA_DIR, { recursive: true, force: true });
  }

  const passed = results.filter((r) => r.ok).length;
  console.log(`\n${passed}/${results.length} checks passed`);
  if (passed !== results.length) process.exit(1);
}

main().catch((e) => {
  console.error('E2E FAILED:', e);
  process.exit(1);
});
