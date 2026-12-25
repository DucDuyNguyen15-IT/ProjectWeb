// S1 — SQL injection strings in sign-in and in every filter parameter.
import { test, before } from 'node:test';
import assert from 'node:assert/strict';
import { api, seed, pool, bearer } from './helpers.js';

before(seed);

const PAYLOADS = ["' OR '1'='1", "'; DROP TABLE users; --"];
const q = encodeURIComponent;
const validation = (res, field) => {
  assert.notEqual(res.status, 500, res.text);
  assert.equal(res.status, 400, res.text);
  assert.equal(res.body.error.code, 'VALIDATION');
  assert.ok(res.body.error.fields[field], `fields.${field}`);
};

test('S1 injection strings in the sign-in fields do not sign in', async () => {
  for (const p of PAYLOADS) {
    for (const body of [
      { email: p, password: p },
      { email: 'linh@gradstudio.test', password: p },
      { email: `linh@gradstudio.test${p}`, password: 'x' },
    ]) {
      const res = await api().post('/api/auth/login').send(body);
      assert.ok([400, 401].includes(res.status), `${JSON.stringify(body)} → ${res.status}`);
      assert.equal(res.body.token, undefined);
      assert.ok(res.body.error.code);
    }
  }
  const ok = await api().post('/api/auth/login').send({ email: 'linh@gradstudio.test', password: 'linh-demo' });
  assert.equal(ok.status, 200);
});

test('S1 status on GET /api/conversations is matched against the list, never the query', async () => {
  for (const p of PAYLOADS) {
    validation(
      await api()
        .get(`/api/conversations?status=${q(p)}`)
        .set(await bearer('linh')),
      'status',
    );
    validation(
      await api()
        .get(`/api/conversations?status=${q(p)}`)
        .set(await bearer('thao')),
      'status',
    );
  }
  const own = await api()
    .get('/api/conversations')
    .set(await bearer('linh'));
  assert.equal(own.status, 200);
  assert.deepEqual(
    own.body.conversations.map((c) => c.id),
    ['c-linh'],
  );
});

test('S1 status and other query parameters on GET /api/bookings return no more than they should', async () => {
  for (const p of PAYLOADS) {
    validation(
      await api()
        .get(`/api/bookings?status=${q(p)}`)
        .set(await bearer('linh')),
      'status',
    );
    // Unknown parameters (sort, order, customerId) are ignored: Linh still sees only her own.
    const res = await api()
      .get(`/api/bookings?sort=${q(p)}&order=${q(p)}&customerId=${q(p)}`)
      .set(await bearer('linh'));
    assert.equal(res.status, 200);
    assert.ok(res.body.bookings.length > 0);
    assert.ok(res.body.bookings.every((b) => b.customer.id === 'u-linh'));
  }
  const filtered = await api()
    .get(`/api/bookings?status=${q('Chờ cọc 30%')}`)
    .set(await bearer('thao'));
  assert.equal(filtered.status, 200);
  assert.ok(filtered.body.bookings.every((b) => b.status === 'Chờ cọc 30%'));
});

test('S1 serviceId on GET /api/samples and date on GET /api/schedule are refused with 400', async () => {
  for (const p of PAYLOADS) {
    validation(await api().get(`/api/samples?serviceId=${q(p)}`), 'serviceId');
    validation(
      await api()
        .get(`/api/schedule?date=${q(p)}`)
        .set(await bearer('thao')),
      'date',
    );
    validation(
      await api()
        .get(`/api/schedule?date=${q(`2026-10-24${p}`)}`)
        .set(await bearer('thao')),
      'date',
    );
  }
  const samples = await api().get('/api/samples?serviceId=svc-tot-nghiep');
  assert.equal(samples.status, 200);
  assert.ok(samples.body.samples.length > 0);
  assert.ok(samples.body.samples.every((s) => s.serviceId === 'svc-tot-nghiep'));
  const day = await api()
    .get('/api/schedule?date=2026-10-24')
    .set(await bearer('thao'));
  assert.equal(day.status, 200);
});

test('S1 the users table still exists and sign-in still works afterwards', async () => {
  for (const p of PAYLOADS) await api().post('/api/auth/login').send({ email: p, password: p });
  const { rows } = await pool.query('SELECT count(*)::int AS n FROM users');
  assert.ok(rows[0].n >= 7);
  const ok = await api().post('/api/auth/login').send({ email: 'thao@gradstudio.test', password: 'thao-demo' });
  assert.equal(ok.status, 200);
});
