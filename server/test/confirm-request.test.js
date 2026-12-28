// The manager confirms the time a customer asked for in one step (03-conversations.md). R1–R4 still hold.
import { test, beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import { api, seed, pool, bearer, createGS1024, payDeposit } from './helpers.js';

beforeEach(seed);
const REQUEST = {
  serviceId: 'svc-tot-nghiep',
  packageId: 'pkg-tn-premium',
  preferredDate: '2026-10-24',
  preferredTime: '13:00',
  extraIds: ['ex-makeup'],
  note: 'Có bố mẹ đi cùng',
};
const ask = async (extra = {}, who = 'linh', conv = 'c-linh') => {
  const res = await api()
    .post(`/api/conversations/${conv}/requests`)
    .set(await bearer(who))
    .send({ ...REQUEST, ...extra });
  assert.equal(res.status, 201);
  return res.body.message.id;
};
const pending = async (who = 'thao', conv = 'c-linh') =>
  api()
    .get(`/api/conversations/${conv}/pending-request`)
    .set(await bearer(who));
const confirm = async (id, body = {}, who = 'thao', conv = 'c-linh') =>
  api()
    .post(`/api/conversations/${conv}/requests/${id}/confirm`)
    .set(await bearer(who))
    .send(body);
const conversation = async () =>
  (
    await api()
      .get('/api/conversations/c-linh')
      .set(await bearer('linh'))
  ).body.conversation;
const bookings = async () => (await pool.query('SELECT count(*)::int AS n FROM bookings')).rows[0].n;

test('CONFIRM the manager sees staff and room already chosen, and one step makes the booking to pay for', async () => {
  assert.deepEqual((await pending()).body, { pending: null });
  const id = await ask();
  const { pending: p } = (await pending()).body;
  assert.equal(p.messageId, id);
  assert.equal(p.available, true);
  assert.equal(p.reason, null);
  assert.deepEqual(p.package, { id: 'pkg-tn-premium', name: 'Gói Tốt nghiệp Premium', price: 1800000 });
  assert.equal(p.slot.makeup.staffName, 'Mai');
  assert.deepEqual([p.slot.makeup.start, p.slot.makeup.end], ['13:00', '14:00']);
  assert.deepEqual([p.slot.shoot.start, p.slot.shoot.end], ['14:00', '16:00']);
  assert.equal(p.slot.shoot.staffName, 'Tuấn', 'Hà is busy 14:00–16:00');
  assert.equal(p.slot.shoot.roomName, 'Phòng B');

  const res = await confirm(id, { price: 1, status: 'Đã đặt lịch', deposit: 1 });
  assert.equal(res.status, 201);
  const { booking, proposal, message } = res.body;
  assert.equal(booking.status, 'Chờ cọc 30%');
  assert.deepEqual([booking.price, booking.deposit, booking.paidAmount], [1800000, 540000, 0]);
  assert.equal(booking.note, REQUEST.note);
  assert.deepEqual(booking.extras, [{ id: 'ex-makeup', name: 'Makeup' }]);
  assert.equal(booking.shoot.staffName, 'Tuấn');
  assert.equal(proposal.status, 'Đã đồng ý');
  assert.equal(proposal.bookingId, booking.id);
  assert.equal(message.proposalId, proposal.id);
  const c = await conversation();
  assert.equal(c.status, 'Đã chốt lịch');
  assert.deepEqual(c.messages.at(-1), message);
  assert.deepEqual(c.proposals.at(-1), proposal);
  assert.deepEqual((await pending()).body, { pending: null });
  assert.equal((await payDeposit(booking.id)).body.booking.status, 'Đã đặt lịch');
});

test('CONFIRM every free time the customer is offered can be confirmed', async () => {
  const { days } = (
    await api()
      .get('/api/availability')
      .query({ packageId: 'pkg-tn-premium', extraIds: 'ex-makeup', from: '2026-10-24' })
      .set(await bearer('linh'))
  ).body;
  assert.ok(days[0].starts.length > 0);
  for (const preferredTime of days[0].starts) {
    await ask({ preferredTime });
    assert.equal((await pending()).body.pending.available, true, preferredTime);
  }
});

test('CONFIRM a time that is taken is refused, says so and offers the nearest free one', async () => {
  const id = await ask({ preferredTime: '09:00' }); // Mai is busy 08:00–12:00
  const { pending: p } = (await pending()).body;
  assert.equal(p.available, false);
  assert.match(p.reason, /09:00/);
  assert.equal(p.slot.makeup.start, '13:00');
  const n = await bookings();
  assert.equal((await confirm(id)).status, 409);
  assert.equal(await bookings(), n);
  assert.equal((await conversation()).proposals.length, 0);
});

test('CONFIRM a time taken by a paid booking after the request is refused (R1, R4)', async () => {
  const slot = {
    date: '2026-10-24',
    makeup: null,
    shoot: { start: '14:00', end: '16:00', staffId: 'u-tuan', roomId: 'room-b' },
  };
  await createGS1024(slot);
  const id = await ask({ preferredTime: '14:00', extraIds: [] });
  assert.equal((await pending()).body.pending.available, true, 'an unpaid booking holds nothing');
  assert.equal((await payDeposit()).status, 200);
  assert.equal((await pending()).body.pending.available, false);
  assert.equal((await confirm(id)).status, 409);
});

test('CONFIRM two clicks at once make one booking', async () => {
  const id = await ask();
  const n = await bookings();
  const all = await Promise.all([confirm(id), confirm(id), confirm(id)]);
  assert.deepEqual(all.map((r) => r.status).sort(), [201, 409, 409]);
  assert.equal(await bookings(), n + 1);
});

test('CONFIRM only the newest request counts, and an older open proposal is closed with it', async () => {
  const old = await ask({ preferredTime: '14:00' });
  const slot = {
    date: '2026-10-25',
    makeup: null,
    shoot: { start: '10:00', end: '12:00', staffId: 'u-ha', roomId: 'room-a' },
  };
  const p = await api()
    .post('/api/conversations/c-linh/proposals')
    .set(await bearer('thao'))
    .send(slot);
  assert.equal(p.status, 201);
  assert.deepEqual((await pending()).body, { pending: null }, 'answered with another time');
  assert.equal((await confirm(old)).status, 409);
  const id = await ask();
  assert.equal((await confirm(old)).status, 409);
  assert.equal((await confirm(id)).status, 201);
  assert.deepEqual(
    (await conversation()).proposals.map((x) => x.status),
    ['Đã từ chối', 'Đã đồng ý'],
  );
});

test('CONFIRM a package priced per person needs the number of people', async () => {
  const id = await ask({
    serviceId: 'svc-ky-yeu',
    packageId: 'pkg-ky-yeu-lop',
    preferredDate: '2026-10-26',
    extraIds: [],
  });
  assert.equal((await pending()).body.pending.priceUnit, 'người');
  for (const quantity of [undefined, 0, 201, '35', 1.5]) {
    const res = await confirm(id, { quantity });
    assert.equal(res.status, 400, String(quantity));
    assert.ok(res.body.error.fields.quantity);
  }
  assert.equal((await confirm(id, { quantity: 35 })).body.booking.price, 350000 * 35);
});

test('CONFIRM a request without a package, and an hour of today that has passed, cannot be confirmed', async () => {
  for (const extra of [{ packageId: null }, { preferredDate: '2026-10-23', preferredTime: '09:00', extraIds: [] }]) {
    const id = await ask(extra);
    const { pending: p } = (await pending()).body;
    assert.equal(p.available, false);
    assert.ok(p.reason);
    assert.equal((await confirm(id)).status, 409);
  }
});

test('CONFIRM is for the admin only; unknown ids and other messages get 404', async () => {
  const id = await ask();
  for (const who of ['linh', 'customer2', 'tuan', 'superadmin']) {
    assert.equal((await confirm(id, {}, who)).status, 403);
    assert.equal((await pending(who)).status, 403);
  }
  assert.equal((await api().post(`/api/conversations/c-linh/requests/${id}/confirm`)).status, 401);
  assert.equal((await confirm('m-1')).status, 404);
  assert.equal((await confirm("x' OR '1'='1")).status, 404);
  assert.equal((await confirm(id, {}, 'thao', 'c-khoa')).status, 404, 'the request of another conversation');
  assert.equal((await pending('thao', 'c-khong-co')).status, 404);
});
