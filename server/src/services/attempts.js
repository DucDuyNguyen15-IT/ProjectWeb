// Wrong passwords: after 5 in 15 minutes for the same key, the next tries are refused before the password is checked.
// Kept in this process only: a restart starts the count again.
import { ApiError } from '../middleware/errors.js';

const MAX = 5;
const WINDOW_MS = 15 * 60_000;
const tries = new Map(); // key → {count, since}

// Counts the try before the slow password check, so many tries at the same moment are counted too.
export function countTry(key) {
  const now = Date.now();
  for (const [k, t] of tries) if (now - t.since >= WINDOW_MS) tries.delete(k);
  const t = tries.get(key) ?? { count: 0, since: now };
  if (t.count >= MAX) {
    const minutes = Math.ceil((t.since + WINDOW_MS - now) / 60_000);
    throw new ApiError(429, 'TOO_MANY_REQUESTS', `Sai mật khẩu quá nhiều lần. Thử lại sau ${minutes} phút.`);
  }
  t.count += 1;
  tries.set(key, t);
}

export const clearTries = (key) => tries.delete(key);
