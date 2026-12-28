// VNPay sandbox (06-payments.md): signed pay URL out, signature check on the result the browser brings back. No IPN.
import crypto from 'node:crypto';
import { config } from '../config.js';

// VNPay's signing data: vnp_* keys except the hash ones, sorted, `k=v` joined by '&', values URL-encoded with '+' for spaces.
function signData(params) {
  return Object.keys(params)
    .filter((k) => k.startsWith('vnp_') && k !== 'vnp_SecureHash' && k !== 'vnp_SecureHashType')
    .sort()
    .map((k) => `${k}=${encodeURIComponent(params[k]).replace(/%20/g, '+')}`)
    .join('&');
}
const hmac = (data) =>
  crypto.createHmac('sha512', config.vnp.hashSecret).update(Buffer.from(data, 'utf8')).digest('hex');

// "yyyyMMddHHmmss" in GMT+7 of a real moment (VNPay refuses payments created in the past, so never APP_NOW).
const vnpDate = (ms) => new Date(ms + 7 * 3600 * 1000).toISOString().replace(/\D/g, '').slice(0, 14);

export const PAY_MINUTES = 15; // how long the payment page stays open

// createdAt: of the payment, so the same payment opened again keeps its end time.
export function payUrl({ amount, txnRef, orderInfo, ip, createdAt = new Date() }) {
  const now = createdAt.getTime();
  const params = {
    vnp_Version: '2.1.0',
    vnp_Command: 'pay',
    vnp_TmnCode: config.vnp.tmnCode,
    vnp_Amount: String(amount * 100),
    vnp_CurrCode: 'VND',
    vnp_TxnRef: txnRef,
    vnp_OrderInfo: orderInfo,
    vnp_OrderType: 'other',
    vnp_Locale: 'vn',
    vnp_ReturnUrl: config.vnp.returnUrl,
    vnp_IpAddr: ip,
    vnp_CreateDate: vnpDate(now),
    vnp_ExpireDate: vnpDate(now + PAY_MINUTES * 60 * 1000),
  };
  const data = signData(params);
  return `${config.vnp.url}?${data}&vnp_SecureHash=${hmac(data)}`;
}

// true only when vnp_SecureHash (128 hex) is the HMAC of the other vnp_* params; constant-time compare.
export function verify(params) {
  const got = params.vnp_SecureHash;
  if (typeof got !== 'string' || !/^[0-9a-fA-F]{128}$/.test(got)) return false;
  return crypto.timingSafeEqual(Buffer.from(got, 'hex'), Buffer.from(hmac(signData(params)), 'hex'));
}
