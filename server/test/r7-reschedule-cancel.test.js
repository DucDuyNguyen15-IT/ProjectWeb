// R7 — moving a booking gets the R1 check; cancelling frees people and room (05-bookings.md, 04-schedule.md).
import { test, beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import { api, seed, bearer, createGS1024, payDeposit, P1 } from './helpers.js';

beforeEach(seed);

const patch = async (id, body) =>
  api()
    .patch(`/api/bookings/${id}`)
    .set(await bearer('thao'))
    .send(body);
const check = async (body) =>
  api()
    .post('/api/schedule/check')
    .set(await bearer('thao'))
    .send(body);
const schedule = async (date) =>
  api()
    .get(`/api/schedule?date=${date}`)
    .set(await bearer('thao'));
const busyOf = (res, id) => res.body.rows.find((r) => r.resourceId === id).busy;
const conflict = (res) => {
  assert.equal(res.status, 409, res.text);
  assert.equal(res.body.error.code, 'CONFLICT');
};

test('R7 moving GS-1024 to make-up 09:00 with Mai is refused with 409 naming Mai 08:00–12:00; a free time is saved', async () => {
  await createGS1024();
  const bad = await patch('GS-1024', {
    date: '2026-10-24',
    makeup: { start: '09:00', end: '10:00', staffId: 'u-mai' },
    shoot: { start: '10:00', end: '12:00', staffId: 'u-tuan', roomId: 'room-b' },
  });
  conflict(bad);
  assert.ok(bad.body.error.message.includes('Mai'), bad.body.error.message);
  assert.ok(bad.body.error.message.includes('08:00–12:00'), bad.body.error.message);
  const kept = await api()
    .get('/api/bookings/GS-1024')
    .set(await bearer('thao'));
  assert.equal(kept.body.booking.makeup.start, '13:00');

  const ok = await patch('GS-1024', {
    date: '2026-10-24',
    makeup: { start: '15:00', end: '16:00', staffId: 'u-mai' },
    shoot: { start: '16:00', end: '18:00', staffId: 'u-tuan', roomId: 'room-b' },
  });
  assert.equal(ok.status, 200);
  assert.equal(ok.body.booking.makeup.start, '15:00');
  assert.equal(ok.body.booking.shoot.end, '18:00');
  assert.equal(ok.body.booking.status, 'Chờ cọc 30%');
});

test('R7 moving into a room held by another booking is refused with the room in the reason', async () => {
  const bad = await patch('GS-1022', {
    date: '2026-10-24',
    makeup: null,
    shoot: { start: '14:00', end: '17:00', staffId: 'u-ha', roomId: 'room-a' },
  });
  conflict(bad);
  assert.ok(bad.body.error.message.includes('Phòng A'), bad.body.error.message);
  assert.ok(bad.body.error.message.includes('14:00–16:00'), bad.body.error.message);
  const ok = await patch('GS-1022', {
    date: '2026-10-31',
    makeup: null,
    shoot: { start: '13:00', end: '16:00', staffId: 'u-ha', roomId: 'room-a' },
  });
  assert.equal(ok.status, 200);
});

test('R7 a deposited booking blocks a move onto its slot, but not its own move', async () => {
  await createGS1024();
  assert.equal((await payDeposit('GS-1024')).status, 200);
  const bad = await patch('GS-1022', {
    date: '2026-10-24',
    makeup: null,
    shoot: { start: '14:00', end: '16:00', staffId: 'u-tuan', roomId: 'room-b' },
  });
  conflict(bad);
  assert.ok(bad.body.error.message.includes('Tuấn'), bad.body.error.message);
  // GS-1024 moving one hour later overlaps only itself: allowed.
  const own = await patch('GS-1024', {
    date: '2026-10-24',
    makeup: { start: '14:00', end: '15:00', staffId: 'u-mai' },
    shoot: { start: '15:00', end: '17:00', staffId: 'u-tuan', roomId: 'room-b' },
  });
  assert.equal(own.status, 200);
  assert.equal(own.body.booking.status, 'Đã đặt lịch');
  const s = await schedule('2026-10-24');
  assert.ok(busyOf(s, 'room-b').some((b) => b.start === '15:00' && b.end === '17:00'));
  assert.ok(!busyOf(s, 'room-b').some((b) => b.start === '14:00' && b.end === '16:00'), 'old slot released');
});

test('R7 cancelling GS-1023 frees Tuấn and Phòng A on 10/10/2026', async () => {
  const slot = {
    date: '2026-10-10',
    makeup: null,
    shoot: { start: '08:00', end: '10:00', staffId: 'u-tuan', roomId: 'room-a' },
  };
  const before = await schedule('2026-10-10');
  assert.equal(before.status, 200);
  assert.ok(busyOf(before, 'u-tuan').some((b) => b.label.includes('GS-1023')));
  assert.equal((await check(slot)).body.available, false);

  const c = await api()
    .post('/api/bookings/GS-1023/cancel')
    .set(await bearer('thao'))
    .send({ reason: 'Khách xin hủy buổi chụp ngoại cảnh.' });
  assert.equal(c.status, 200);
  assert.equal(c.body.booking.status, 'Đã hủy');
  assert.equal(c.body.booking.cancelReason, 'Khách xin hủy buổi chụp ngoại cảnh.');

  const after = await schedule('2026-10-10');
  assert.deepEqual(busyOf(after, 'u-tuan'), []);
  assert.deepEqual(busyOf(after, 'room-a'), []);
  const free = await check(slot);
  assert.equal(free.status, 200);
  assert.equal(free.body.available, true);
});

test('R7 cancelling a deposited GS-1024 makes 13:00 on 24/10 available again', async () => {
  await createGS1024();
  await payDeposit('GS-1024');
  assert.equal((await check(P1)).body.available, false);
  const c = await api()
    .post('/api/bookings/GS-1024/cancel')
    .set(await bearer('thao'))
    .send({ reason: 'Khách đổi kế hoạch.' });
  assert.equal(c.status, 200);
  const s = await schedule('2026-10-24');
  assert.ok(!JSON.stringify(s.body.rows).includes('GS-1024'), 'schedule no longer lists GS-1024');
  const free = await check(P1);
  assert.equal(free.body.available, true);
  assert.deepEqual(free.body.clashes, []);
});
