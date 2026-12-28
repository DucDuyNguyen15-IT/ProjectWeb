// Web sessions: one row per sign-in, and a refresh token that is replaced each time it is used (01-auth.md).
// Dates are real time (now()), not APP_NOW, like the tokens themselves.
import crypto from 'node:crypto';
import { query, tx } from '../db/pool.js';

export const IDLE_S = 7 * 24 * 60 * 60;
// Unused for 7 days, or 30 days old, whichever comes first.
const EXPIRES = `LEAST(now() + interval '${IDLE_S} seconds', created_at + interval '30 days')`;
// Two tabs, or a retry, may send the same token at the same moment. After this it is a stolen copy.
const GRACE = "interval '10 seconds'";

// The token is 256 random bits, so a fast hash is enough: there is nothing to guess.
const hashOf = (token) => crypto.createHash('sha256').update(token).digest('hex');

async function newToken(db, sessionId) {
  const token = crypto.randomBytes(32).toString('base64url');
  await db.query('INSERT INTO refresh_tokens (hash, session_id) VALUES ($1,$2)', [hashOf(token), sessionId]);
  return token;
}

// {id, refreshToken}
export const openSession = (userId) =>
  tx(async (db) => {
    await db.query('DELETE FROM sessions WHERE expires_at <= now()');
    const id = crypto.randomUUID();
    await db.query(
      `INSERT INTO sessions (id, user_id, expires_at) VALUES ($1,$2, now() + interval '${IDLE_S} seconds')`,
      [id, userId],
    );
    return { id, refreshToken: await newToken(db, id) };
  });

// {id, userId, refreshToken}, or null when the token is unknown, expired or used before.
export async function rotateSession(refreshToken) {
  if (!refreshToken) return null;
  const hash = hashOf(refreshToken);
  return tx(async (db) => {
    // The session is locked first: of two requests with one token, the second sees that it was replaced.
    const { rows } = await db.query(
      `SELECT id, user_id, expires_at <= now() AS expired FROM sessions
        WHERE id = (SELECT session_id FROM refresh_tokens WHERE hash = $1) FOR UPDATE`,
      [hash],
    );
    const s = rows[0];
    if (!s) return null;
    const {
      rows: [t],
    } = await db.query(
      `SELECT COALESCE(replaced_at < now() - ${GRACE}, false) AS reused FROM refresh_tokens WHERE hash = $1`,
      [hash],
    );
    if (s.expired || t.reused) {
      if (t.reused) console.warn(`Refresh token bị dùng lại: đã hủy phiên ${s.id} của ${s.user_id}.`);
      await db.query('DELETE FROM sessions WHERE id = $1', [s.id]);
      return null;
    }
    await db.query('UPDATE refresh_tokens SET replaced_at = COALESCE(replaced_at, now()) WHERE hash = $1', [hash]);
    await db.query(`UPDATE sessions SET expires_at = ${EXPIRES} WHERE id = $1`, [s.id]);
    return { id: s.id, userId: s.user_id, refreshToken: await newToken(db, s.id) };
  });
}

export const closeSession = (refreshToken) =>
  query('DELETE FROM sessions WHERE id = (SELECT session_id FROM refresh_tokens WHERE hash = $1)', [
    hashOf(refreshToken),
  ]);
export const closeAllSessions = (userId) => query('DELETE FROM sessions WHERE user_id = $1', [userId]);
