// JWT sign-in. The role is read from the verified token, never from a request body.
import jwt from 'jsonwebtoken';
import { config } from '../config.js';
import { query } from '../db/pool.js';
import { unauthenticated, forbidden } from './errors.js';

const SESSION_S = 8 * 60 * 60;

export const signToken = (user) =>
  jwt.sign({ sub: user.id, role: user.role, v: user.token_version ?? 0 }, config.jwtSecret, {
    algorithm: 'HS256',
    expiresIn: SESSION_S,
  });

// The web app's session: the token in a cookie that scripts cannot read (01-auth.md, "Cookie phiên").
const COOKIE = 'gradstudio_session';
const cookieOptions = (req) => ({ httpOnly: true, sameSite: 'strict', path: '/api', secure: req.secure });
export const setSessionCookie = (req, res, token) =>
  res.cookie(COOKIE, token, { ...cookieOptions(req), maxAge: SESSION_S * 1000 });
export const clearSessionCookie = (req, res) => res.clearCookie(COOKIE, cookieOptions(req));

// A JWT needs no decoding: anything else in the cookie fails the check of the token.
export const cookieToken = (headers) =>
  new RegExp(`(?:^|;\\s*)${COOKIE}=([^;\\s]+)`).exec(headers.cookie ?? '')?.[1] ?? null;

// CSRF: the browser says which page sent the request, and it must be ours. SameSite alone lets another port through.
// Behind a proxy the page's address is in X-Forwarded-Host; another site cannot set that header without CORS.
export function sameOrigin({ origin, host, 'x-forwarded-host': forwarded }) {
  if (!origin || !URL.canParse(origin)) return false;
  return new URL(origin).host === (forwarded ?? host);
}

// {user: {id, name, role}, expiresAt} for a valid token of an existing account, else null.
export async function userFromToken(token) {
  let payload;
  try {
    payload = jwt.verify(token, config.jwtSecret, { algorithms: ['HS256'] }); // rejects alg none, other secrets, edits, expiry
  } catch {
    return null;
  }
  const { rows } = await query(
    'SELECT id, name, token_version FROM users WHERE id = $1 AND password_hash IS NOT NULL',
    [payload.sub],
  );
  if (!rows[0] || typeof payload.role !== 'string') return null;
  if ((payload.v ?? 0) !== rows[0].token_version) return null; // signed before the password was changed
  return { user: { id: rows[0].id, name: rows[0].name, role: payload.role }, expiresAt: payload.exp * 1000 };
}

// Sets req.user for a valid token; a missing or bad token leaves it null (routes answer 401).
export async function authenticate(req, res, next) {
  const header = req.get('authorization');
  let token = null;
  if (header) token = /^Bearer (\S+)$/.exec(header)?.[1];
  else if (['GET', 'HEAD'].includes(req.method) || sameOrigin(req.headers)) token = cookieToken(req.headers);
  req.user = (token && (await userFromToken(token)))?.user ?? null;
  next();
}

// 401 without a valid token, 403 for a role not in the list.
export function need(req, roles, message) {
  if (!req.user) throw unauthenticated();
  if (!roles.includes(req.user.role)) throw forbidden(message);
  return req.user;
}
