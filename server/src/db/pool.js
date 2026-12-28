// One pg pool for the app; every query passes request data as $1, $2… parameters (S1).
import pg from 'pg';
import { config } from '../config.js';

export const pool = new pg.Pool({ connectionString: config.databaseUrl, max: 10 });

// A cut connection (database restart) is an 'error' event, and an event nobody listens to stops Node.
// The pool drops the dead connection itself and opens a new one for the next query.
const onLost = (e) => console.error('Database connection lost:', e.message);
pool.on('error', onLost);

export const query = (text, params) => pool.query(text, params);

// Runs fn(client) in one transaction; any throw rolls back, so a refused request changes nothing and uses no id.
export async function tx(fn) {
  const client = await pool.connect();
  let lost; // given to release(): a dead connection is thrown away, not reused
  const onError = (e) => {
    lost = e;
    onLost(e);
  };
  client.on('error', onError); // the pool only listens to the connections it is not lending
  try {
    await client.query('BEGIN');
    const out = await fn(client);
    await client.query('COMMIT');
    return out;
  } catch (e) {
    await client.query('ROLLBACK').catch(() => {});
    throw e;
  } finally {
    client.off('error', onError);
    client.release(lost);
  }
}

// Sequential readable ids (m-3, p-1, GS-1024, pay-1…) taken inside the caller's transaction.
export async function nextId(client, name) {
  const { rows } = await client.query(
    'UPDATE counters SET value = value + 1 WHERE name = $1 RETURNING value - 1 AS id',
    [name],
  );
  return rows[0].id;
}
