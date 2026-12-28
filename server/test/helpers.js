// Shared by every test file: the app under test, a fresh seed, demo sign-in, and a VNPay result
// signed here (independently of src/) with the test environment's VNP_HASH_SECRET.
import { after } from 'node:test';
import crypto from 'node:crypto';
import request from 'supertest';
import { createApp } from '../src/app.js';
import { seed } from '../src/db/seed.js';
import { pool } from '../src/db/pool.js';
import { config } from '../src/config.js';

// Tests never reach real services, even when server/.env has them switched on.
config.s3 = null;
config.mailQueue = null;
config.cognito = null;
config.smtp.host = '';

export const app = createApp();
export const api = () => request(app);
export { seed, pool, config };

after(() => pool.end());

export const ACCOUNTS = {
  linh: ['linh@gradstudio.test', 'linh-demo'],
  customer2: ['giabao@gradstudio.test', 'giabao-demo'],
  thao: ['thao@gradstudio.test', 'thao-demo'],
  mai: ['mai@gradstudio.test', 'mai-demo'],
  tuan: ['tuan@gradstudio.test', 'tuan-demo'],
  staff3: ['ha@gradstudio.test', 'ha-demo'],
  superadmin: ['superadmin@gradstudio.test', 'superadmin-demo'],
};

const tokens = {};
export async function token(name) {
  if (tokens[name]) return tokens[name];
  const [email, password] = ACCOUNTS[name];
  const res = await api().post('/api/auth/login').send({ email, password });
  if (res.status !== 200) throw new Error(`login ${name}: ${res.status} ${res.text}`);
  tokens[name] = res.body.token;
  return tokens[name];
}
export const bearer = async (name) => ({ Authorization: `Bearer ${await token(name)}` });

export const P1 = {
  date: '2026-10-24',
  makeup: { start: '13:00', end: '14:00', staffId: 'u-mai' },
  shoot: { start: '14:00', end: '16:00', staffId: 'u-tuan', roomId: 'room-b' },
};

// The story up to G6: Thảo proposes 13:00 (p-1), Linh accepts, Thảo creates GS-1024.
export async function createGS1024(slot = P1) {
  const p = await api()
    .post('/api/conversations/c-linh/proposals')
    .set(await bearer('thao'))
    .send(slot);
  if (p.status !== 201) throw new Error(`proposal: ${p.status} ${p.text}`);
  const a = await api()
    .post(`/api/conversations/c-linh/proposals/${p.body.proposal.id}/answer`)
    .set(await bearer('linh'))
    .send({ answer: 'accept' });
  if (a.status !== 200) throw new Error(`answer: ${a.status} ${a.text}`);
  const b = await api()
    .post('/api/bookings')
    .set(await bearer('thao'))
    .send({
      conversationId: 'c-linh',
      proposalId: p.body.proposal.id,
      packageId: 'pkg-tn-premium',
      shootType: 'Tốt nghiệp cá nhân',
      extraIds: ['ex-makeup'],
    });
  if (b.status !== 201) throw new Error(`booking: ${b.status} ${b.text}`);
  return b.body.booking;
}

// VNPay's documented signing: params sorted by name, values URL-encoded with spaces as '+', HMAC-SHA512.
export function signVnp(params, secret = config.vnp.hashSecret) {
  const data = Object.keys(params)
    .filter((k) => k.startsWith('vnp_') && k !== 'vnp_SecureHash' && k !== 'vnp_SecureHashType')
    .sort()
    .map((k) => `${k}=${encodeURIComponent(params[k]).replace(/%20/g, '+')}`)
    .join('&');
  return {
    ...params,
    vnp_SecureHash: crypto.createHmac('sha512', secret).update(Buffer.from(data, 'utf8')).digest('hex'),
  };
}

// What VNPay sends back through the browser for a payment, signed. code '00' = paid.
export function vnpResult(payment, { code = '00', amount = payment.amount * 100, txn = '14000001', secret } = {}) {
  return signVnp(
    {
      vnp_Amount: String(amount),
      vnp_BankCode: 'NCB',
      vnp_CardType: 'ATM',
      vnp_OrderInfo: `Thanh toan ${payment.bookingId}`,
      vnp_PayDate: '20261023140500',
      vnp_ResponseCode: code,
      vnp_TmnCode: config.vnp.tmnCode,
      vnp_TransactionNo: txn,
      vnp_TransactionStatus: code,
      vnp_TxnRef: payment.gatewayRef,
    },
    secret,
  );
}

// Start a payment as the booking's customer and return it.
export async function startPayment(who, bookingId, type) {
  const res = await api()
    .post(`/api/bookings/${bookingId}/payments`)
    .set(await bearer(who))
    .send({ type });
  if (res.status !== 201) throw new Error(`payment: ${res.status} ${res.text}`);
  return res.body;
}

export async function payDeposit(bookingId = 'GS-1024', who = 'linh') {
  const { payment } = await startPayment(who, bookingId, 'deposit');
  return api()
    .post('/api/payments/vnpay-return')
    .set(await bearer(who))
    .send(vnpResult(payment));
}

// A real JPEG / PNG header followed by filler: enough for a first-bytes check.
export const JPEG = Buffer.concat([
  Buffer.from([0xff, 0xd8, 0xff, 0xe0, 0x00, 0x10, 0x4a, 0x46, 0x49, 0x46, 0x00]),
  Buffer.alloc(2000, 1),
]);
export const PNG = Buffer.concat([
  Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
  Buffer.alloc(2000, 2),
]);
