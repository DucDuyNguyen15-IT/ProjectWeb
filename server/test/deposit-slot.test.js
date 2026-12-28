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

test('SLOT the second customer is warned that someone else is paying for the time, and may still go on', async () => {
  const first = await press('linh', 'GS-1024');
  assert.equal(first.body.othersPaying, false);
  const again = await press('linh', 'GS-1024');
  assert.equal(again.body.othersPaying, false, 'the own earlier try is not someone else');
  const second = await press('customer2', 'GS-1022');
  assert.equal(second.status, 201);
  assert.equal(second.body.othersPaying, true);
  assert.match(second.body.redirectUrl, /^https:/);
  assert.doesNotMatch(JSON.stringify(second.body), /GS-1024|Linh/);
});

test('SLOT no warning when the other try has failed, is older than 15 minutes, or is for another time or room', async () => {
  const { payment } = await startPayment('linh', 'GS-1024', 'deposit');
  const warned = async () => (await press('customer2', 'GS-1022')).body.othersPaying;
  assert.equal(await warned(), true);

  await move({ start: '16:00', end: '18:00', staffId: 'u-tuan', roomId: 'room-b' });
  assert.equal(await warned(), false, 'right after the other shoot');
  await move({ start: '14:00', end: '16:00', staffId: 'u-tuan', roomId: 'room-b' });

  await pool.query("UPDATE payments SET created_at = created_at - interval '16 minutes' WHERE id = $1", [payment.id]);
  assert.equal(await warned(), false, 'the VNPay page has expired');
  await pool.query('UPDATE payments SET created_at = now() WHERE id = $1', [payment.id]);
  assert.equal(await warned(), true);

  await api()
    .post('/api/payments/vnpay-return')
    .set(await bearer('linh'))
    .send(vnpResult(payment, { code: '24' }));
  assert.equal(await warned(), false, 'the other customer cancelled');
});
