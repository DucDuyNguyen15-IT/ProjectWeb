// PA#6 — live chat over WebSocket (03-conversations.md, "Cập nhật trực tiếp").
import { test, before, beforeEach, after } from 'node:test';
import assert from 'node:assert/strict';
import { attachRealtime } from '../src/realtime.js';
import { app, api, seed, bearer, token, createGS1024 } from './helpers.js';

let server;
const open = [];
before(async () => {
  server = app.listen(0);
  attachRealtime(server);
  await new Promise((done) => server.once('listening', done));
});
beforeEach(seed);
after(() => {
  open.forEach((ws) => ws.close());
  server.close();
  server.closeAllConnections();
});

// A socket that records what it receives; first = the first message sent (none when undefined).
async function connect(first) {
  const ws = new WebSocket(`ws://localhost:${server.address().port}/api/ws`);
  open.push(ws);
  const got = [];
  const closed = new Promise((done) => ws.addEventListener('close', (e) => done(e.code)));
  ws.addEventListener('message', (e) => got.push(JSON.parse(e.data)));
  await new Promise((done, fail) => {
    ws.addEventListener('open', done);
    setTimeout(() => fail(new Error('no WebSocket at /api/ws')), 2000);
  });
  if (first !== undefined) ws.send(first);
  return { got, closed };
}
async function signIn(name) {
  const s = await connect(JSON.stringify({ type: 'auth', token: await token(name) }));
  await until(() => s.got.length > 0);
  assert.equal(s.got.shift().type, 'ready');
  return s;
}
async function until(check) {
  for (let i = 0; i < 100 && !check(); i++) await new Promise((done) => setTimeout(done, 20));
  assert.ok(check(), 'timed out');
}
const say = async (who, conversation, text) =>
  api()
    .post(`/api/conversations/${conversation}/messages`)
    .set(await bearer(who))
    .send({ text });
const CHANGED = { type: 'conversation.changed', conversationId: 'c-linh' };

test('a new message reaches its customer and the admin, never another customer (S4)', async () => {
  const [linh, thao, giabao] = [await signIn('linh'), await signIn('thao'), await signIn('customer2')];
  const silent = await connect(); // never signed in
  await say('thao', 'c-linh', 'Chào Linh');
  await until(() => linh.got.length && thao.got.length);
  assert.deepEqual([linh.got, thao.got], [[CHANGED], [CHANGED]]);
  await say('customer2', 'c-giabao', 'Chào studio');
  await until(() => giabao.got.length);
  assert.deepEqual(giabao.got, [{ type: 'conversation.changed', conversationId: 'c-giabao' }]);
  assert.equal(linh.got.length, 1);
  assert.equal(silent.got.length, 0);
});

test('a refused request announces nothing', async () => {
  const linh = await signIn('linh');
  assert.equal((await say('linh', 'c-linh', ' ')).status, 400);
  assert.equal((await say('customer2', 'c-linh', 'x')).status, 403);
  await say('linh', 'c-linh', 'ok');
  await until(() => linh.got.length);
  assert.equal(linh.got.length, 1);
});

test('proposal, answer and booking are announced to the customer', async () => {
  const linh = await signIn('linh');
  await createGS1024();
  await until(() => linh.got.length === 3);
  assert.deepEqual(linh.got, [CHANGED, CHANGED, CHANGED]);
});

test('a bad token, bad JSON or a staff account is closed', async () => {
  for (const first of [JSON.stringify({ type: 'auth', token: 'x.y.z' }), 'not json', 'null'])
    assert.equal(await (await connect(first)).closed, 4401);
  const staff = await connect(JSON.stringify({ type: 'auth', token: await token('tuan') }));
  assert.equal(await staff.closed, 4403);
  assert.deepEqual(staff.got, []);
});
