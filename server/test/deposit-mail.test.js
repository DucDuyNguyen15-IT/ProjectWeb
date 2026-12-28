// The e-mail after a successful deposit goes to an SQS queue. SQSClient.send is replaced here, so no test reaches AWS.
import { test, beforeEach, afterEach, mock } from 'node:test';
import assert from 'node:assert/strict';
import { SQSClient } from '@aws-sdk/client-sqs';
import { api, seed, pool, config, bearer, createGS1024, startPayment, vnpResult } from './helpers.js';

let sent;
let statusWhenSent;

beforeEach(async () => {
  await seed();
  await createGS1024();
  sent = [];
  config.mailQueue = {
    url: 'https://sqs.test/mail.fifo',
    region: 'ap-southeast-1',
    accessKeyId: 'test',
    secretAccessKey: 'test',
  };
  mock.method(SQSClient.prototype, 'send', async ({ input }) => {
    sent.push(input);
    // Asked on another connection: sees the deposit only when it is already committed.
    statusWhenSent = pool.query("SELECT status FROM bookings WHERE id = 'GS-1024'").then((r) => r.rows[0].status);
    return {};
  });
});
afterEach(() => {
  mock.restoreAll();
  config.mailQueue = null;
});

const giveResult = async (body) =>
  api()
    .post('/api/payments/vnpay-return')
    .set(await bearer('linh'))
    .send(body);

test('deposit mail: one message with the amount, the time and what is left, sent after the commit', async () => {
  const { payment } = await startPayment('linh', 'GS-1024', 'deposit');
  assert.equal((await giveResult(vnpResult(payment))).status, 200);
  assert.equal(sent.length, 1);
  assert.equal(await statusWhenSent, 'Đã đặt lịch');
  assert.equal(sent[0].QueueUrl, 'https://sqs.test/mail.fifo');
  assert.equal(sent[0].MessageGroupId, 'GS-1024');
  assert.equal(sent[0].MessageDeduplicationId, payment.gatewayRef);
  const mail = JSON.parse(sent[0].MessageBody);
  assert.equal(mail.to, 'linh@gradstudio.test');
  assert.match(mail.subject, /GS-1024/);
  for (const part of ['540.000đ', '1.260.000đ', '24/10/2026', '13:00–14:00', '14:00–16:00', 'Phòng B', 'Makeup'])
    assert.ok(mail.text.includes(part), part);
});

test('deposit mail: the same VNPay result twice sends one message', async () => {
  const { payment } = await startPayment('linh', 'GS-1024', 'deposit');
  const result = vnpResult(payment);
  assert.equal((await giveResult(result)).status, 200);
  assert.equal((await giveResult(result)).status, 200);
  assert.equal(sent.length, 1);
});

test('deposit mail: a cancelled payment and a result with a wrong signature send nothing', async () => {
  const { payment } = await startPayment('linh', 'GS-1024', 'deposit');
  assert.equal((await giveResult(vnpResult(payment, { secret: 'wrong' }))).status, 400);
  const res = await giveResult(vnpResult(payment, { code: '24' }));
  assert.equal(res.body.payment.status, 'Thất bại');
  assert.equal(sent.length, 0);
});

test('deposit mail: when the queue is down the payment still succeeds and stays saved', async () => {
  mock.method(SQSClient.prototype, 'send', async () => {
    sent.push('tried');
    throw new Error('queue down');
  });
  const { payment } = await startPayment('linh', 'GS-1024', 'deposit');
  const res = await giveResult(vnpResult(payment));
  assert.equal(res.status, 200);
  assert.equal(res.body.payment.status, 'Thành công');
  assert.deepEqual(sent, ['tried']);
  const { rows } = await pool.query("SELECT status, paid_amount FROM bookings WHERE id = 'GS-1024'");
  assert.deepEqual(rows[0], { status: 'Đã đặt lịch', paid_amount: 540000 });
});
