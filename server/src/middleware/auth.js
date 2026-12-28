// JWT sign-in. The role is read from the verified token, never from a request body.
import jwt from 'jsonwebtoken';
import { config } from '../config.js';
import { query } from '../db/pool.js';
import { unauthenticated, forbidden } from './errors.js';

export const signToken = (user) =>
  jwt.sign({ sub: user.id, role: user.role, v: user.token_version ?? 0 }, config.jwtSecret, {
    algorithm: 'HS256',
    expiresIn: '8h',
  });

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
  const m = /^Bearer (\S+)$/.exec(req.get('authorization') || '');
  req.user = (m && (await userFromToken(m[1])))?.user ?? null;
  next();
}

// 401 without a valid token, 403 for a role not in the list.
export function need(req, roles, message) {
  if (!req.user) throw unauthenticated();
  if (!roles.includes(req.user.role)) throw forbidden(message);
  return req.user;
}
