// Limits per network address and the answers of a password reset (01-auth.md).
// The test client is on loopback, like the Vite proxy, so X-Forwarded-For stands for the caller's own address.
import { test, before, beforeEach, afterEach, mock } from 'node:test';
import assert from 'node:assert/strict';
import { api, seed, config } from './helpers.js';

let sent; // codes Cognito was asked to send

before(seed);
beforeEach(() => {
  sent = 0;
  config.cognito = { clientId: 'test-client', region: 'ap-southeast-1' };
  mock.method(globalThis, 'fetch', async (url, { headers }) => {
    if (headers['X-Amz-Target'].endsWith('.SignUp')) sent += 1;
    return new Response('{}', { status: 200 });
  });
});
afterEach(() => {
  mock.restoreAll();
  config.cognito = null;
});

const post = (path, body, from) => api().post(`/api/auth/${path}`).set('X-Forwarded-For', from).send(body);
const login = (password, from) => post('login', { email: 'linh@gradstudio.test', password }, from);

test('LIMIT wrong passwords from one address do not lock the owner out at another address', async () => {
  for (let i = 0; i < 5; i++) assert.equal((await login('sai-roi', '203.0.113.1')).status, 401);
  assert.equal((await login('linh-demo', '203.0.113.1')).status, 429);
  assert.equal((await login('linh-demo', '203.0.113.2')).status, 200);
});

test('LIMIT an address the caller made up does not start a new count', async () => {
  // The proxy appends the real address last; everything before it was written by the caller.
  for (let i = 0; i < 5; i++) assert.equal((await login('sai-roi', `198.51.100.${i}, 203.0.113.3`)).status, 401);
  assert.equal((await login('sai-roi', '198.51.100.99, 203.0.113.3')).status, 429);
});

test('LIMIT 20 codes a day from one address, sign-up and reset together; other addresses go on', async () => {
  const ask = (path, i, from) => post(path, { email: `nguoi-la-${i}@example.com` }, from);
  for (let i = 0; i < 20; i++)
    assert.equal((await ask(i % 2 ? 'password/code' : 'register/code', i, '203.0.113.4')).status, 200);
  assert.equal(sent, 10, 'an unknown address at a reset is counted but gets no e-mail');
  for (const path of ['register/code', 'password/code']) {
    const res = await ask(path, 'nua', '203.0.113.4');
    assert.equal(res.status, 429);
    assert.equal(res.body.error.code, 'TOO_MANY_REQUESTS');
    assert.match(res.body.error.message, /24 giờ/);
  }
  assert.equal(sent, 10);
  assert.equal((await ask('register/code', 'nua', '203.0.113.5')).status, 200);
});

test('RESET a bad code or token gets the same answer whether or not the e-mail has an account', async () => {
  for (const extra of [
    {},
    { code: 'x' },
    { code: '000000' },
    { code: '000000', verificationToken: 'x' },
    { code: 1, verificationToken: 'x' },
  ]) {
    const [known, unknown] = await Promise.all(
      ['linh@gradstudio.test', 'khong-co-ai@example.com'].map((email) =>
        post('password/reset', { email, password: 'mat-khau-9', ...extra }, '203.0.113.6'),
      ),
    );
    assert.equal(known.status, 400, JSON.stringify(extra));
    assert.deepEqual(unknown.body, known.body, JSON.stringify(extra));
  }
});
