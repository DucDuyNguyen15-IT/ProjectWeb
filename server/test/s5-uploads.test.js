// S5 — uploads have limits (08-jobs.md, 11-files.md): size, real type by first bytes, server-made names, all-or-nothing.
import { test, beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { api, seed, pool, config, bearer, JPEG, PNG } from './helpers.js';

beforeEach(seed);

const serverDir = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const LIMIT = 5242880;
const HTML = Buffer.from('<!DOCTYPE html><html><body><script>alert(1)</script></body></html>');

const stored = () => fs.readdirSync(config.uploadDir, { recursive: true }).map(String).sort();
const previewCount = async () => {
  const res = await api()
    .get('/api/bookings/GS-1023/gallery')
    .set(await bearer('thao'));
  assert.equal(res.status, 200);
  return res.body.gallery.photos.length;
};
// files: [[buffer, filename, contentType], ...]
const upload = async (files) => {
  const req = api()
    .post('/api/bookings/GS-1023/previews')
    .set(await bearer('tuan'));
  // filepath, not filename: form-data cuts the path out of filename, so a ../ name would never reach the server.
  for (const [buf, filename, contentType = 'image/jpeg'] of files)
    req.attach('photos', buf, { filepath: filename, contentType });
  return req;
};
const assertNothingStored = async (count, files) => {
  assert.equal(await previewCount(), count);
  assert.deepEqual(stored(), files);
};

test('S5 a file one byte over 5 MB is refused with the error shape and nothing is stored', async () => {
  assert.ok(path.isAbsolute(config.uploadDir));
  const count = await previewCount();
  const files = stored();
  const big = Buffer.concat([JPEG.subarray(0, 11), Buffer.alloc(LIMIT + 1 - 11, 1)]);
  assert.equal(big.length, LIMIT + 1);
  const res = await upload([[big, 'GS-1023-raw.jpg']]);
  assert.ok([400, 413].includes(res.status), `${res.status} ${res.text}`);
  assert.ok(res.body.error.code);
  assert.ok(res.body.error.message);
  if (res.status === 400) assert.ok(res.body.error.fields.photos);
  await assertNothingStored(count, files);

  const ok = await upload([[JPEG, 'GS-1023-037.jpg']]);
  assert.equal(ok.status, 201);
  assert.equal(ok.body.previewCount, count + 1);
});

test('S5 an HTML file named photo.jpg sent as image/jpeg gets 400 at fields.photos, nothing stored', async () => {
  const count = await previewCount();
  const files = stored();
  const res = await upload([[HTML, 'photo.jpg', 'image/jpeg']]);
  assert.equal(res.status, 400);
  assert.equal(res.body.error.code, 'VALIDATION');
  assert.ok(res.body.error.fields.photos);
  await assertNothingStored(count, files);

  const ok = await upload([[PNG, 'GS-1023-038.png', 'image/png']]);
  assert.equal(ok.status, 201);
});

test('S5 a real JPEG named ../../index.js is stored under a server-made name inside UPLOAD_DIR', async () => {
  const targets = [
    path.join(serverDir, 'index.js'),
    path.join(serverDir, '..', 'index.js'),
    path.resolve(config.uploadDir, '../../index.js'),
    path.resolve(config.uploadDir, '../index.js'),
  ];
  const existed = targets.map((t) => fs.existsSync(t));
  const files = stored();

  const res = await upload([[JPEG, '../../index.js', 'image/jpeg']]);
  assert.equal(res.status, 201);
  const photo = res.body.photos[0];
  assert.equal(photo.name, '../../index.js');

  const { rows } = await pool.query('SELECT storage_name FROM photos WHERE id = $1', [photo.id]);
  assert.equal(rows.length, 1);
  const name = rows[0].storage_name;
  assert.notEqual(name, '../../index.js');
  assert.match(name, /^[0-9a-f]{32}\.(jpg|png|webp)$/);
  assert.ok(fs.existsSync(path.join(config.uploadDir, name)), 'file is in UPLOAD_DIR');
  assert.deepEqual(stored(), [...files, name].sort());
  assert.deepEqual(
    targets.map((t) => fs.existsSync(t)),
    existed,
    'no index.js was created',
  );

  const file = await api()
    .get(`/api/files/previews/${photo.id}`)
    .set(await bearer('tuan'));
  assert.equal(file.status, 200);
  assert.match(file.headers['content-type'], /^image\/jpeg/);
  assert.doesNotMatch(file.headers['content-type'], /html/);
  assert.equal(file.headers['x-content-type-options'], 'nosniff');
});

test('S5 one good and one bad file in the same request: 400 and neither is stored', async () => {
  const count = await previewCount();
  const files = stored();
  const res = await upload([
    [JPEG, 'GS-1023-037.jpg', 'image/jpeg'],
    [Buffer.from('%PDF-1.4\n%fake pdf\n'), 'hop-dong.pdf', 'application/pdf'],
  ]);
  assert.equal(res.status, 400);
  assert.equal(res.body.error.code, 'VALIDATION');
  assert.ok(res.body.error.fields.photos);
  await assertNothingStored(count, files);

  const ok = await upload([
    [JPEG, 'GS-1023-037.jpg'],
    [PNG, 'GS-1023-038.png', 'image/png'],
  ]);
  assert.equal(ok.status, 201);
  assert.equal(ok.body.photos.length, 2);
  assert.equal(ok.body.previewCount, count + 2);
});

test('S5 21 files in one request get 400 and nothing is stored; 20 are accepted', async () => {
  const count = await previewCount();
  const files = stored();
  const many = (n) => Array.from({ length: n }, (_, i) => [JPEG, `GS-1023-${100 + i}.jpg`]);
  const res = await upload(many(21));
  assert.equal(res.status, 400);
  assert.equal(res.body.error.code, 'VALIDATION');
  assert.ok(res.body.error.fields.photos);
  await assertNothingStored(count, files);

  const ok = await upload(many(20));
  assert.equal(ok.status, 201);
  assert.equal(ok.body.previewCount, count + 20);
});

test('S5 a preview path with ../ gets 404; a real preview answers as an image with nosniff', async () => {
  const linh = await bearer('linh');
  for (const p of ['..%2F..%2Fpackage.json', '..%2F..%2F.env', 'ph-1.svg', '%2E%2E%2Fsrc%2Fapp.js']) {
    const res = await api().get(`/api/files/previews/${p}`).set(linh);
    assert.equal(res.status, 404, p);
    assert.doesNotMatch(res.headers['content-type'] ?? '', /html/, p);
  }
  const ok = await api().get('/api/files/previews/ph-1').set(linh);
  assert.equal(ok.status, 200);
  assert.match(ok.headers['content-type'], /^image\/(png|jpeg|webp)/);
  assert.equal(ok.headers['x-content-type-options'], 'nosniff');
});
