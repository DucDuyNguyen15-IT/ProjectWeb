// Short access token, rotating refresh token, reuse detection (01-auth.md, "Cookie phiên" and POST /auth/refresh).
import { test, beforeEach, mock } from 'node:test';
import assert from 'node:assert/strict';
import jwt from 'jsonwebtoken';
import { api, seed, pool, config, ACCOUNTS } from './helpers.js';

beforeEach(seed);
const PAGE = { Host: 'studio.test', Origin: 'http://studio.test' };

// The browser's cookies: only the two values, taken from every answer like a browser does.
class Browser {
  jar = {};
  async send(method, path, body, headers = PAGE) {
    const Cookie = Object.entries(this.jar)
      .map(([k, v]) => `${k}=${v}`)
      .join('; ');
    const request = api();
    const res = await request[method](`/api${path}`)
      .set({ ...headers, ...(Cookie ? { Cookie } : {}) })
      .send(body);
    this.setCookies = res.headers['set-cookie'] ?? [];
    for (const c of this.setCookies) {
      const [, name, value] = /^(\w+)=([^;]*)/.exec(c);
      if (value) this.jar[name] = value;
      else delete this.jar[name];
    }
    return res;
  }
  login(name = 'linh', password = ACCOUNTS[name][1]) {
    return this.send('post', '/auth/login', { email: ACCOUNTS[name][0], password });
  }
  me = async () => (await this.send('get', '/auth/me')).status;
  refresh = (headers) => this.send('post', '/auth/refresh', undefined, headers);
  copy() {
    const b = new Browser();
    b.jar = { ...this.jar };
    return b;
  }
}
const signedIn = async (name) => {
  const b = new Browser();
  assert.equal((await b.login(name)).status, 200);
  return b;
};
// Time passes for what is stored: every date in the two tables moves back.
const later = (interval) =>
  pool.query(
    `WITH s AS (UPDATE sessions SET created_at = created_at - $1::interval, expires_at = expires_at - $1::interval)
     UPDATE refresh_tokens SET replaced_at = replaced_at - $1::interval`,
    [interval],
  );

test('REFRESH a page gets two HttpOnly cookies and no token in the body; the database has only a hash', async () => {
  const b = new Browser();
  const res = await b.login();
  assert.deepEqual(res.body, { user: { id: 'u-linh', name: 'Linh', role: 'customer' } });
  const cookie = b.setCookies.find((c) => c.startsWith('gradstudio_refresh='));
  for (const part of [/; HttpOnly/, /; SameSite=Strict/, /; Path=\/api\/auth(;|$)/, /; Max-Age=604800/])
    assert.match(cookie, part);
  const { exp, iat } = jwt.decode(b.jar.gradstudio_access);
  assert.equal(exp - iat, 15 * 60);
  const { rows } = await pool.query('SELECT * FROM refresh_tokens');
  assert.equal(rows.length, 1);
  assert.ok(!JSON.stringify(rows).includes(b.jar.gradstudio_refresh));
});

test('REFRESH an expired access token is renewed, and the refresh token changes every time', async () => {
  const b = await signedIn();
  const first = b.jar.gradstudio_refresh;
  delete b.jar.gradstudio_access;
  assert.equal(await b.me(), 401);
  const res = await b.refresh();
  assert.equal(res.status, 200);
  assert.deepEqual(res.body, { user: { id: 'u-linh', name: 'Linh', role: 'customer' } });
  assert.notEqual(b.jar.gradstudio_refresh, first);
  assert.equal(await b.me(), 200);
});

test('REFRESH a stolen, already used token ends the session for the thief and the owner', async () => {
  mock.method(console, 'warn', () => {});
  const owner = await signedIn();
  const phone = await signedIn();
  const thief = owner.copy();
  assert.equal((await owner.refresh()).status, 200);
  await later('1 minute');
  assert.equal((await thief.refresh()).status, 401);
  assert.deepEqual(thief.jar, {});
  assert.equal(await owner.me(), 401, 'the access token stops at once');
  assert.equal((await owner.refresh()).status, 401);
  assert.equal(await phone.me(), 200, 'another device stays signed in');
  const said = console.warn.mock.calls.map((c) => c.arguments.join(' ')).join();
  assert.match(said, /u-linh/);
  assert.doesNotMatch(said, /gradstudio_|eyJ/);
  mock.restoreAll();
});

test('REFRESH two tabs at the same moment both stay signed in', async () => {
  const [a, b] = [await signedIn()].flatMap((x) => [x, x.copy()]);
  const answers = await Promise.all([a.refresh(), b.refresh()]);
  assert.deepEqual(
    answers.map((r) => r.status),
    [200, 200],
  );
  assert.deepEqual([await a.me(), await b.me()], [200, 200]);
  await later('1 minute');
  assert.deepEqual([(await a.refresh()).status, (await b.refresh()).status], [200, 200]);
});

test('REFRESH a session ends after 7 idle days, and after 30 days in any case', async () => {
  const idle = await signedIn();
  const busy = await signedIn();
  for (let day = 0; day < 24; day += 6) {
    await later('6 days');
    assert.equal((await busy.refresh()).status, 200, `day ${day + 6}`);
  }
  assert.equal((await idle.refresh()).status, 401);
  await later('5 days');
  assert.equal((await busy.refresh()).status, 200, 'day 29');
  await later('2 days');
  assert.equal((await busy.refresh()).status, 401, 'day 31');
  assert.equal(await busy.me(), 401);
});

test('REFRESH sign-out kills copies of both tokens; a password change signs every other device out', async () => {
  const b = await signedIn();
  const stolen = b.copy();
  assert.equal((await b.send('post', '/auth/logout')).status, 200);
  assert.deepEqual(b.jar, {});
  assert.equal(await stolen.me(), 401);
  assert.equal((await stolen.refresh()).status, 401);

  const [laptop, phone] = [await signedIn(), await signedIn()];
  const res = await laptop.send('post', '/auth/password', { currentPassword: 'linh-demo', password: 'mat-khau-moi' });
  assert.equal(res.status, 200);
  assert.equal(res.body.token, undefined);
  assert.equal(await laptop.me(), 200);
  assert.equal(await phone.me(), 401);
  assert.equal((await phone.refresh()).status, 401);
});

test('REFRESH another site, a made-up token and an access token in its place are refused', async () => {
  const b = await signedIn();
  for (const headers of [{ ...PAGE, Origin: 'http://evil.test' }, { Host: 'studio.test' }]) {
    const other = b.copy();
    assert.equal((await other.refresh(headers)).status, 401);
  }
  for (const value of ['x', "' OR 1=1 --", b.jar.gradstudio_access, encodeURIComponent('\u0000')]) {
    const other = b.copy();
    other.jar.gradstudio_refresh = value.replace(/[; ]/g, '%20');
    assert.equal((await other.refresh()).status, 401, value);
  }
  assert.equal((await b.refresh()).status, 200, 'none of these touched the real session');
  const forged = b.copy();
  const payload = jwt.decode(b.jar.gradstudio_access);
  forged.jar.gradstudio_access = jwt.sign({ ...payload, sub: 'u-thao', role: 'admin' }, config.jwtSecret);
  assert.equal(await forged.me(), 401, 'a session belongs to one user');
});
