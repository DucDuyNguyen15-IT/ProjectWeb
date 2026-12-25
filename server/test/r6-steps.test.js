// R6 — booking steps in order; any other jump is 409 (05-bookings.md, 06-payments.md).
import { test, beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import { api, seed, bearer, createGS1024, payDeposit, startPayment, vnpResult } from './helpers.js';

beforeEach(seed);

const conflict = (res) => {
  assert.equal(res.status, 409, res.text);
  assert.equal(res.body.error.code, 'CONFLICT');
  assert.equal(typeof res.body.error.message, 'string');
};
const get = async (id, who = 'thao') =>
  (
    await api()
      .get(`/api/bookings/${id}`)
      .set(await bearer(who))
  ).body.booking;
const receive = async (id) =>
  api()
    .post(`/api/bookings/${id}/receive`)
    .set(await bearer('linh'));
const finalLink = async (id) =>
  api()
    .put(`/api/bookings/${id}/final-link`)
    .set(await bearer('thao'))
    .send({ url: `https://drive.example.com/gradstudio/${id}` });
const pay = async (id, type, extra = {}) =>
  api()
    .post(`/api/bookings/${id}/payments`)
    .set(await bearer('linh'))
    .send({ type, ...extra });
const select = async (id, photoIds) =>
  api()
    .put(`/api/bookings/${id}/selection`)
    .set(await bearer('linh'))
    .send({ photoIds });

test('R6 receive before the deposit is refused with 409; deposit then moves to Đã đặt lịch', async () => {
  await createGS1024();
  conflict(await receive('GS-1024'));
  assert.equal((await get('GS-1024')).status, 'Chờ cọc 30%');
  const paid = await payDeposit('GS-1024');
  assert.equal(paid.status, 200);
  assert.equal(paid.body.booking.status, 'Đã đặt lịch');
});

test('R6 the remaining 70% is refused before the deposit and before the shoot is done', async () => {
  await createGS1024();
  conflict(await pay('GS-1024', 'remaining'));
  assert.equal((await payDeposit('GS-1024')).status, 200);
  conflict(await pay('GS-1024', 'deposit')); // deposit twice
  conflict(await pay('GS-1024', 'remaining')); // photo job of GS-1024 is not "Đã xong"
  assert.equal((await get('GS-1024')).paidAmount, 540000);
});

test('R6 the remaining 70% is refused before the photo choice, allowed after it', async () => {
  conflict(await pay('GS-1023', 'remaining'));
  assert.equal((await select('GS-1023', ['ph-1', 'ph-2'])).status, 200);
  const ok = await pay('GS-1023', 'remaining');
  assert.equal(ok.status, 201);
  assert.equal(ok.body.payment.type, 'remaining');
});

test('R6 Nhận ảnh only when everything is paid and the final link is there, then Hoàn thành', async () => {
  // GS-1023: deposit only. Link added, still owes 70%.
  conflict(await receive('GS-1023'));
  assert.equal((await finalLink('GS-1023')).status, 200);
  conflict(await receive('GS-1023'));
  assert.equal((await select('GS-1023', ['ph-1'])).status, 200);
  const { payment } = await startPayment('linh', 'GS-1023', 'remaining');
  const back = await api()
    .post('/api/payments/vnpay-return')
    .set(await bearer('linh'))
    .send(vnpResult(payment));
  assert.equal(back.status, 200);
  assert.equal(back.body.booking.paidAmount, 1800000);
  assert.equal(back.body.booking.status, 'Đã đặt lịch', 'paying in full does not complete the booking');
  const done = await receive('GS-1023');
  assert.equal(done.status, 200);
  assert.equal(done.body.booking.status, 'Hoàn thành');
});

test('R6 a fully paid booking without the final link cannot be received; with it, Hoàn thành once', async () => {
  conflict(await receive('GS-1021'));
  assert.equal((await finalLink('GS-1021')).status, 200);
  const done = await receive('GS-1021');
  assert.equal(done.status, 200);
  assert.equal(done.body.booking.status, 'Hoàn thành');
  conflict(await receive('GS-1021'));
  conflict(
    await api()
      .post('/api/bookings/GS-1021/cancel')
      .set(await bearer('thao'))
      .send({ reason: 'Khách đổi ý.' }),
  );
  conflict(await finalLink('GS-1021'));
});

test('R6 the final link on a Chờ cọc 30% booking is refused with 409', async () => {
  conflict(await finalLink('GS-1022'));
  assert.equal((await get('GS-1022')).finalLink, null);
  assert.equal((await finalLink('GS-1023')).status, 200);
});

test('R6 a status field in PATCH and POST bodies is ignored', async () => {
  const patch = await api()
    .patch('/api/bookings/GS-1022')
    .set(await bearer('thao'))
    .send({
      date: '2026-10-31',
      makeup: null,
      shoot: { start: '13:00', end: '16:00', staffId: 'u-ha', roomId: 'room-a' },
      status: 'Hoàn thành',
    });
  assert.equal(patch.status, 200);
  assert.equal(patch.body.booking.status, 'Chờ cọc 30%');

  await createGS1024();
  const p = await pay('GS-1024', 'deposit', { status: 'Thành công' });
  assert.equal(p.status, 201);
  assert.equal(p.body.payment.status, 'Chờ thanh toán');
  assert.equal((await get('GS-1024')).status, 'Chờ cọc 30%');

  const r = await api()
    .post('/api/bookings/GS-1024/receive')
    .set(await bearer('linh'))
    .send({ status: 'Hoàn thành' });
  conflict(r);
  assert.equal((await get('GS-1024')).status, 'Chờ cọc 30%');
});

test('R6 cancelling twice and rescheduling a cancelled booking are refused with 409', async () => {
  const c = await api()
    .post('/api/bookings/GS-1022/cancel')
    .set(await bearer('thao'))
    .send({ reason: 'Lớp đổi ngày.' });
  assert.equal(c.status, 200);
  assert.equal(c.body.booking.status, 'Đã hủy');
  conflict(
    await api()
      .post('/api/bookings/GS-1022/cancel')
      .set(await bearer('thao'))
      .send({ reason: 'Hủy lại.' }),
  );
  conflict(
    await api()
      .patch('/api/bookings/GS-1022')
      .set(await bearer('thao'))
      .send({
        date: '2026-11-07',
        makeup: null,
        shoot: { start: '08:00', end: '11:00', staffId: 'u-ha', roomId: 'room-a' },
      }),
  );
  conflict(
    await api()
      .post('/api/bookings/GS-1022/payments')
      .set(await bearer('customer2'))
      .send({ type: 'deposit' }),
  );
  assert.equal((await get('GS-1022')).status, 'Đã hủy');
});
