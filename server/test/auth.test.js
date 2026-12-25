// Criterion 5 — sign-in, JWT and roles (01-auth.md).
import { test, before } from 'node:test';
import assert from 'node:assert/strict';
import jwt from 'jsonwebtoken';
import { api, seed, pool, config, token, bearer } from './helpers.js';

before(seed);

const b64 = (o) => Buffer.from(JSON.stringify(o)).toString('base64url');

test('AUTH sign-in answers a JWT signed with JWT_SECRET that expires within 24 hours', async () => {
  const res = await api().post('/api/auth/login').send({ email: 'linh@gradstudio.test', password: 'linh-demo' });
  assert.equal(res.status, 200);
  assert.deepEqual(res.body.user, { id: 'u-linh', name: 'Linh', role: 'customer' });
  const payload = jwt.verify(res.body.token, config.jwtSecret, { algorithms: ['HS256'] });
  assert.equal(payload.sub, 'u-linh');
  assert.equal(payload.role, 'customer');
  assert.ok(payload.exp - Math.floor(Date.now() / 1000) <= 24 * 3600);
  assert.ok(payload.exp > Math.floor(Date.now() / 1000));
});

test('AUTH a wrong password and an unknown e-mail get the same answer', async () => {
  const wrong = await api().post('/api/auth/login').send({ email: 'linh@gradstudio.test', password: 'sai-mat-khau' });
  const unknown = await api().post('/api/auth/login').send({ email: 'ai-do@gradstudio.test', password: 'linh-demo' });
  assert.equal(wrong.status, 401);
  assert.equal(unknown.status, 401);
  assert.deepEqual(wrong.body, unknown.body);
  assert.equal(wrong.body.error.code, 'UNAUTHENTICATED');
});

test('AUTH login with missing fields gets 400 with a message per field', async () => {
  const res = await api().post('/api/auth/login').send({ email: 'linh', password: '' });
  assert.equal(res.status, 400);
  assert.equal(res.body.error.code, 'VALIDATION');
  assert.ok(res.body.error.fields.email);
  assert.ok(res.body.error.fields.password);
});

test('AUTH every bad token gets 401: none, other secret, alg none, expired, edited payload', async () => {
  const good = await token('linh');
  assert.equal((await api().get('/api/auth/me').set('Authorization', `Bearer ${good}`)).status, 200);
  const [h, p, s] = good.split('.');
  const payload = JSON.parse(Buffer.from(p, 'base64url'));
  const bad = {
    'no token': null,
    'other secret': jwt.sign({ sub: 'u-linh', role: 'customer' }, 'wrong-secret', { expiresIn: '1h' }),
    'alg none': `${b64({ alg: 'none', typ: 'JWT' })}.${b64(payload)}.`,
    expired: jwt.sign({ sub: 'u-linh', role: 'customer', exp: Math.floor(Date.now() / 1000) - 60 }, config.jwtSecret),
    'edited payload': `${h}.${b64({ ...payload, role: 'admin', sub: 'u-thao' })}.${s}`,
    garbage: 'token-u-linh',
  };
  for (const [name, t] of Object.entries(bad)) {
    for (const path of ['/api/auth/me', '/api/bookings', '/api/conversations/c-linh']) {
      const req = api().get(path);
      if (t) req.set('Authorization', `Bearer ${t}`);
      const res = await req;
      assert.equal(res.status, 401, `${name} on ${path}`);
      assert.equal(res.body.error.code, 'UNAUTHENTICATED');
    }
  }
});

test('AUTH the role comes from the token: a customer token cannot reach an admin endpoint', async () => {
  const res = await api()
    .get('/api/resources')
    .set(await bearer('linh'));
  assert.equal(res.status, 403);
  const ok = await api()
    .get('/api/resources')
    .set(await bearer('thao'));
  assert.equal(ok.status, 200);
});

test('AUTH a role field sent at sign-in is ignored', async () => {
  const res = await api()
    .post('/api/auth/login')
    .send({ email: 'linh@gradstudio.test', password: 'linh-demo', role: 'superadmin' });
  assert.equal(res.status, 200);
  assert.equal(res.body.user.role, 'customer');
  assert.equal(jwt.decode(res.body.token).role, 'customer');
});

test('AUTH the users table holds no demo password as text', async () => {
  const { rows } = await pool.query('SELECT * FROM users');
  const dump = JSON.stringify(rows);
  for (const pw of ['linh-demo', 'thao-demo', 'mai-demo', 'tuan-demo', 'superadmin-demo', 'giabao-demo', 'ha-demo']) {
    assert.ok(!dump.includes(pw), pw);
  }
  assert.ok(rows.length >= 7);
});
