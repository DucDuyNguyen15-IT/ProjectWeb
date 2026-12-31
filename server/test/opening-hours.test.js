// PA#6 — the opening hours the superadmin saves are the ones every time check uses (03, 04; G11).
import { test, beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import { api, seed, bearer, createGS1024, startPayment, vnpResult, P1 } from './helpers.js';

beforeEach(seed);

const setHours = async (open, close) => {
  const res = await api()
    .put('/api/settings')
    .set(await bearer('superadmin'))
    .send({ openingHours: { open, close }, reminderHoursBefore: 24 });
  assert.equal(res.status, 200, res.text);
};
const post = async (who, url, body) =>
  api()
    .post(url)
    .set(await bearer(who))
    .send(body);
const shoot = (start, end, date = '2026-10-25') => ({
  date,
  shoot: { start, end, staffId: 'u-tuan', roomId: 'room-a' },
});
const request = (preferredTime) => ({ serviceId: 'svc-chan-dung', preferredDate: '2026-10-25', preferredTime });
const early = 'Giờ phải trong giờ mở cửa 10:00–18:00.';
const late = 'Giờ kết thúc không được sau 18:00.';

test('G11 a time outside the saved hours is refused in every place that takes a time', async () => {
  const booking = await createGS1024();
  await setHours('10:00', '18:00');
  const move = async (body) =>
    api()
      .patch(`/api/bookings/${booking.id}`)
      .set(await bearer('thao'))
      .send(body);
  for (const [what, send] of [
    ['check', (body) => post('thao', '/api/schedule/check', body)],
    ['proposal', (body) => post('thao', '/api/conversations/c-khoa/proposals', body)],
    ['reschedule', move],
  ]) {
    const before = await send(shoot('08:00', '10:00'));
    assert.equal(before.status, 400, what);
    assert.deepEqual(before.body.error.fields, { 'shoot.start': early }, what);
    const after = await send(shoot('17:00', '19:00'));
    assert.equal(after.status, 400, what);
    assert.deepEqual(after.body.error.fields, { 'shoot.end': late }, what);
    assert.ok((await send(shoot('10:00', '12:00'))).status < 300, `${what}: from opening`);
  }
  const refused = await post('linh', '/api/conversations/c-linh/requests', request('09:00'));
  assert.equal(refused.status, 400);
  assert.deepEqual(refused.body.error.fields, { preferredTime: early });
  assert.equal((await post('linh', '/api/conversations/c-linh/requests', request('10:00'))).status, 201);
});

test('G11 longer hours are allowed, offered to the customer and suggested to the admin', async () => {
  await setHours('06:30', '22:00');
  assert.equal((await post('thao', '/api/schedule/check', shoot('06:30', '08:00'))).body.available, true);
  assert.equal((await post('thao', '/api/schedule/check', shoot('20:00', '22:00'))).body.available, true);
  const free = await api()
    .get('/api/availability?packageId=pkg-tn-premium&from=2026-10-25')
    .set(await bearer('linh'));
  // Whole hours: the first one after 06:30, the last one that ends by 22:00.
  assert.equal(free.body.days[0].starts[0], '07:00');
  assert.equal(free.body.days[0].starts.at(-1), '20:00');
});

test('G11 suggestions and the one-click confirmation stay inside shorter hours', async () => {
  // Before the change, 13:00 and 14:00 were the nearest free times on 24/10.
  await setHours('14:00', '19:00');
  const clash = await post('thao', '/api/schedule/check', shoot('14:00', '16:00', '2026-10-24'));
  assert.equal(clash.status, 200);
  const all = await api()
    .get('/api/availability?packageId=pkg-tn-premium&extraIds=ex-makeup&from=2026-10-24')
    .set(await bearer('linh'));
  assert.deepEqual(all.body.days[0].starts, ['14:00', '15:00', '16:00']);
  assert.equal(clash.body.available, false);
  assert.ok(clash.body.suggestions.length);
  for (const s of clash.body.suggestions) assert.ok(s.shoot.start >= '14:00' && s.shoot.end <= '19:00', s.shoot.start);
});

test('G11 a request made before the hours changed is not confirmed outside them', async () => {
  const asked = await post('linh', '/api/conversations/c-linh/requests', {
    ...request('09:00'),
    serviceId: 'svc-tot-nghiep',
    packageId: 'pkg-tn-premium',
  });
  assert.equal(asked.status, 201);
  await setHours('10:00', '18:00');
  const { body } = await api()
    .get('/api/conversations/c-linh/pending-request')
    .set(await bearer('thao'));
  assert.equal(body.pending.available, false);
  assert.equal(body.pending.slot.shoot.start, '10:00');
});

test('G11 a booking made before the hours changed keeps its time and can still be deposited', async () => {
  const booking = await createGS1024(); // P1: 13:00–16:00
  await setHours('17:00', '22:00');
  const { payment } = await startPayment('linh', booking.id, 'deposit');
  const paid = await post('linh', '/api/payments/vnpay-return', vnpResult(payment));
  assert.equal(paid.body.booking.status, 'Đã đặt lịch');
  const { body } = await api()
    .get(`/api/bookings/${booking.id}`)
    .set(await bearer('linh'));
  assert.equal(body.booking.shoot.start, P1.shoot.start);
});

test('G11 anyone can read the hours in force, and only the hours', async () => {
  assert.deepEqual((await api().get('/api/opening-hours')).body, { openingHours: { open: '08:00', close: '20:00' } });
  await setHours('09:00', '21:00');
  assert.deepEqual((await api().get('/api/opening-hours')).body, { openingHours: { open: '09:00', close: '21:00' } });
});
