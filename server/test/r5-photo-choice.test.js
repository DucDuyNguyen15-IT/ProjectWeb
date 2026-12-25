// R5 — photo choice (09-gallery.md): only the booking's customer, only that booking's previews, at most the package's 30.
import { test, beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import { api, seed, bearer } from './helpers.js';

beforeEach(seed);

const ids = (n, from = 1) => Array.from({ length: n }, (_, i) => `ph-${from + i}`);
const select = async (who, bookingId, photoIds) =>
  api()
    .put(`/api/bookings/${bookingId}/selection`)
    .set(await bearer(who))
    .send({ photoIds });
const gallery = async (bookingId, who = 'linh') => {
  const res = await api()
    .get(`/api/bookings/${bookingId}/gallery`)
    .set(await bearer(who));
  assert.equal(res.status, 200);
  return res.body.gallery;
};
const selectedIds = (g) => g.photos.filter((p) => p.selected).map((p) => p.id);

test('R5 choosing 31 photos gets 400 at fields.photoIds and saves nothing; 30 is accepted', async () => {
  const res = await select('linh', 'GS-1023', ids(31));
  assert.equal(res.status, 400);
  assert.equal(res.body.error.code, 'VALIDATION');
  assert.ok(res.body.error.fields.photoIds);
  const g = await gallery('GS-1023');
  assert.equal(g.maxSelect, 30);
  assert.equal(g.selectedCount, 0);
  assert.deepEqual(selectedIds(g), []);

  const ok = await select('linh', 'GS-1023', ids(30));
  assert.equal(ok.status, 200);
  assert.equal(ok.body.gallery.selectedCount, 30);
});

test('R5 a photo of another booking (ph-37 of GS-1021 into GS-1023) gets 400 and saves nothing', async () => {
  const res = await select('linh', 'GS-1023', ['ph-1', 'ph-37']);
  assert.equal(res.status, 400);
  assert.equal(res.body.error.code, 'VALIDATION');
  assert.ok(res.body.error.fields.photoIds);
  assert.equal((await gallery('GS-1023')).selectedCount, 0);
  assert.equal((await gallery('GS-1021')).selectedCount, 0);

  const ok = await select('linh', 'GS-1023', ['ph-1']);
  assert.equal(ok.status, 200);
  assert.deepEqual(selectedIds(ok.body.gallery), ['ph-1']);
});

test('R5 the same photo twice gets 400 at fields.photoIds', async () => {
  const res = await select('linh', 'GS-1023', ['ph-1', 'ph-1']);
  assert.equal(res.status, 400);
  assert.ok(res.body.error.fields.photoIds);
  assert.equal((await gallery('GS-1023')).selectedCount, 0);
});

test("R5 only the booking's customer chooses: admin and customer2 get 403, nothing saved", async () => {
  const admin = await select('thao', 'GS-1023', ['ph-1']);
  assert.equal(admin.status, 403);
  assert.equal(admin.body.error.code, 'FORBIDDEN');
  const other = await select('customer2', 'GS-1023', ['ph-1']);
  assert.equal(other.status, 403);
  assert.equal(other.body.error.code, 'FORBIDDEN');
  const staff = await select('tuan', 'GS-1023', ['ph-1']);
  assert.equal(staff.status, 403);
  assert.equal((await gallery('GS-1023', 'thao')).selectedCount, 0);

  const ok = await select('linh', 'GS-1023', ['ph-1']);
  assert.equal(ok.status, 200);
  assert.equal(ok.body.gallery.selectedCount, 1);
});

test('R5 Linh chooses 30 photos of GS-1023: 200, selectedCount 30, and the next choice replaces it', async () => {
  const res = await select('linh', 'GS-1023', ids(30));
  assert.equal(res.status, 200);
  assert.equal(res.body.gallery.bookingId, 'GS-1023');
  assert.equal(res.body.gallery.selectedCount, 30);
  assert.deepEqual(selectedIds(res.body.gallery), ids(30));
  const g = await gallery('GS-1023');
  assert.equal(g.selectedCount, 30);
  assert.deepEqual(selectedIds(g), ids(30));

  const again = await select('linh', 'GS-1023', ['ph-31', 'ph-32']);
  assert.equal(again.status, 200);
  assert.equal(again.body.gallery.selectedCount, 2);
  assert.deepEqual(selectedIds(await gallery('GS-1023')), ['ph-31', 'ph-32']);
});
