// Two customers, one slot (06-payments.md, "Lịch được kiểm tra hai lần"; R4).
// Both bookings are on Tuấn and Phòng B, 24/10/2026 14:00–16:00.
import { test, beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import { api, seed, pool, bearer, createGS1024, startPayment, vnpResult, payDeposit } from './helpers.js';

const move = async (shoot) => {
  const res = await api()
    .patch('/api/bookings/GS-1022')
    .set(await bearer('thao'))
    .send({ date: '2026-10-24', makeup: null, shoot });
  assert.equal(res.status, 200, res.text);
};
beforeEach(async () => {
  await seed();
  await createGS1024();
  await move({ start: '14:00', end: '16:00', staffId: 'u-tuan', roomId: 'room-b' });
});

const press = async (who, id) =>
  api()
    .post(`/api/bookings/${id}/payments`)
    .set(await bearer(who))
    .send({ type: 'deposit' });
const payments = async (id) =>
  (await pool.query('SELECT count(*)::int AS n FROM payments WHERE booking_id = $1', [id])).rows[0].n;
const held = async () =>
  (await pool.query("SELECT id FROM bookings WHERE id IN ('GS-1022','GS-1024') AND status = 'Đã đặt lịch'")).rows;

test('SLOT the deposit button is refused once another customer holds the time, before any money moves', async () => {
  await payDeposit('GS-1022', 'customer2');
  const res = await press('linh', 'GS-1024');
  assert.equal(res.status, 409);
  assert.equal(res.body.redirectUrl, undefined);
  assert.match(res.body.error.message, /13:00.*24\/10\/2026/);
  assert.match(res.body.error.message, /chưa bị trừ tiền/);
  assert.doesNotMatch(res.body.error.message, /GS-1022|Bảo|Tuấn/, 'says nothing about the other booking');
  assert.equal(await payments('GS-1024'), 0);
});

test('SLOT the button works again after the studio moves the booking, and the own booking never blocks', async () => {
  await payDeposit('GS-1024', 'linh');
  assert.equal((await press('customer2', 'GS-1022')).status, 409);
  await move({ start: '16:00', end: '18:00', staffId: 'u-tuan', roomId: 'room-b' });
  assert.equal((await press('customer2', 'GS-1022')).status, 201);
});

test('SLOT pressing the button holds nothing: both customers may open the payment page (R4)', async () => {
  assert.equal((await press('linh', 'GS-1024')).status, 201);
  assert.equal((await press('customer2', 'GS-1022')).status, 201);
  assert.deepEqual(await held(), []);
});

test('SLOT both results at the same moment: one booking holds the time, the other money is kept as held', async () => {
  for (let round = 0; round < 5; round++) {
    const a = await startPayment('linh', 'GS-1024', 'deposit');
    const b = await startPayment('customer2', 'GS-1022', 'deposit');
    const [linh, bao] = [await bearer('linh'), await bearer('customer2')];
    const send = (who, p, txn) => api().post('/api/payments/vnpay-return').set(who).send(vnpResult(p, { txn }));
    const answers = await Promise.all([send(linh, a.payment, '14000001'), send(bao, b.payment, '14000002')]);
    assert.deepEqual(answers.map((r) => r.body.payment.status).sort(), ['Thành công', 'Thất bại']);
    const lost = answers.find((r) => r.body.payment.status === 'Thất bại').body;
    assert.equal(lost.booking.heldAmount, lost.payment.amount);
    assert.equal((await held()).length, 1);
    await seed();
    await createGS1024();
    await move({ start: '14:00', end: '16:00', staffId: 'u-tuan', roomId: 'room-b' });
  }
});

// What the web app sends: one payer at a time.
const pay = async (who, id, extra = {}) =>
  api()
    .post(`/api/bookings/${id}/payments`)
    .set(await bearer(who))
    .send({ type: 'deposit', exclusive: true, ...extra });
const result = async (who, payment, options) =>
  api()
    .post('/api/payments/vnpay-return')
    .set(await bearer(who))
    .send(vnpResult(payment, options));
const age = (id, minutes) =>
  pool.query('UPDATE payments SET created_at = now() - make_interval(mins => $2) WHERE id = $1', [id, minutes]);

test('PAY ONCE while one customer pays, another cannot start paying for the same time', async () => {
  const first = await pay('linh', 'GS-1024');
  assert.equal(first.status, 201);
  const second = await pay('customer2', 'GS-1022');
  assert.equal(second.status, 409);
  assert.match(second.body.error.message, /đang thanh toán.*15 phút.*chưa bị trừ tiền/i);
  assert.doesNotMatch(second.text, /GS-1024|Linh|vnpay/);
  assert.equal(await payments('GS-1022'), 0);
  assert.deepEqual(await held(), [], 'paying is not holding (R4)');
});

test('PAY ONCE twenty presses at the same moment, two customers: one payment in all', async () => {
  const [linh, bao] = [await bearer('linh'), await bearer('customer2')];
  const all = await Promise.all(
    Array.from({ length: 20 }, (_, i) =>
      api()
        .post(`/api/bookings/${i % 2 ? 'GS-1022' : 'GS-1024'}/payments`)
        .set(i % 2 ? bao : linh)
        .send({ type: 'deposit', exclusive: true }),
    ),
  );
  assert.equal((await payments('GS-1024')) + (await payments('GS-1022')), 1);
  const ok = all.filter((r) => r.status < 300);
  assert.equal(ok.length, 10);
  assert.equal(new Set(ok.map((r) => r.body.payment.gatewayRef)).size, 1);
  assert.equal(all.filter((r) => r.status === 409).length, 10);
});

test('PAY ONCE a second tab opens the same transaction, with the same end time', async () => {
  const first = await pay('linh', 'GS-1024');
  await age(first.body.payment.id, 10);
  const second = await pay('linh', 'GS-1024');
  assert.equal(second.status, 200);
  assert.equal(second.body.payment.id, first.body.payment.id);
  const [a, b] = [first, second].map((r) => new URL(r.body.redirectUrl).searchParams);
  assert.equal(a.get('vnp_TxnRef'), b.get('vnp_TxnRef'));
  const minute = (v) => Number(v.slice(8, 10)) * 60 + Number(v.slice(10, 12));
  const open = (minute(b.get('vnp_ExpireDate')) - minute(b.get('vnp_CreateDate')) + 1440) % 1440;
  assert.equal(open, 15, 'the 15 minutes do not start again');
  assert.notEqual(a.get('vnp_CreateDate'), b.get('vnp_CreateDate'));
  assert.equal((await result('linh', first.body.payment)).body.booking.status, 'Đã đặt lịch');
  assert.equal((await pay('linh', 'GS-1024')).status, 409, 'paid already');
});

test('PAY ONCE the turn passes on when the first customer cancels, fails, or leaves for 15 minutes', async () => {
  const cancelled = (await pay('linh', 'GS-1024')).body.payment;
  assert.equal((await pay('customer2', 'GS-1022')).status, 409);
  await result('linh', cancelled, { code: '24' });
  const bao = await pay('customer2', 'GS-1022');
  assert.equal(bao.status, 201);
  assert.equal((await pay('linh', 'GS-1024')).status, 409);
  await age(bao.body.payment.id, 14);
  assert.equal((await pay('linh', 'GS-1024')).status, 409);
  await age(bao.body.payment.id, 15);
  const again = await pay('linh', 'GS-1024');
  assert.equal(again.status, 201);
  assert.notEqual(again.body.payment.id, cancelled.id);
});

test('PAY ONCE a different hour or room is not in the way; a wrong exclusive gets 400', async () => {
  await pay('linh', 'GS-1024');
  await move({ start: '16:00', end: '18:00', staffId: 'u-tuan', roomId: 'room-b' });
  assert.equal((await pay('customer2', 'GS-1022')).status, 201);
  for (const exclusive of ['true', 1, null, {}]) {
    const res = await pay('linh', 'GS-1024', { exclusive });
    assert.equal(res.status, 400, JSON.stringify(exclusive));
    assert.deepEqual(Object.keys(res.body.error.fields), ['exclusive']);
  }
});

test('PAY ONCE the remaining 70% in two tabs is one transaction too', async () => {
  const linh = await bearer('linh');
  const photos = (await api().get('/api/bookings/GS-1023/gallery').set(linh)).body.gallery.photos;
  await api()
    .put('/api/bookings/GS-1023/selection')
    .set(linh)
    .send({ photoIds: [photos[0].id] });
  const tabs = await Promise.all([1, 2].map(() => pay('linh', 'GS-1023', { type: 'remaining' })));
  assert.deepEqual(tabs.map((r) => r.status).sort(), [200, 201]);
  assert.equal(tabs[0].body.payment.id, tabs[1].body.payment.id);
});
