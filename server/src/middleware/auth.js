// JWT sign-in. The role is read from the verified token, never from a request body.
import jwt from 'jsonwebtoken';
import { config } from '../config.js';
import { query } from '../db/pool.js';
import { unauthenticated, forbidden } from './errors.js';

export const signToken = (user) =>
  jwt.sign({ sub: user.id, role: user.role }, config.jwtSecret, { algorithm: 'HS256', expiresIn: '8h' });

// Sets req.user = {id, name, role} for a valid token; a missing or bad token leaves it null (routes answer 401).
export async function authenticate(req, res, next) {
  req.user = null;
  const m = /^Bearer (\S+)$/.exec(req.get('authorization') || '');
  if (!m) return next();
  let payload;
  try {
    payload = jwt.verify(m[1], config.jwtSecret, { algorithms: ['HS256'] }); // rejects alg none, other secrets, edits, expiry
  } catch {
    return next();
  }
  const { rows } = await query('SELECT id, name FROM users WHERE id = $1 AND password_hash IS NOT NULL', [payload.sub]);
  if (rows[0] && typeof payload.role === 'string')
    req.user = { id: rows[0].id, name: rows[0].name, role: payload.role };
  next();
}

// 401 without a valid token, 403 for a role not in the list.
export function need(req, roles, message) {
  if (!req.user) throw unauthenticated();
  if (!roles.includes(req.user.role)) throw forbidden(message);
  return req.user;
}
