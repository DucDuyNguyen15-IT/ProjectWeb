// GET /api/availability (04-schedule.md): free start times for a customer, and nothing about who is busy.
import { test, beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import { api, seed, bearer, createGS1024, payDeposit } from './helpers.js';

beforeEach(seed);

const ask = async (query, who = 'linh') =>
  api()
    .get('/api/availability')
    .query(query)
    .set(await bearer(who));
const hours = (from, to) => Array.from({ length: to - from + 1 }, (_, i) => `${String(from + i).padStart(2, '0')}:00`);
const PREMIUM = { packageId: 'pkg-tn-premium', from: '2026-10-24' };

test('FREE with makeup, the morning Mai is busy is not offered; without makeup it is', async () => {
  const withMakeup = await ask({ ...PREMIUM, extraIds: 'ex-makeup' });
  assert.equal(withMakeup.status, 200);
  assert.equal(withMakeup.body.days.length, 7);
  assert.deepEqual(withMakeup.body.days[0], { date: '2026-10-24', starts: hours(13, 17) });
  assert.equal(withMakeup.body.days[6].date, '2026-10-30');
  assert.deepEqual((await ask(PREMIUM)).body.days[0].starts, hours(8, 18));
});

test('FREE a paid deposit takes the time away; an unpaid booking does not', async () => {
  await createGS1024(); // Tuấn and Phòng B 14:00–16:00, while Hà and Phòng A are busy then too
  assert.deepEqual((await ask(PREMIUM)).body.days[0].starts, hours(8, 18));
  assert.equal((await payDeposit()).status, 200);
  assert.deepEqual((await ask(PREMIUM)).body.days[0].starts, [...hours(8, 12), '17:00', '18:00']);
});

test('FREE every offered time is accepted by the clash check the admin uses', async () => {
  const { starts } = (await ask({ ...PREMIUM, extraIds: 'ex-makeup' })).body.days[0];
  for (const start of starts) {
    const h = Number(start.slice(0, 2));
    const slot = (staffId, roomId) => ({
      date: '2026-10-24',
      makeup: { start, end: `${h + 1}:00`, staffId: 'u-mai' },
      shoot: { start: `${h + 1}:00`, end: `${h + 3}:00`, staffId, roomId },
    });
    const answers = [];
    for (const [staff, room] of [
      ['u-tuan', 'room-b'],
      ['u-tuan', 'room-a'],
      ['u-ha', 'room-b'],
      ['u-ha', 'room-a'],
    ]) {
      const res = await api()
        .post('/api/schedule/check')
        .set(await bearer('thao'))
        .send(slot(staff, room));
      assert.equal(res.status, 200);
      answers.push(res.body.available);
    }
    assert.ok(answers.includes(true), start);
  }
});

test('FREE without from it starts today, with only the hours still to come; a long package fits fewer times', async () => {
  const today = (await ask({ packageId: 'pkg-tn-premium' })).body.days[0];
  assert.deepEqual(today, { date: '2026-10-23', starts: hours(15, 18) }); // APP_NOW is 14:00
  const long = await ask({ packageId: 'pkg-ky-yeu-tron-ngay', from: '2026-10-26' });
  assert.deepEqual(long.body.days[0].starts, hours(8, 12));
});

test('FREE the answer names no staff, room, booking or customer', async () => {
  const { text } = await ask({ ...PREMIUM, extraIds: 'ex-makeup' });
  assert.doesNotMatch(text, /Mai|Tuấn|Hà|Phòng|12A1|GS-|u-|room-/);
});

test('FREE wrong input gets 400 per field; no token 401; other roles 403', async () => {
  for (const [query, field] of [
    [{}, 'packageId'],
    [{ packageId: "x' OR '1'='1" }, 'packageId'],
    [{ ...PREMIUM, extraIds: 'ex-khong-co' }, 'extraIds'],
    [{ ...PREMIUM, from: '2026-02-30' }, 'from'],
    [{ ...PREMIUM, from: '2026-10-22' }, 'from'],
  ]) {
    const res = await ask(query);
    assert.equal(res.status, 400, JSON.stringify(query));
    assert.ok(res.body.error.fields[field], field);
  }
  assert.equal((await api().get('/api/availability').query(PREMIUM)).status, 401);
  for (const who of ['thao', 'tuan', 'superadmin']) assert.equal((await ask(PREMIUM, who)).status, 403);
});
