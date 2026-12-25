// R8 — the booking moves only on a gateway result the server verified (06-payments.md).
import { test, beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import { api, seed, pool, config, bearer, createGS1024, startPayment, vnpResult, signVnp } from './helpers.js';

beforeEach(seed);

const ret = async (body, who = 'linh') =>
  api()
    .post('/api/payments/vnpay-return')
    .set(await bearer(who))
    .send(body);
const getPayment = async (id, who = 'linh') =>
  (
    await api()
      .get(`/api/payments/${id}`)
      .set(await bearer(who))
  ).body;
const count = async (table, bookingId) =>
  (await pool.query(`SELECT count(*)::int AS n FROM ${table} WHERE booking_id = $1`, [bookingId])).rows[0].n;

async function assertUnchanged(paymentId) {
  const { payment, booking } = await getPayment(paymentId);
  assert.equal(payment.status, 'Chờ thanh toán');
  assert.equal(booking.status, 'Chờ cọc 30%');
  assert.equal(booking.paidAmount, 0);
  assert.equal(await count('jobs', 'GS-1024'), 0);
  assert.equal(await count('reminders', 'GS-1024'), 0);
}

test('R8 redirectUrl goes to VNP_URL with the server amount, the gatewayRef and a valid signature', async () => {
  await createGS1024();
  const res = await api()
    .post('/api/bookings/GS-1024/payments')
    .set(await bearer('linh'))
    .send({ type: 'deposit', amount: 1000 });
  assert.equal(res.status, 201);
  const { payment, redirectUrl } = res.body;
  assert.equal(payment.amount, 540000);
  assert.ok(redirectUrl.startsWith(config.vnp.url), redirectUrl);
  const params = Object.fromEntries(new URL(redirectUrl).searchParams);
  assert.equal(params.vnp_Amount, '54000000');
  assert.equal(params.vnp_TxnRef, payment.gatewayRef);
  assert.ok(params.vnp_SecureHash);
  assert.equal(signVnp(params).vnp_SecureHash, params.vnp_SecureHash);
});

test('R8 a tampered amount re-signed with a wrong secret is refused', async () => {
  await createGS1024();
  const { payment } = await startPayment('linh', 'GS-1024', 'deposit');
  const res = await ret(vnpResult(payment, { amount: 100000, secret: 'not-the-secret' }));
  assert.equal(res.status, 400);
  assert.equal(res.body.error.code, 'VALIDATION');
  assert.ok(res.body.error.fields.vnp_SecureHash);
  await assertUnchanged(payment.id);
  assert.equal((await ret(vnpResult(payment))).status, 200); // the genuine result still works
});

test('R8 a field changed without re-signing is refused', async () => {
  await createGS1024();
  const { payment } = await startPayment('linh', 'GS-1024', 'deposit');
  const failed = vnpResult(payment, { code: '24' });
  const res = await ret({ ...failed, vnp_ResponseCode: '00', vnp_TransactionStatus: '00' });
  assert.equal(res.status, 400);
  assert.ok(res.body.error.fields.vnp_SecureHash);
  const amt = await ret({ ...vnpResult(payment), vnp_Amount: '100000' });
  assert.equal(amt.status, 400);
  assert.ok(amt.body.error.fields.vnp_SecureHash || amt.body.error.fields.vnp_Amount);
  await assertUnchanged(payment.id);
  assert.equal((await ret(vnpResult(payment))).status, 200);
});

test('R8 a missing signature and an unsigned status=success are refused', async () => {
  await createGS1024();
  const { payment } = await startPayment('linh', 'GS-1024', 'deposit');
  const { vnp_SecureHash, ...unsigned } = vnpResult(payment);
  const noSig = await ret(unsigned);
  assert.equal(noSig.status, 400);
  assert.ok(noSig.body.error.fields.vnp_SecureHash);
  const success = await ret({
    status: 'success',
    vnp_TxnRef: payment.gatewayRef,
    vnp_Amount: String(payment.amount * 100),
    vnp_ResponseCode: '00',
    vnp_TransactionStatus: '00',
  });
  assert.equal(success.status, 400);
  assert.ok(success.body.error.fields.vnp_SecureHash);
  await assertUnchanged(payment.id);
  assert.equal((await ret(vnpResult(payment))).status, 200);
});

test('R8 a correctly signed result with another amount is refused at vnp_Amount', async () => {
  await createGS1024();
  const { payment } = await startPayment('linh', 'GS-1024', 'deposit');
  const res = await ret(vnpResult(payment, { amount: 100000 }));
  assert.equal(res.status, 400);
  assert.ok(res.body.error.fields.vnp_Amount);
  await assertUnchanged(payment.id);
  assert.equal((await ret(vnpResult(payment))).status, 200);
});

test('R8 the same result sent twice is applied once', async () => {
  await createGS1024();
  const { payment } = await startPayment('linh', 'GS-1024', 'deposit');
  const result = vnpResult(payment);
  const first = await ret(result);
  assert.equal(first.status, 200);
  assert.equal(first.body.booking.paidAmount, 540000);
  const jobs = await count('jobs', 'GS-1024');
  const reminders = await count('reminders', 'GS-1024');
  assert.equal(jobs, 2);
  assert.equal(reminders, 1);

  const again = await ret(result);
  assert.ok([200, 409].includes(again.status), `got ${again.status}`);
  const other = await ret(vnpResult(payment, { code: '24' })); // a different signed result for the same payment
  assert.ok([200, 409].includes(other.status), `got ${other.status}`);

  const { payment: p, booking } = await getPayment(payment.id);
  assert.equal(p.status, 'Thành công');
  assert.equal(booking.status, 'Đã đặt lịch');
  assert.equal(booking.paidAmount, 540000);
  assert.equal(await count('jobs', 'GS-1024'), jobs);
  assert.equal(await count('reminders', 'GS-1024'), reminders);
});

test('R8 a cancelled payment (code 24) changes nothing and a new payment can still succeed', async () => {
  await createGS1024();
  const { payment } = await startPayment('linh', 'GS-1024', 'deposit');
  const res = await ret(vnpResult(payment, { code: '24' }));
  assert.equal(res.status, 200);
  assert.equal(res.body.payment.status, 'Thất bại');
  assert.match(res.body.payment.failureReason, /24/);
  assert.equal(res.body.booking.status, 'Chờ cọc 30%');
  assert.equal(res.body.booking.paidAmount, 0);
  const seen = await getPayment(payment.id);
  assert.equal(seen.payment.status, 'Thất bại');
  assert.equal(seen.booking.paidAmount, 0);
  assert.equal(await count('jobs', 'GS-1024'), 0);
  assert.equal(await count('reminders', 'GS-1024'), 0);

  const retry = await startPayment('linh', 'GS-1024', 'deposit');
  assert.notEqual(retry.payment.gatewayRef, payment.gatewayRef);
  const ok = await ret(vnpResult(retry.payment));
  assert.equal(ok.status, 200);
  assert.equal(ok.body.booking.status, 'Đã đặt lịch');
});

test("R8 customer2 posting Linh's signed result is refused and nothing changes", async () => {
  await createGS1024();
  const { payment } = await startPayment('linh', 'GS-1024', 'deposit');
  const res = await ret(vnpResult(payment), 'customer2');
  assert.equal(res.status, 403);
  assert.equal(res.body.error.code, 'FORBIDDEN');
  await assertUnchanged(payment.id);
  assert.equal((await ret(vnpResult(payment))).status, 200);
});

test('R8 the remaining 70% of GS-1023 is paid in full after choosing photos', async () => {
  const sel = await api()
    .put('/api/bookings/GS-1023/selection')
    .set(await bearer('linh'))
    .send({ photoIds: ['ph-1', 'ph-2'] });
  assert.equal(sel.status, 200);
  const { payment, redirectUrl } = await startPayment('linh', 'GS-1023', 'remaining');
  assert.equal(payment.amount, 1260000);
  assert.equal(new URL(redirectUrl).searchParams.get('vnp_Amount'), '126000000');
  const res = await ret(vnpResult(payment));
  assert.equal(res.status, 200);
  assert.equal(res.body.payment.status, 'Thành công');
  assert.equal(res.body.booking.paidAmount, 1800000);
  assert.equal(res.body.booking.paymentStatus, 'Đã thanh toán đủ');
  assert.equal(res.body.booking.status, 'Đã đặt lịch');
  const b = (
    await api()
      .get('/api/bookings/GS-1023')
      .set(await bearer('linh'))
  ).body.booking;
  assert.equal(b.paidAmount, 1800000);
  assert.equal(b.paymentStatus, 'Đã thanh toán đủ');
  assert.equal(b.status, 'Đã đặt lịch');
});
