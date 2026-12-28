// Does the person registering, or resetting a password, own this e-mail? Amazon Cognito sends a 6-digit code and says whether it is right (infra/signup.tf).
// Only its public endpoints are used, so the server needs no AWS key here. Accounts, passwords and roles stay in our database.
import crypto from 'node:crypto';
import jwt from 'jsonwebtoken';
import { config } from '../config.js';
import { ApiError, conflict, validation } from '../middleware/errors.js';
import { countTry, CODE } from './attempts.js';

const WAIT_MS = 60_000; // between two codes to the same address
const lastSent = new Map(); // e-mail → time, in this process only

const serverError = (message) => new ApiError(500, 'SERVER_ERROR', message);
const badCode = (message) => validation({ code: message });

// {} when Cognito agrees, {error: name} when it refuses. Throws when it cannot be reached.
async function cognito(action, input) {
  const res = await fetch(`https://cognito-idp.${config.cognito.region}.amazonaws.com/`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/x-amz-json-1.1',
      'X-Amz-Target': `AWSCognitoIdentityProviderService.${action}`,
    },
    body: JSON.stringify({ ClientId: config.cognito.clientId, ...input }),
    signal: AbortSignal.timeout(10_000),
  });
  if (res.ok) return {};
  const { __type } = await res.json();
  return { error: String(__type).split('#').pop() };
}

/**
 * Sends a code and returns the token that ties it to this address for 15 minutes.
 * Every request is a new Cognito user with a random name, so an address can be used again after a re-seed.
 * purpose: what the code is for ('register' | 'reset'); a code for one is refused for the other.
 * ip: the caller's address. The studio has few e-mails a day, so one address may not ask for all of them.
 * deliver false: nothing is sent, but the answer and the wait are the same (an unknown address at a password reset).
 */
export async function sendCode(email, purpose, { ip, deliver = true }) {
  const now = Date.now();
  for (const [key, at] of lastSent) if (now - at >= WAIT_MS) lastSent.delete(key);
  if (lastSent.has(email)) {
    const seconds = Math.ceil((lastSent.get(email) + WAIT_MS - now) / 1000);
    throw conflict(`Mã vừa được gửi. Đợi ${seconds} giây rồi gửi lại.`);
  }
  countTry(`code ${ip}`, CODE);
  lastSent.set(email, now); // before the call: two requests at once send one e-mail

  const username = crypto.randomUUID();
  const token = () =>
    // No sub and no role: middleware/auth.js never takes it for a sign-in token.
    jwt.sign({ email, username, purpose }, config.jwtSecret, { algorithm: 'HS256', expiresIn: '15m' });
  if (!deliver) return token();
  // Cognito asks for a password. This one is thrown away: nobody signs in through Cognito.
  const password = `Aa1!${crypto.randomBytes(24).toString('hex')}`;
  const { error } = await cognito('SignUp', {
    Username: username,
    Password: password,
    UserAttributes: [{ Name: 'email', Value: email }],
  }).catch((e) => ({ error: e.message }));
  if (error) {
    lastSent.delete(email);
    console.error(`Chưa gửi được mã xác minh: ${error}`);
    throw serverError('Chưa gửi được mã tới e-mail này. Thử lại sau.');
  }
  return token();
}

/**
 * Returns when the code is right for this address; otherwise throws 400 at fields.code. A code works once.
 * known false: the address has no account. Answered like a wrong code, after the same checks as a real account.
 */
export async function checkCode({ verificationToken, code }, email, purpose, { known = true } = {}) {
  if (typeof code !== 'string' || !/^\d{6}$/.test(code)) throw badCode('Nhập mã 6 số trong e-mail.');
  let sent;
  try {
    sent = jwt.verify(verificationToken, config.jwtSecret, { algorithms: ['HS256'] });
  } catch {
    throw badCode('Mã đã hết hạn. Hãy gửi lại mã.');
  }
  if (sent.purpose !== purpose || sent.email !== email) throw badCode('Mã này không phải của e-mail đang nhập.');
  if (!known) throw badCode('Mã không đúng.');

  const { error } = await cognito('ConfirmSignUp', { Username: sent.username, ConfirmationCode: code }).catch((e) => {
    console.error(`Chưa kiểm tra được mã xác minh: ${e.message}`);
    throw serverError('Chưa kiểm tra được mã. Thử lại sau.');
  });
  if (!error) return;
  if (error === 'CodeMismatchException') throw badCode('Mã không đúng.');
  if (error === 'ExpiredCodeException' || error === 'NotAuthorizedException')
    throw badCode('Mã đã hết hạn hoặc đã dùng. Hãy gửi lại mã.');
  if (error === 'TooManyFailedAttemptsException' || error === 'LimitExceededException')
    throw badCode('Nhập sai quá nhiều lần. Hãy gửi lại mã.');
  console.error(`Chưa kiểm tra được mã xác minh: ${error}`);
  throw serverError('Chưa kiểm tra được mã. Thử lại sau.');
}
