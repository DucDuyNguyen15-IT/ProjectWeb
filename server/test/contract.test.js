// Criterion 1 — one error shape, broken JSON, unknown paths, unknown fields ignored, catalog served.
import { test, before } from 'node:test';
import assert from 'node:assert/strict';
import { api, seed } from './helpers.js';

before(seed);

test('API broken JSON gets 400 VALIDATION, not 500, and no stack trace', async () => {
  const res = await api()
    .post('/api/auth/login')
    .set('Content-Type', 'application/json')
    .send('{"email": "linh@gradstudio.test",');
  assert.equal(res.status, 400);
  assert.equal(res.body.error.code, 'VALIDATION');
  assert.ok(res.body.error.fields.body);
  assert.doesNotMatch(res.text, /at .*\.js:\d+/);
});

test('API an unknown path gets 404 in the error shape', async () => {
  const res = await api().get('/api/khong-co');
  assert.equal(res.status, 404);
  assert.equal(res.body.error.code, 'NOT_FOUND');
});

test('API the catalog is served as the contract shows', async () => {
  const s = await api().get('/api/services');
  assert.equal(s.status, 200);
  assert.deepEqual(
    s.body.services.map((x) => x.id),
    ['svc-ky-yeu', 'svc-tot-nghiep', 'svc-chan-dung'],
  );
  const premium = s.body.services[1].packages.find((p) => p.id === 'pkg-tn-premium');
  assert.equal(premium.price, 1800000);
  assert.equal(premium.editedPhotos, 30);
  assert.equal((await api().get('/api/extras')).body.extras.length, 2);
  assert.equal((await api().get('/api/samples?serviceId=svc-tot-nghiep')).body.samples.length, 2);
  assert.equal((await api().get('/api/samples?serviceId=svc-khong-co')).status, 400);
  assert.equal((await api().get('/api/reviews')).body.reviews.length, 3);
  const img = await api().get('/api/files/samples/smp-1.svg');
  assert.equal(img.status, 200);
  assert.match(img.headers['content-type'], /^image\/svg\+xml/);
  assert.equal(img.headers['x-content-type-options'], 'nosniff');
});

test('API seed run twice gives the same state', async () => {
  await seed();
  const a = (await api().get('/api/services')).body;
  await seed();
  const b = (await api().get('/api/services')).body;
  assert.deepEqual(a, b);
});
