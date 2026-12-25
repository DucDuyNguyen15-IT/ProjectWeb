// G1 — the sample photos of the home page: JPEG files kept in the server's source, found through the database row.
import { test, before } from 'node:test';
import assert from 'node:assert/strict';
import { api, pool, seed } from './helpers.js';

before(seed);

test('samples: every imageUrl is a JPEG served with nosniff', async () => {
  const { samples } = (await api().get('/api/samples')).body;
  assert.equal(samples.length, 5);
  for (const s of samples) {
    assert.equal(s.imageUrl, `/api/files/samples/${s.id}.jpg`);
    assert.doesNotMatch(s.alt, /Hình minh họa/);
    const img = await api().get(s.imageUrl);
    assert.equal(img.status, 200, s.id);
    assert.match(img.headers['content-type'], /^image\/jpeg/);
    assert.equal(img.headers['x-content-type-options'], 'nosniff');
    assert.deepEqual([...img.body.subarray(0, 3)], [0xff, 0xd8, 0xff]);
  }
});

test('samples: bad names and a row without a file get 404 JSON', async () => {
  await pool.query(`INSERT INTO samples VALUES ('smp-99', 'svc-ky-yeu', 'x', 'x', 99)`);
  for (const f of ['smp-99.jpg', 'smp-12345.jpg', 'smp-1.png', '..%2Fsmp-1.jpg', '..%2F..%2Fapp.js']) {
    const res = await api().get(`/api/files/samples/${f}`);
    assert.equal(res.status, 404, f);
    assert.equal(res.body.error.code, 'NOT_FOUND', f);
    assert.doesNotMatch(res.text, /assets|ENOENT/, f);
  }
});
