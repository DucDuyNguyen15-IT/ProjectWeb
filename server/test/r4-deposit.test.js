// R4 — a confirmed deposit re-checks people and room, then holds the slot, assigns staff and sets a reminder (06, 07, 08, 10).
import { test, beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import { api, seed, pool, bearer, createGS1024, startPayment, vnpResult, payDeposit } from './helpers.js';

beforeEach(seed);

const count = async (table, bookingId) =>
  (await pool.query(`SELECT count(*)::int AS n FROM ${table} WHERE booking_id = $1`, [bookingId])).rows[0].n;
const booking = async (id, who = 'linh') =>
  (
    await api()
      .get(`/api/bookings/${id}`)
      .set(await bearer(who))
  ).body.booking;
const jobsOf = async (who, bookingId) =>
  (
    await api()
      .get('/api/jobs')
      .set(await bearer(who))
  ).body.jobs.filter((j) => j.bookingId === bookingId);
const remindersOf = async (who, bookingId) =>
  (
    await api()
      .get('/api/reminders')
      .set(await bearer(who))
  ).body.reminders.filter((r) => r.bookingId === bookingId);

test('R4 a confirmed deposit books GS-1024, assigns Mai and Tuấn and sets a reminder 24h before makeup', async () => {
  await createGS1024();
  const res = await payDeposit('GS-1024');
  assert.equal(res.status, 200);
  assert.equal(res.body.payment.status, 'Thành công');
  assert.equal(res.body.booking.status, 'Đã đặt lịch');
  assert.equal(res.body.booking.paidAmount, 540000);
  assert.equal(res.body.booking.paymentStatus, 'Đã cọc 30%');

  const b = await booking('GS-1024');
  assert.equal(b.status, 'Đã đặt lịch');
  assert.equal(b.paidAmount, 540000);

  const mai = await jobsOf('mai', 'GS-1024');
  assert.equal(mai.length, 1);
  assert.equal(mai[0].task, 'makeup');
  assert.equal(mai[0].date, '2026-10-24');
  assert.equal(mai[0].start, '13:00');
  assert.equal(mai[0].end, '14:00');
  const tuan = await jobsOf('tuan', 'GS-1024');
  assert.equal(tuan.length, 1);
  assert.equal(tuan[0].task, 'photo');
  assert.equal(tuan[0].start, '14:00');
  assert.equal(tuan[0].end, '16:00');
  assert.equal(tuan[0].place, 'Phòng B');

  const rems = await remindersOf('linh', 'GS-1024');
  assert.equal(rems.length, 1);
  assert.equal(rems[0].sendAt, '2026-10-23T13:00:00+07:00');
  assert.equal(rems[0].emailStatus, 'Chờ gửi');
  assert.deepEqual(rems[0].channels, ['email', 'account']);
  assert.equal(rems[0].milestone.date, '2026-10-24');
  assert.equal(rems[0].milestone.start, '13:00');
});

test('R4 after the Superadmin sets reminderHoursBefore 48, a new deposit is reminded 48h ahead', async () => {
  const put = await api()
    .put('/api/settings')
    .set(await bearer('superadmin'))
    .send({ openingHours: { open: '08:00', close: '20:00' }, reminderHoursBefore: 48 });
  assert.equal(put.status, 200);
  assert.equal(put.body.settings.reminderHoursBefore, 48);
  await createGS1024();
  assert.equal((await payDeposit('GS-1024')).status, 200);
  const rems = await remindersOf('linh', 'GS-1024');
  assert.equal(rems.length, 1);
  assert.equal(rems[0].sendAt, '2026-10-22T13:00:00+07:00');
});

test('R4 taken in the meantime: GS-1022 deposited first on Tuấn and Phòng B, so GS-1024 stays Chờ cọc 30% and says why', async () => {
  await createGS1024();
  const { payment } = await startPayment('linh', 'GS-1024', 'deposit'); // Linh is on the VNPay page

  const moved = await api()
    .patch('/api/bookings/GS-1022')
    .set(await bearer('thao'))
    .send({
      date: '2026-10-24',
      makeup: null,
      shoot: { start: '14:00', end: '16:00', staffId: 'u-tuan', roomId: 'room-b' },
    });
  assert.equal(moved.status, 200, moved.text); // GS-1024 only Chờ cọc, so it does not block
  const other = await payDeposit('GS-1022', 'customer2');
  assert.equal(other.status, 200);
  assert.equal(other.body.booking.status, 'Đã đặt lịch');

  const res = await api()
    .post('/api/payments/vnpay-return')
    .set(await bearer('linh'))
    .send(vnpResult(payment));
  assert.equal(res.status, 200);
  assert.equal(res.body.payment.status, 'Thất bại');
  assert.match(res.body.payment.failureReason, /Tuấn/);
  assert.equal(res.body.booking.status, 'Chờ cọc 30%');
  assert.equal(res.body.booking.paidAmount, 0);

  const b = await booking('GS-1024');
  assert.equal(b.status, 'Chờ cọc 30%');
  assert.equal(b.paidAmount, 0);
  assert.equal((await jobsOf('tuan', 'GS-1024')).length, 0);
  assert.equal((await jobsOf('mai', 'GS-1024')).length, 0);
  assert.equal((await remindersOf('linh', 'GS-1024')).length, 0);
  assert.equal(await count('jobs', 'GS-1024'), 0);
  assert.equal(await count('reminders', 'GS-1024'), 0);
  // GS-1022 kept its slot
  assert.equal((await jobsOf('tuan', 'GS-1022')).length, 1);
});

test('R4 a failed payment changes nothing: no booking move, no jobs, no reminder', async () => {
  await createGS1024();
  const { payment } = await startPayment('linh', 'GS-1024', 'deposit');
  const res = await api()
    .post('/api/payments/vnpay-return')
    .set(await bearer('linh'))
    .send(vnpResult(payment, { code: '51' }));
  assert.equal(res.status, 200);
  assert.equal(res.body.payment.status, 'Thất bại');
  assert.ok(res.body.payment.failureReason);
  assert.equal(res.body.booking.status, 'Chờ cọc 30%');
  const b = await booking('GS-1024');
  assert.equal(b.status, 'Chờ cọc 30%');
  assert.equal(b.paidAmount, 0);
  assert.equal(b.paymentStatus, 'Chưa thanh toán');
  assert.equal((await jobsOf('mai', 'GS-1024')).length, 0);
  assert.equal((await jobsOf('tuan', 'GS-1024')).length, 0);
  assert.equal((await remindersOf('linh', 'GS-1024')).length, 0);
});
