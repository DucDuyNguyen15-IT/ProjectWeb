// PA#6 — bugs found by walking the whole story on screen (03, 05, 06).
import { test, beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import { api, seed, pool, bearer, createGS1024, startPayment, vnpResult, payDeposit, P1 } from './helpers.js';

beforeEach(seed);

const call = async (method, path, who, body) => {
  const req = api()[method](path);
  return req.set(await bearer(who)).send(body);
};
const booking = async (id, who = 'linh') => (await call('get', `/api/bookings/${id}`, who)).body.booking;
const conversation = async () => (await call('get', '/api/conversations/c-linh', 'thao')).body.conversation;
const REQUEST = { serviceId: 'svc-chan-dung', preferredDate: '2026-10-30', preferredTime: '10:00' };
const FREE = {
  date: '2026-10-30',
  makeup: null,
  shoot: { start: '10:00', end: '12:00', staffId: 'u-ha', roomId: 'room-a' },
};

// Linh's deposit reaches VNPay after GS-1022 took Tuấn and Phòng B.
async function paidButTaken() {
  await createGS1024();
  const { payment } = await startPayment('linh', 'GS-1024', 'deposit');
  await call('patch', '/api/bookings/GS-1022', 'thao', { date: P1.date, makeup: null, shoot: P1.shoot });
  await payDeposit('GS-1022', 'customer2');
  const result = vnpResult(payment);
  return { payment, result, res: await call('post', '/api/payments/vnpay-return', 'linh', result) };
}

test('R4 money received for a slot taken meanwhile is shown as held, not as nothing paid', async () => {
  const { res } = await paidButTaken();
  assert.equal(res.body.booking.heldAmount, 540000);
  assert.match(res.body.payment.failureReason, /đã nhận 540\.000đ/);
  for (const who of ['linh', 'thao']) assert.equal((await booking('GS-1024', who)).heldAmount, 540000);
});

test('R4 a payment the bank refused holds nothing and can be tried again', async () => {
  await createGS1024();
  const { payment } = await startPayment('linh', 'GS-1024', 'deposit');
  const res = await call('post', '/api/payments/vnpay-return', 'linh', vnpResult(payment, { code: '24' }));
  assert.equal(res.body.booking.heldAmount, 0);
  assert.equal((await call('post', '/api/bookings/GS-1024/payments', 'linh', { type: 'deposit' })).status, 201);
});

test('R4 the customer cannot pay the deposit twice while the studio holds it', async () => {
  await paidButTaken();
  const again = await call('post', '/api/bookings/GS-1024/payments', 'linh', { type: 'deposit' });
  assert.equal(again.status, 409);
  assert.match(again.body.error.message, /540\.000đ/);
});

test('R4 moving the booking to a free time uses the held deposit once: booked, jobs, reminder', async () => {
  const { payment, result } = await paidButTaken();
  const moved = await call('patch', '/api/bookings/GS-1024', 'thao', FREE);
  assert.equal(moved.status, 200, moved.text);
  assert.equal(moved.body.booking.status, 'Đã đặt lịch');
  assert.equal(moved.body.booking.paidAmount, 540000);
  assert.equal(moved.body.booking.heldAmount, 0);
  const p = (await call('get', `/api/payments/${payment.id}`, 'linh')).body.payment;
  assert.equal(p.status, 'Thành công');
  assert.equal(p.failureReason, null);

  const replay = await call('post', '/api/payments/vnpay-return', 'linh', result);
  assert.equal(replay.status, 200);
  await call('patch', '/api/bookings/GS-1024', 'thao', { ...FREE, date: '2026-10-29' });
  assert.equal((await booking('GS-1024')).paidAmount, 540000);
  const jobs = (await call('get', '/api/jobs', 'staff3')).body.jobs.filter((j) => j.bookingId === 'GS-1024');
  assert.equal(jobs.length, 1);
  const reminders = (await call('get', '/api/reminders', 'linh')).body.reminders;
  assert.equal(reminders.filter((r) => r.bookingId === 'GS-1024').length, 1);
});

test('R4 a deposit paid twice from two tabs books once and shows the extra money as held', async () => {
  await createGS1024();
  const a = await startPayment('linh', 'GS-1024', 'deposit');
  const b = await startPayment('linh', 'GS-1024', 'deposit');
  await call('post', '/api/payments/vnpay-return', 'linh', vnpResult(a.payment, { txn: '1' }));
  await call('post', '/api/payments/vnpay-return', 'linh', vnpResult(b.payment, { txn: '2' }));
  await call('patch', '/api/bookings/GS-1024', 'thao', FREE);
  const got = await booking('GS-1024');
  assert.equal(got.paidAmount, 540000);
  assert.equal(got.heldAmount, 540000);
});

test('R6 the final link reaches the customer only after full payment', async () => {
  const url = 'https://example.com/anh.zip';
  for (const id of ['GS-1023', 'GS-1021'])
    assert.equal((await call('put', `/api/bookings/${id}/final-link`, 'thao', { url })).body.booking.finalLink, url);
  const list = (await call('get', '/api/bookings', 'linh')).body.bookings;
  for (const owing of [await booking('GS-1023'), list.find((b) => b.id === 'GS-1023')]) {
    assert.equal(owing.finalLink, null);
    assert.equal(owing.finalLinkReady, true);
  }
  assert.equal((await booking('GS-1021')).finalLink, url);
  assert.equal((await booking('GS-1022', 'thao')).finalLinkReady, false);
});

test('G3 a new request reopens an agreed conversation so the studio can propose again', async () => {
  await createGS1024();
  assert.equal((await call('post', '/api/conversations/c-linh/requests', 'linh', REQUEST)).status, 201);
  assert.equal((await conversation()).status, 'Đang tư vấn');
  assert.equal((await call('post', '/api/conversations/c-linh/proposals', 'thao', FREE)).status, 201);
});

test('G3 a new request reopens a finished conversation', async () => {
  await pool.query("UPDATE conversations SET status = 'Hoàn thành' WHERE id = 'c-linh'");
  await call('post', '/api/conversations/c-linh/requests', 'linh', REQUEST);
  assert.equal((await conversation()).status, 'Đang tư vấn');
});

test('G9 finishing a booking does not close a conversation reopened for the next one', async () => {
  await createGS1024();
  await pool.query(
    "UPDATE bookings SET status = 'Đã đặt lịch', paid_amount = price, final_link = 'https://example.com/a' WHERE id = 'GS-1024'",
  );
  await call('post', '/api/conversations/c-linh/requests', 'linh', REQUEST);
  assert.equal((await call('post', '/api/bookings/GS-1024/receive', 'linh')).status, 200);
  assert.equal((await conversation()).status, 'Đang tư vấn');
});

test('G6 a proposal names the booking made from it', async () => {
  await createGS1024();
  assert.equal((await conversation()).proposals[0].bookingId, 'GS-1024');
  await call('post', '/api/conversations/c-linh/requests', 'linh', REQUEST);
  const p = await call('post', '/api/conversations/c-linh/proposals', 'thao', FREE);
  assert.equal(p.body.proposal.bookingId, null);
});

test('F1 every sample picture of the home page is a real WebP file, the old .svg address still opens', async () => {
  const { samples } = (await api().get('/api/samples')).body;
  assert.equal(samples.length, 5);
  for (const s of samples) {
    assert.equal(s.imageUrl, `/api/files/samples/${s.id}.webp`);
    const img = await api().get(s.imageUrl).responseType('blob');
    assert.equal(img.status, 200, s.imageUrl);
    assert.equal(img.headers['content-type'], 'image/webp');
    assert.equal(img.headers['x-content-type-options'], 'nosniff');
    assert.equal(img.body.subarray(8, 12).toString(), 'WEBP');
  }
  assert.equal((await api().get('/api/files/samples/smp-1.svg')).status, 200);
  for (const bad of ['smp-999.webp', 'smp-1.jpg', '..%2F..%2Fpackage.json', 'smp-1.webp%2F..%2Fsmp-2.webp'])
    assert.equal((await api().get(`/api/files/samples/${bad}`)).status, 404, bad);
});

test('F9 seeded previews are JPEG pictures, each one different', async () => {
  const token = await bearer('linh');
  const get = (id) => api().get(`/api/files/previews/${id}`).set(token).responseType('blob');
  const [a, b] = [await get('ph-1'), await get('ph-40')];
  for (const img of [a, b]) {
    assert.equal(img.headers['content-type'], 'image/jpeg');
    assert.equal(img.body.subarray(0, 2).toString('hex'), 'ffd8');
  }
  assert.ok(!a.body.equals(b.body));
});
