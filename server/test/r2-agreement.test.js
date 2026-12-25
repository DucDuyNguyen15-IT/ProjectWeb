// R2 — a booking only from a time the customer agreed (05-bookings.md, 03-conversations.md).
import { test, beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import { api, seed, bearer, createGS1024, P1 } from './helpers.js';

beforeEach(seed);

const BODY = {
  conversationId: 'c-linh',
  packageId: 'pkg-tn-premium',
  shootType: 'Tốt nghiệp cá nhân',
  extraIds: ['ex-makeup'],
};
const propose = async (slot = P1) => {
  const res = await api()
    .post('/api/conversations/c-linh/proposals')
    .set(await bearer('thao'))
    .send(slot);
  assert.equal(res.status, 201);
  return res.body.proposal.id;
};
const answer = async (id, a) =>
  api()
    .post(`/api/conversations/c-linh/proposals/${id}/answer`)
    .set(await bearer('linh'))
    .send({ answer: a });
const book = async (proposalId) =>
  api()
    .post('/api/bookings')
    .set(await bearer('thao'))
    .send({ ...BODY, proposalId });
const countBookings = async () =>
  (
    await api()
      .get('/api/bookings')
      .set(await bearer('thao'))
  ).body.bookings.length;

test('R2 a booking from a proposal the customer has not answered is refused with 409, then created after agreement', async () => {
  const n = await countBookings();
  const id = await propose();
  const early = await book(id);
  assert.equal(early.status, 409);
  assert.equal(early.body.error.code, 'CONFLICT');
  assert.equal(typeof early.body.error.message, 'string');
  assert.equal(await countBookings(), n, 'the refused request created nothing');

  const a = await answer(id, 'accept');
  assert.equal(a.status, 200);
  assert.equal(a.body.conversation.status, 'Đã chốt lịch');

  const res = await book(id);
  assert.equal(res.status, 201);
  const b = res.body.booking;
  assert.equal(b.status, 'Chờ cọc 30%');
  assert.equal(b.conversationId, 'c-linh');
  assert.equal(b.proposalId, id);
  assert.equal(b.customer.id, 'u-linh');
  assert.equal(b.date, '2026-10-24');
  assert.equal(b.makeup.start, '13:00');
  assert.equal(b.shoot.roomId, 'room-b');
  assert.equal(b.paidAmount, 0);
  assert.equal(await countBookings(), n + 1);
});

test('R2 a declined proposal cannot become a booking; a later agreed one can', async () => {
  const first = await propose();
  assert.equal((await answer(first, 'decline')).status, 200);
  const refused = await book(first);
  assert.equal(refused.status, 409);
  assert.equal(refused.body.error.code, 'CONFLICT');

  const second = await propose({
    ...P1,
    makeup: { ...P1.makeup, start: '15:00', end: '16:00' },
    shoot: { ...P1.shoot, start: '16:00', end: '18:00' },
  });
  assert.equal((await answer(second, 'accept')).status, 200);
  const ok = await book(second);
  assert.equal(ok.status, 201);
  assert.equal(ok.body.booking.proposalId, second);
  assert.equal(ok.body.booking.status, 'Chờ cọc 30%');
});

test('R2 the customer, date and staff come from the proposal, not the body', async () => {
  const id = await propose();
  await answer(id, 'accept');
  const res = await api()
    .post('/api/bookings')
    .set(await bearer('thao'))
    .send({ ...BODY, proposalId: id, customerId: 'u-giabao', date: '2026-12-31', status: 'Đã đặt lịch' });
  assert.equal(res.status, 201);
  assert.equal(res.body.booking.customer.id, 'u-linh');
  assert.equal(res.body.booking.date, '2026-10-24');
  assert.equal(res.body.booking.status, 'Chờ cọc 30%');
});

test('R2 a second booking from the same agreed proposal is refused with 409', async () => {
  const b = await createGS1024();
  assert.equal(b.id, 'GS-1024');
  const again = await book(b.proposalId);
  assert.equal(again.status, 409);
  assert.equal(again.body.error.code, 'CONFLICT');
  assert.ok(again.body.error.message.includes('GS-1024'), again.body.error.message);
});
