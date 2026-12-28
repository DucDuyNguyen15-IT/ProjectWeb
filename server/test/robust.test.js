// PA#6: a lost database connection must not stop the API, and a NUL character is a bad request, not a server error (S1).
import { test, beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { once } from 'node:events';
import { fileURLToPath } from 'node:url';
import pg from 'pg';
import { api, bearer, config, pool, seed } from './helpers.js';

beforeEach(seed);

// What a database restart does to the app: every connection it has is cut by the server.
async function cutConnections() {
  const admin = new pg.Client({ connectionString: config.databaseUrl });
  await admin.connect();
  const { rowCount } = await admin.query(
    'SELECT pg_terminate_backend(pid) FROM pg_stat_activity WHERE datname = current_database() AND pid <> pg_backend_pid()',
  );
  await admin.end();
  await new Promise((r) => setTimeout(r, 200));
  return rowCount;
}

// In a process of its own: the test runner would catch the uncaught error that stops a real server.
const server = fileURLToPath(new URL('..', import.meta.url));
const run = (args, env = {}) => spawn(process.execPath, args, { cwd: server, env: { ...process.env, ...env } });

test('ROBUST the API still answers after the database cut its idle connections', async () => {
  const port = String(39000 + (process.pid % 1000));
  const child = run(['src/index.js'], { PORT: port });
  try {
    await once(child.stdout, 'data');
    const get = () => fetch(`http://localhost:${port}/api/services`).then((r) => r.status);
    assert.equal(await get(), 200);
    assert.ok((await cutConnections()) > 0);
    assert.equal(child.exitCode, null, 'the process is still running');
    assert.equal(await get(), 200);
  } finally {
    child.kill();
  }
});

test('ROBUST a connection cut in the middle of a transaction fails that one only', async () => {
  const child = run([
    '--input-type=module',
    '-e',
    `import { tx, pool } from './src/db/pool.js';
     const failed = await tx(async (db) => {
       await db.query("UPDATE users SET name = 'x' WHERE id = 'u-tuan'");
       console.log('cut me');
       await new Promise((r) => setTimeout(r, 1500));
       await db.query('SELECT 1');
     }).then(() => false, () => true);
     for (let i = 0; i < 12; i += 1) await tx((db) => db.query('SELECT 1'));
     console.log(failed ? 'failed, then fine' : 'not failed');
     await pool.end();`,
  ]);
  const exit = once(child, 'exit');
  let out = '';
  child.stdout.on('data', (d) => (out += d));
  await once(child.stdout, 'data');
  assert.ok((await cutConnections()) > 0);
  const [code] = await exit;
  assert.equal(code, 0);
  assert.match(out, /failed, then fine/);
  const { rows } = await pool.query("SELECT name FROM users WHERE id = 'u-tuan'");
  assert.notEqual(rows[0].name, 'x');
});

test('ROBUST a NUL character gets 400, never 500', async () => {
  const nul = 'a\u0000b';
  assert.equal(nul.length, 3);
  const linh = await bearer('linh');
  const thao = await bearer('thao');
  const sent = {
    login: api()
      .post('/api/auth/login')
      .send({ email: `${nul}@gradstudio.test`, password: 'x' }),
    message: api().post('/api/conversations/c-linh/messages').set(linh).send({ text: nul }),
    cancel: api().post('/api/bookings/GS-1022/cancel').set(thao).send({ reason: nul }),
  };
  for (const [name, req] of Object.entries(sent)) {
    const res = await req;
    assert.equal(res.status, 400, `${name}: ${res.status} ${res.text}`);
    assert.equal(res.body.error.code, 'VALIDATION', name);
  }
  const { rows } = await pool.query("SELECT status FROM bookings WHERE id = 'GS-1022'");
  assert.notEqual(rows[0].status, 'Đã hủy');
});
