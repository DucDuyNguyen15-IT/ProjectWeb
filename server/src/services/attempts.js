// Limits on repeated tries: wrong passwords, and codes sent by e-mail. Over the limit, a try is refused before the slow or costly step.
// Kept in this process only: a restart starts the count again.
import { ApiError } from '../middleware/errors.js';

const MINUTE = 60_000;
const PASSWORD = { max: 5, windowMs: 15 * MINUTE, message: 'Sai mật khẩu quá nhiều lần.' };
export const CODE = { max: 20, windowMs: 24 * 60 * MINUTE, message: 'Mạng này đã xin mã quá nhiều lần.' };
const tries = new Map(); // key → {count, until}

// Counts the try before the slow password check, so many tries at the same moment are counted too.
export function countTry(key, { max, windowMs, message } = PASSWORD) {
  const now = Date.now();
  for (const [k, t] of tries) if (now >= t.until) tries.delete(k);
  const t = tries.get(key) ?? { count: 0, until: now + windowMs };
  if (t.count >= max) {
    const minutes = Math.ceil((t.until - now) / MINUTE);
    const wait = minutes > 60 ? `${Math.ceil(minutes / 60)} giờ` : `${minutes} phút`;
    throw new ApiError(429, 'TOO_MANY_REQUESTS', `${message} Thử lại sau ${wait}.`);
  }
  t.count += 1;
  tries.set(key, t);
}

export const clearTries = (key) => tries.delete(key);
