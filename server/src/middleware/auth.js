// JWT sign-in. The role is read from the verified token, never from a request body.
import jwt from 'jsonwebtoken';
import { config } from '../config.js';
import { query } from '../db/pool.js';
import { IDLE_S } from '../services/sessions.js';
import { unauthenticated, forbidden } from './errors.js';

const ACCESS_S = 15 * 60;
const TOOL_S = 8 * 60 * 60;

// sid: the web session the token belongs to. Without it, it is the token in the body of a sign-in, for tools.
export const signToken = (user, sid) =>
  jwt.sign({ sub: user.id, role: user.role, v: user.token_version ?? 0, sid }, config.jwtSecret, {
    algorithm: 'HS256',
    expiresIn: sid ? ACCESS_S : TOOL_S,
  });

// The web app's two cookies, which scripts cannot read (01-auth.md, "Cookie phiên").
const ACCESS = 'gradstudio_access';
const REFRESH = 'gradstudio_refresh';
const options = (req, path) => ({ httpOnly: true, sameSite: 'strict', path, secure: req.secure });
export function setSessionCookies(req, res, user, session) {
  res.cookie(ACCESS, signToken(user, session.id), { ...options(req, '/api'), maxAge: ACCESS_S * 1000 });
  res.cookie(REFRESH, session.refreshToken, { ...options(req, '/api/auth'), maxAge: IDLE_S * 1000 });
}
export function clearSessionCookies(req, res) {
  res.clearCookie(ACCESS, options(req, '/api'));
  res.clearCookie(REFRESH, options(req, '/api/auth'));
}

// Our tokens need no decoding: anything else in a cookie fails the check of the token.
const cookie = (headers, name) => new RegExp(`(?:^|;\\s*)${name}=([^;\\s]+)`).exec(headers.cookie ?? '')?.[1] ?? null;
export const accessToken = (headers) => cookie(headers, ACCESS);
export const refreshToken = (headers) => (sameOrigin(headers) ? cookie(headers, REFRESH) : null);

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
    `SELECT id, name, token_version FROM users u WHERE id = $1 AND password_hash IS NOT NULL
        AND ($2::uuid IS NULL OR EXISTS (SELECT 1 FROM sessions WHERE id = $2 AND user_id = u.id AND expires_at > now()))`,
    [payload.sub, payload.sid ?? null], // a signed-out session stops its access token at once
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
  else if (['GET', 'HEAD'].includes(req.method) || sameOrigin(req.headers)) token = accessToken(req.headers);
  req.user = (token && (await userFromToken(token)))?.user ?? null;
  next();
}

// 401 without a valid token, 403 for a role not in the list.
export function need(req, roles, message) {
  if (!req.user) throw unauthenticated();
  if (!roles.includes(req.user.role)) throw forbidden(message);
  return req.user;
}
