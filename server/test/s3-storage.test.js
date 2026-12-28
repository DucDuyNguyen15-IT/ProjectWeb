// Preview photos on S3: used when S3_BUCKET is set. S3Client.send is replaced here, so no test reaches AWS.
import { test, beforeEach, afterEach, mock } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { S3Client } from '@aws-sdk/client-s3';
import { api, seed, pool, config, bearer, JPEG } from './helpers.js';

const objects = new Map(); // key → {Body, ContentType, Bucket}
let failOnPut = 0; // the n-th PutObject fails; 0 = none

beforeEach(async () => {
  await seed();
  objects.clear();
  failOnPut = 0;
  let puts = 0;
  config.s3 = { bucket: 'test-bucket', region: 'ap-southeast-1', accessKeyId: 'test', secretAccessKey: 'test' };
  mock.method(S3Client.prototype, 'send', async ({ constructor, input }) => {
    if (constructor.name === 'PutObjectCommand') {
      puts += 1;
      if (puts === failOnPut) throw new Error('S3 is down');
      objects.set(input.Key, input);
      return {};
    }
    if (constructor.name === 'DeleteObjectCommand') {
      objects.delete(input.Key);
      return {};
    }
    const found = objects.get(input.Key);
    if (!found) throw Object.assign(new Error('missing'), { name: 'NoSuchKey' });
    return { Body: { transformToByteArray: async () => new Uint8Array(found.Body) } };
  });
});
afterEach(() => {
  mock.restoreAll();
  config.s3 = null;
});

const onDisk = () => fs.readdirSync(config.uploadDir).sort();
const upload = async (n) => {
  const req = api()
    .post('/api/bookings/GS-1023/previews')
    .set(await bearer('tuan'));
  for (let i = 0; i < n; i++) req.attach('photos', JPEG, { filename: `anh-${i}.jpg`, contentType: 'image/jpeg' });
  return req;
};
const open = async (id, who) =>
  api()
    .get(`/api/files/previews/${id}`)
    .set(await bearer(who));

test('S3 an uploaded photo goes to the bucket under a server-made name, not to the disk', async () => {
  const before = onDisk();
  const res = await upload(1);
  assert.equal(res.status, 201);
  const { rows } = await pool.query('SELECT storage_name FROM photos WHERE id = $1', [res.body.photos[0].id]);
  assert.match(rows[0].storage_name, /^[0-9a-f]{32}\.jpg$/);
  assert.deepEqual([...objects.keys()], [`previews/${rows[0].storage_name}`]);
  const [saved] = objects.values();
  assert.equal(saved.Bucket, 'test-bucket');
  assert.equal(saved.ContentType, 'image/jpeg');
  assert.equal(saved.ACL, undefined, 'never made public');
  assert.deepEqual(onDisk(), before);
});

test('S3 the owner reads the photo through the API; another customer gets 403 and S3 is not asked', async () => {
  const id = (await upload(1)).body.photos[0].id;
  const ok = await open(id, 'linh');
  assert.equal(ok.status, 200);
  assert.match(ok.headers['content-type'], /^image\/jpeg/);
  assert.equal(ok.headers['cache-control'], 'private, no-store');
  assert.deepEqual(ok.body, JPEG);

  const calls = S3Client.prototype.send.mock.callCount();
  assert.equal((await open(id, 'customer2')).status, 403);
  assert.equal(S3Client.prototype.send.mock.callCount(), calls);
});

test('S3 when one of three photos cannot be stored, none stays in the bucket or the database', async () => {
  const count = async () => (await pool.query('SELECT count(*)::int AS n FROM photos')).rows[0].n;
  const before = await count();
  failOnPut = 3;
  const res = await upload(3);
  assert.equal(res.status, 500);
  assert.doesNotMatch(res.text, /S3 is down/);
  assert.equal(S3Client.prototype.send.mock.calls.filter((c) => c.arguments[0].input.Body).length, 3);
  assert.equal(objects.size, 0);
  assert.equal(await count(), before);
});

test('S3 photos already on the disk still open, and a photo missing from both places is 404', async () => {
  assert.equal((await open('ph-1', 'linh')).status, 200);
  assert.equal(S3Client.prototype.send.mock.callCount(), 0);
  const id = (await upload(1)).body.photos[0].id;
  objects.clear();
  assert.equal((await open(id, 'linh')).status, 404);
});
