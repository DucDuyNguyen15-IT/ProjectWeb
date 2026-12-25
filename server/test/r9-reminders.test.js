// R9 — reminder e-mails reach the customer once, never for a cancelled booking (07-reminders.md).
import { test, beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import { api, seed, bearer, createGS1024, payDeposit } from './helpers.js';
import { runReminders } from '../src/services/reminders.js';

beforeEach(seed);

const mailbox = () => {
  const mails = [];
  return {
    mails,
    send: async (m) => {
      mails.push(m);
    },
  };
};
const reminder = async () =>
  (
    await api()
      .get('/api/reminders')
      .set(await bearer('linh'))
  ).body.reminders.find((r) => r.bookingId === 'GS-1024');

async function bookAndPay() {
  await createGS1024();
  const res = await payDeposit('GS-1024');
  assert.equal(res.status, 200);
  assert.equal(res.body.booking.status, 'Đã đặt lịch');
}

test('R9 the due reminder is e-mailed to Linh naming the booking, the time and the place', async () => {
  await bookAndPay();
  assert.equal((await reminder()).emailStatus, 'Chờ gửi');
  const box = mailbox();
  const result = await runReminders({ send: box.send });
  assert.equal(result.sent, 1);
  assert.equal(result.failed, 0);
  assert.equal(box.mails.length, 1);
  const [mail] = box.mails;
  assert.equal(mail.to, 'linh@gradstudio.test');
  const all = `${mail.subject}\n${mail.text}`;
  for (const s of ['GS-1024', '24/10/2026', '13:00', 'Phòng B']) assert.ok(all.includes(s), `missing ${s}`);
  const r = await reminder();
  assert.equal(r.emailStatus, 'Đã gửi');
  assert.ok(r.sentAt);
});

test('R9 running the reminders again sends nothing new', async () => {
  await bookAndPay();
  const box = mailbox();
  assert.equal((await runReminders({ send: box.send })).sent, 1);
  const second = await runReminders({ send: box.send });
  assert.equal(second.sent, 0);
  assert.equal(box.mails.length, 1);
  assert.equal((await reminder()).emailStatus, 'Đã gửi');
});

test('R9 a cancelled booking gets no e-mail and its reminder shows Đã hủy', async () => {
  await bookAndPay();
  const cancel = await api()
    .post('/api/bookings/GS-1024/cancel')
    .set(await bearer('thao'))
    .send({ reason: 'Khách đổi kế hoạch' });
  assert.equal(cancel.status, 200);
  const box = mailbox();
  const result = await runReminders({ send: box.send });
  assert.equal(result.sent, 0);
  assert.equal(box.mails.length, 0);
  assert.equal((await reminder()).emailStatus, 'Đã hủy');
});

test('R9 if sending fails the reminder stays Chờ gửi and the next run sends it', async () => {
  await bookAndPay();
  const broken = await runReminders({
    send: async () => {
      throw new Error('SMTP down');
    },
  });
  assert.equal(broken.sent, 0);
  assert.equal(broken.failed, 1);
  assert.equal((await reminder()).emailStatus, 'Chờ gửi');
  const box = mailbox();
  assert.equal((await runReminders({ send: box.send })).sent, 1);
  assert.equal(box.mails.length, 1);
  assert.equal(box.mails[0].to, 'linh@gradstudio.test');
  assert.equal((await reminder()).emailStatus, 'Đã gửi');
});
