// The manager's week (04) and package editing (02). A booking keeps the package as it was when it was made (05).
import { test, beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import { api, seed, bearer, createGS1024, payDeposit } from './helpers.js';

beforeEach(seed);
const week = async (query = {}, who = 'thao') =>
  api()
    .get('/api/schedule/week')
    .query(query)
    .set(await bearer(who));
const edit = async (id, body, who = 'thao') =>
  api()
    .patch(`/api/packages/${id}`)
    .set(await bearer(who))
    .send(body);
const booking = async (id) =>
  (
    await api()
      .get(`/api/bookings/${id}`)
      .set(await bearer('linh'))
  ).body.booking;

test('WEEK starts on Monday of this week, has 7 days, and each day says the same as the daily schedule', async () => {
  const res = await week();
  assert.equal(res.status, 200);
  assert.equal(res.body.start, '2026-10-19');
  assert.equal(res.body.today, '2026-10-23');
  assert.deepEqual(
    res.body.days.map((d) => d.date),
    [19, 20, 21, 22, 23, 24, 25].map((d) => `2026-10-${d}`),
  );
  for (const day of res.body.days) {
    const one = await api()
      .get(`/api/schedule?date=${day.date}`)
      .set(await bearer('thao'));
    const rows = day.rows.map((r) => ({
      ...r,
      busy: r.busy.map(({ start, end, label }) => ({ start, end, label })),
    }));
    assert.deepEqual(rows, one.body.rows);
  }
});

test('WEEK a paid booking shows with its id, an unpaid one does not; a fixed busy time has no id', async () => {
  const busy = async (id) => (await week()).body.days[5].rows.find((r) => r.resourceId === id).busy;
  await createGS1024();
  assert.deepEqual(await busy('room-b'), []);
  await payDeposit();
  assert.deepEqual(await busy('room-b'), [
    { start: '14:00', end: '16:00', label: 'GS-1024 · Linh', bookingId: 'GS-1024' },
  ]);
  assert.equal((await busy('u-mai'))[0].bookingId, null);
});

test('WEEK another start is used as given; wrong dates get 400; only the admin sees it', async () => {
  assert.equal((await week({ start: '2026-12-28' })).body.days[6].date, '2027-01-03');
  for (const start of ['2026-02-30', 'x', "' OR '1'='1"]) {
    const res = await week({ start });
    assert.equal(res.status, 400);
    assert.ok(res.body.error.fields.start);
  }
  for (const who of ['linh', 'tuan', 'superadmin']) assert.equal((await week({}, who)).status, 403);
  assert.equal((await api().get('/api/schedule/week')).status, 401);
});

test('PACKAGE a new price is what customers see and what the next booking costs', async () => {
  const res = await edit('pkg-tn-premium', { price: 2000000, name: ' Gói Premium mới ' });
  assert.equal(res.status, 200);
  assert.equal(res.body.package.name, 'Gói Premium mới');
  assert.equal(res.body.package.durationMinutes, 120, 'a field that was not sent stays');
  const { services } = (await api().get('/api/services')).body;
  assert.deepEqual(
    services.flatMap((s) => s.packages).find((p) => p.id === 'pkg-tn-premium'),
    res.body.package,
  );
  assert.equal((await createGS1024()).deposit, 600000);
});

test('PACKAGE a booking made before the change keeps its price, name, length and photo count', async () => {
  await createGS1024();
  const [b, old] = [await booking('GS-1024'), await booking('GS-1023')];
  const res = await edit('pkg-tn-premium', {
    name: 'Tên khác',
    price: 5000000,
    durationMinutes: 60,
    editedPhotos: 1,
    includes: ['Một dòng'],
  });
  assert.equal(res.status, 200);
  assert.deepEqual(await booking('GS-1024'), b);
  assert.deepEqual(await booking('GS-1023'), old);
  const gallery = await api()
    .get('/api/bookings/GS-1023/gallery')
    .set(await bearer('linh'));
  assert.equal(gallery.body.gallery?.maxSelect ?? gallery.body.maxSelect, 30);
});

test('PACKAGE wrong values get 400 per field and change nothing; other roles 403; an unknown package 404', async () => {
  const before = (await api().get('/api/services')).body;
  const wrong = {
    name: ['', 5, 'x', 'x'.repeat(101), 'a\u0000b'],
    price: [0, 19999, 10000001, '1800000', 20000.5, null],
    durationMinutes: [29, 601, '60'],
    editedPhotos: [0, 201, 1.5],
    includes: [[], 'x', [''], [5], Array(11).fill('x'), ['x'.repeat(101)]],
  };
  for (const [field, values] of Object.entries(wrong))
    for (const v of values) {
      const res = await edit('pkg-tn-premium', { [field]: v });
      assert.equal(res.status, 400, `${field} = ${JSON.stringify(v)}`);
      assert.deepEqual(Object.keys(res.body.error.fields), [field]);
    }
  assert.ok((await edit('pkg-tn-premium', { id: 'x', serviceId: 'y' })).body.error.fields.body);
  for (const who of ['linh', 'tuan', 'superadmin'])
    assert.equal((await edit('pkg-tn-premium', { price: 20000 }, who)).status, 403);
  assert.equal((await edit("x' OR '1'='1", { price: 20000 })).status, 404);
  assert.deepEqual((await api().get('/api/services')).body, before);
});
