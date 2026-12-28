// A package says what the shoot is like, and the admin writes it (02-catalog.md).
import { test, beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import { api, seed, bearer } from './helpers.js';

beforeEach(seed);
const packages = async () => (await api().get('/api/services')).body.services.flatMap((s) => s.packages);
const edit = async (description, who = 'thao') =>
  api()
    .patch('/api/packages/pkg-tn-premium')
    .set(await bearer(who))
    .send({ description });

test('PACKAGE every package tells a visitor what the shoot is like', async () => {
  const all = await packages();
  assert.equal(all.length, 6);
  for (const p of all) assert.ok(p.description.length >= 10 && p.description.length <= 600, p.id);
});

test('PACKAGE the admin rewrites a description, line breaks and markup stay plain text', async () => {
  const text = "Dòng một.\nDòng hai <script>alert(1)</script> ' OR 1=1 --";
  const res = await edit(`  ${text}  `);
  assert.equal(res.status, 200);
  assert.equal(res.body.package.description, text);
  assert.equal(res.body.package.price, 1800000);
  assert.equal((await packages()).find((p) => p.id === 'pkg-tn-premium').description, text);
});

test('PACKAGE a wrong description gets 400 and changes nothing; only the admin may write one', async () => {
  const before = await packages();
  for (const v of [
    '',
    'ngắn',
    ' '.repeat(50),
    'x'.repeat(601),
    5,
    null,
    ['Một mô tả đủ dài'],
    'Có ký tự lạ \u0000 ở đây',
  ]) {
    const res = await edit(v);
    assert.equal(res.status, 400, JSON.stringify(v));
    assert.deepEqual(Object.keys(res.body.error.fields), ['description']);
  }
  assert.equal((await edit('Khách tự viết mô tả gói', 'linh')).status, 403);
  assert.deepEqual(await packages(), before);
});
