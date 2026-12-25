// R3 — price from the package, deposit 30% and remainder 70% computed by the server (05, 06).
import { test, beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import { api, seed, bearer, createGS1024, vnpResult, P1 } from './helpers.js';

beforeEach(seed);

const vnpAmount = (url) => new URL(url).searchParams.get('vnp_Amount');

test('R3 deposit amount comes from the package: 1.800.000đ, 540.000đ, 1.260.000đ, body money ignored', async () => {
  const p = await api()
    .post('/api/conversations/c-linh/proposals')
    .set(await bearer('thao'))
    .send(P1);
  assert.equal(p.status, 201);
  assert.equal(
    (
      await api()
        .post(`/api/conversations/c-linh/proposals/${p.body.proposal.id}/answer`)
        .set(await bearer('linh'))
        .send({ answer: 'accept' })
    ).status,
    200,
  );
  const res = await api()
    .post('/api/bookings')
    .set(await bearer('thao'))
    .send({
      conversationId: 'c-linh',
      proposalId: p.body.proposal.id,
      packageId: 'pkg-tn-premium',
      shootType: 'Tốt nghiệp cá nhân',
      extraIds: ['ex-makeup'],
      price: 1000,
      deposit: 0,
      remaining: 5,
      paidAmount: 1800000,
      status: 'Hoàn thành',
    });
  assert.equal(res.status, 201);
  const b = res.body.booking;
  assert.equal(b.price, 1800000);
  assert.equal(b.deposit, 540000);
  assert.equal(b.remaining, 1260000);
  assert.equal(b.paidAmount, 0);
  assert.equal(b.paymentStatus, 'Chưa thanh toán');
  assert.equal(b.status, 'Chờ cọc 30%');

  const read = await api()
    .get('/api/bookings/GS-1024')
    .set(await bearer('linh'));
  assert.equal(read.status, 200);
  assert.equal(read.body.booking.price, 1800000);
  assert.equal(read.body.booking.deposit, 540000);
});

test('R3 a per-person package is price × quantity: GS-1022 has 12.250.000đ / 3.675.000đ / 8.575.000đ', async () => {
  const res = await api()
    .get('/api/bookings/GS-1022')
    .set(await bearer('thao'));
  assert.equal(res.status, 200);
  assert.equal(res.body.booking.quantity, 35);
  assert.equal(res.body.booking.price, 12250000);
  assert.equal(res.body.booking.deposit, 3675000);
  assert.equal(res.body.booking.remaining, 8575000);
});

test('R3 POST /api/bookings/:id/payments ignores a body amount: 540000 and vnp_Amount=54000000', async () => {
  await createGS1024();
  const res = await api()
    .post('/api/bookings/GS-1024/payments')
    .set(await bearer('linh'))
    .send({ type: 'deposit', amount: 1000, price: 1 });
  assert.equal(res.status, 201);
  assert.equal(res.body.payment.amount, 540000);
  assert.equal(res.body.payment.type, 'deposit');
  assert.equal(res.body.payment.status, 'Chờ thanh toán');
  assert.equal(vnpAmount(res.body.redirectUrl), '54000000');
  assert.ok(new URL(res.body.redirectUrl).searchParams.get('vnp_SecureHash'));
});

test('R3 a signed result with another amount is refused with 400 and changes nothing; the right amount is accepted', async () => {
  await createGS1024();
  const start = await api()
    .post('/api/bookings/GS-1024/payments')
    .set(await bearer('linh'))
    .send({ type: 'deposit' });
  assert.equal(start.status, 201);
  const payment = start.body.payment;

  const wrong = await api()
    .post('/api/payments/vnpay-return')
    .set(await bearer('linh'))
    .send(vnpResult(payment, { amount: 100000 }));
  assert.equal(wrong.status, 400);
  assert.equal(wrong.body.error.code, 'VALIDATION');
  assert.ok(wrong.body.error.fields.vnp_Amount);
  const still = await api()
    .get('/api/bookings/GS-1024')
    .set(await bearer('linh'));
  assert.equal(still.body.booking.paidAmount, 0);
  assert.equal(still.body.booking.status, 'Chờ cọc 30%');

  const ok = await api()
    .post('/api/payments/vnpay-return')
    .set(await bearer('linh'))
    .send(vnpResult(payment));
  assert.equal(ok.status, 200);
  assert.equal(ok.body.payment.status, 'Thành công');
  assert.equal(ok.body.booking.paidAmount, 540000);
  assert.equal(ok.body.booking.paymentStatus, 'Đã cọc 30%');
});

test('R3 the remainder is booking.remaining: GS-1023 pays 1260000 (vnp_Amount=126000000)', async () => {
  const sel = await api()
    .put('/api/bookings/GS-1023/selection')
    .set(await bearer('linh'))
    .send({ photoIds: ['ph-1', 'ph-2'] });
  assert.equal(sel.status, 200);
  const res = await api()
    .post('/api/bookings/GS-1023/payments')
    .set(await bearer('linh'))
    .send({ type: 'remaining', amount: 1 });
  assert.equal(res.status, 201);
  assert.equal(res.body.payment.amount, 1260000);
  assert.equal(vnpAmount(res.body.redirectUrl), '126000000');
});

test('R3 PATCH ignores price and deposit in the body', async () => {
  const res = await api()
    .patch('/api/bookings/GS-1022')
    .set(await bearer('thao'))
    .send({
      date: '2026-10-31',
      makeup: null,
      shoot: { start: '13:00', end: '16:00', staffId: 'u-ha', roomId: 'room-a' },
      price: 1,
      deposit: 1,
      remaining: 1,
      paidAmount: 12250000,
    });
  assert.equal(res.status, 200);
  assert.equal(res.body.booking.price, 12250000);
  assert.equal(res.body.booking.deposit, 3675000);
  assert.equal(res.body.booking.remaining, 8575000);
  assert.equal(res.body.booking.paidAmount, 0);
});
