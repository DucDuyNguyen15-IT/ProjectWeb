// R1 — clash check by person and room (04-schedule.md, 03-conversations.md).
import { test, beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import { api, seed, bearer, createGS1024, payDeposit, P1 } from './helpers.js';

beforeEach(seed);

const AT_0900 = {
  date: '2026-10-24',
  makeup: { start: '09:00', end: '10:00', staffId: 'u-mai' },
  shoot: { start: '10:00', end: '12:00', staffId: 'u-tuan', roomId: 'room-b' },
};
const check = async (body) =>
  api()
    .post('/api/schedule/check')
    .set(await bearer('thao'))
    .send(body);
const toBody = (s) => ({
  date: s.date,
  makeup: s.makeup && { start: s.makeup.start, end: s.makeup.end, staffId: s.makeup.staffId },
  shoot: { start: s.shoot.start, end: s.shoot.end, staffId: s.shoot.staffId, roomId: s.shoot.roomId },
});

test('R1 make-up with Mai at 09:00 clashes, names Mai and 08:00–12:00 and offers a free time', async () => {
  const res = await check(AT_0900);
  assert.equal(res.status, 200);
  assert.equal(res.body.available, false);
  assert.ok(res.body.summary.includes('Mai'), res.body.summary);
  assert.ok(res.body.summary.includes('08:00–12:00'), res.body.summary);
  const mai = res.body.clashes.find((c) => c.resourceId === 'u-mai');
  assert.ok(mai, 'a clash row for Mai');
  assert.equal(mai.busyStart, '08:00');
  assert.equal(mai.busyEnd, '12:00');
  assert.ok(mai.reason.includes('Mai'));
  assert.ok(res.body.suggestions.length >= 1, 'offers a free time');
  // The offered time really is free.
  const again = await check(toBody(res.body.suggestions[0]));
  assert.equal(again.status, 200);
  assert.equal(again.body.available, true);
});

test('R1 make-up 13:00–14:00 with Mai and the shoot 14:00–16:00 with Tuấn in Phòng B are free', async () => {
  const res = await check(P1);
  assert.equal(res.status, 200);
  assert.equal(res.body.available, true);
  assert.deepEqual(res.body.clashes, []);
  assert.deepEqual(res.body.suggestions, []);
  assert.equal(typeof res.body.summary, 'string');
});

test('R1 a proposal at 09:00 is refused with 409 naming Mai and 08:00–12:00; 13:00 is accepted', async () => {
  const bad = await api()
    .post('/api/conversations/c-linh/proposals')
    .set(await bearer('thao'))
    .send(AT_0900);
  assert.equal(bad.status, 409);
  assert.equal(bad.body.error.code, 'CONFLICT');
  assert.ok(bad.body.error.message.includes('Mai'), bad.body.error.message);
  assert.ok(bad.body.error.message.includes('08:00–12:00'), bad.body.error.message);
  const ok = await api()
    .post('/api/conversations/c-linh/proposals')
    .set(await bearer('thao'))
    .send(P1);
  assert.equal(ok.status, 201);
  assert.equal(ok.body.proposal.status, 'Chờ khách trả lời');
});

test('R1 a booking in Chờ cọc 30% does not block; once Đã đặt lịch it blocks its people and room', async () => {
  const booking = await createGS1024();
  assert.equal(booking.status, 'Chờ cọc 30%');
  const before = await check(P1);
  assert.equal(before.status, 200);
  assert.equal(before.body.available, true);

  const paid = await payDeposit('GS-1024');
  assert.equal(paid.status, 200);
  assert.equal(paid.body.booking.status, 'Đã đặt lịch');

  const after = await check(P1);
  assert.equal(after.status, 200);
  assert.equal(after.body.available, false);
  assert.ok(after.body.summary.includes('Mai'), after.body.summary);
  const ids = after.body.clashes.map((c) => c.resourceId);
  assert.ok(ids.includes('u-mai'));
  assert.ok(ids.includes('u-tuan'));
  assert.ok(ids.includes('room-b'));

  // Phòng B alone, with another photographer, is still held by GS-1024.
  const room = await check({
    date: '2026-10-24',
    makeup: null,
    shoot: { start: '14:00', end: '16:00', staffId: 'u-ha', roomId: 'room-b' },
  });
  assert.equal(room.body.available, false);
  assert.ok(room.body.clashes.some((c) => c.resourceId === 'room-b'));
});

test('R1 the schedule shows the fixed busy times and a deposited booking', async () => {
  const s = await api()
    .get('/api/schedule?date=2026-10-24')
    .set(await bearer('thao'));
  assert.equal(s.status, 200);
  const busy = (rows, id) => rows.find((r) => r.resourceId === id).busy;
  assert.deepEqual(
    busy(s.body.rows, 'u-mai').map((b) => `${b.start}–${b.end}`),
    ['08:00–12:00'],
  );
  assert.deepEqual(busy(s.body.rows, 'room-b'), []);

  await createGS1024();
  await payDeposit('GS-1024');
  const after = await api()
    .get('/api/schedule?date=2026-10-24')
    .set(await bearer('thao'));
  assert.equal(after.status, 200);
  assert.ok(
    busy(after.body.rows, 'room-b').some(
      (b) => b.start === '14:00' && b.end === '16:00' && b.label.includes('GS-1024'),
    ),
  );
  assert.ok(busy(after.body.rows, 'u-mai').some((b) => b.start === '13:00' && b.end === '14:00'));
});
