// The web session is an HttpOnly cookie (01-auth.md, "Cookie phiên"). Requests here carry no Authorization header
// unless a test says so. ORIGIN and Host stand for the page the browser has open.
import { test, before, after, beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import { WebSocket as WsClient } from 'ws';
import { attachRealtime } from '../src/realtime.js';
import { app, api, seed, bearer, ACCOUNTS } from './helpers.js';

const HOST = 'studio.test';
const ORIGIN = `http://${HOST}`;
let server;
before(async () => {
  server = http.createServer(app).listen(0);
  attachRealtime(server);
  await new Promise((done) => server.once('listening', done));
});
after(() => {
  server.close();
  server.closeAllConnections();
});
beforeEach(seed);

const login = (name, headers = {}) => {
  const [email, password] = ACCOUNTS[name];
  return api().post('/api/auth/login').set(headers).send({ email, password });
};
const setCookie = (res) => (res.headers['set-cookie'] ?? []).find((c) => c.startsWith('gradstudio_access=')) ?? '';
const cookieOf = (res) => setCookie(res).split(';')[0];
const me = (headers) => api().get('/api/auth/me').set(headers);
const say = (headers) =>
  api()
    .post('/api/conversations/c-linh/messages')
    .set({ Host: HOST, ...headers })
    .send({ text: 'Chào studio' });

test('COOKIE sign-in sets a cookie a script cannot read, for /api only, for 15 minutes', async () => {
  const res = await login('linh');
  const cookie = setCookie(res);
  assert.match(cookieOf(res), /^gradstudio_access=[\w-]+\.[\w-]+\.[\w-]+$/);
  for (const part of [/; HttpOnly/, /; SameSite=Strict/, /; Path=\/api(;|$)/, /; Max-Age=900/])
    assert.match(cookie, part);
  assert.doesNotMatch(cookie, /; Secure/);
  assert.match(setCookie(await login('linh', { 'X-Forwarded-Proto': 'https' })), /; Secure/);
  assert.equal(setCookie(await api().post('/api/auth/login').send({ email: ACCOUNTS.linh[0], password: 'x' })), '');
});

test('COOKIE signs reads and writes in, and register and password change renew it', async () => {
  const Cookie = cookieOf(await login('linh'));
  assert.equal((await me({ Cookie: `other=1; ${Cookie}; last=2` })).body.user.id, 'u-linh');
  assert.equal((await say({ Cookie, Origin: ORIGIN })).status, 201);

  const changed = await api()
    .post('/api/auth/password')
    .set({ Host: HOST, Origin: ORIGIN, Cookie })
    .send({ currentPassword: 'linh-demo', password: 'mat-khau-moi' });
  assert.equal(changed.status, 200);
  assert.equal((await me({ Cookie })).status, 401);
  assert.equal((await me({ Cookie: cookieOf(changed) })).status, 200);

  const joined = await api()
    .post('/api/auth/register')
    .send({ name: 'Khách Mới', email: 'khach-moi@example.com', password: 'mat-khau-9' });
  assert.equal((await me({ Cookie: cookieOf(joined) })).body.user.name, 'Khách Mới');
});

test('COOKIE a write from another site, another port or without Origin is not signed in and changes nothing', async () => {
  const Cookie = cookieOf(await login('linh'));
  const count = async () =>
    (await api().get('/api/conversations/c-linh').set({ Cookie })).body.conversation.messages.length;
  const before = await count();
  for (const Origin of [
    'http://evil.test',
    `${ORIGIN}:8080`,
    `${ORIGIN}.evil.test`,
    'null',
    'không phải url',
    undefined,
  ])
    assert.equal((await say(Origin ? { Cookie, Origin: encodeURI(Origin) } : { Cookie })).status, 401, String(Origin));
  assert.equal(await count(), before);
});

test('COOKIE behind a proxy the page address is X-Forwarded-Host', async () => {
  const Cookie = cookieOf(await login('linh'));
  const via = { Cookie, Origin: 'https://photos.example', Host: 'localhost:3001' };
  assert.equal((await say(via)).status, 401);
  assert.equal((await say({ ...via, 'X-Forwarded-Host': 'photos.example' })).status, 201);
});

test('COOKIE an Authorization header is used alone; a changed cookie is refused', async () => {
  const Cookie = cookieOf(await login('linh'));
  assert.equal((await me({ Cookie, ...(await bearer('thao')) })).body.user.id, 'u-thao');
  assert.equal((await me({ Cookie, Authorization: 'Bearer x.y.z' })).status, 401);
  for (const bad of [`${Cookie}x`, 'gradstudio_access=', 'gradstudio_access=%E0%A4%A', 'xgradstudio_access=1'])
    assert.equal((await me({ Cookie: bad })).status, 401, bad);
});

test('COOKIE sign-out clears it, also without a session; another site cannot sign a user out', async () => {
  const out = (headers) =>
    api()
      .post('/api/auth/logout')
      .set({ Host: HOST, ...headers });
  for (const headers of [{ Origin: ORIGIN, Cookie: cookieOf(await login('linh')) }, {}]) {
    const res = await out(headers);
    assert.equal(res.status, 200);
    assert.deepEqual(res.body, { ok: true });
    assert.match(setCookie(res), /^gradstudio_access=;.*Path=\/api;.*Expires=Thu, 01 Jan 1970/);
  }
  const res = await out({ Origin: 'http://evil.test' });
  assert.equal(res.status, 403);
  assert.equal(setCookie(res), '');
});

// First answer of a socket opened with these headers: 'ready' or the close code.
const socket = (headers, first = { type: 'auth' }) =>
  new Promise((done, fail) => {
    const ws = new WsClient(`ws://localhost:${server.address().port}/api/ws`, { headers: { Host: HOST, ...headers } });
    ws.on('open', () => ws.send(JSON.stringify(first)));
    ws.on('message', (m) => {
      done(JSON.parse(m).type);
      ws.close();
    });
    ws.on('close', done);
    ws.on('error', fail);
  });

test('COOKIE the live chat uses it, but not for a page of another site', async () => {
  const res = await login('linh');
  const Cookie = cookieOf(res);
  assert.equal(await socket({ Cookie, Origin: ORIGIN }), 'ready');
  assert.equal(await socket({ Cookie, Origin: 'http://evil.test' }), 4401);
  assert.equal(await socket({ Cookie }), 4401);
  assert.equal(await socket({ Origin: ORIGIN }), 4401);
  assert.equal(await socket({ Cookie, Origin: ORIGIN }, { type: 'auth', token: 'x.y.z' }), 4401);
  assert.equal(await socket({}, { type: 'auth', token: res.body.token }), 'ready');
});
