// Registration with the e-mail check on (01-auth.md). fetch is replaced here, so no test reaches Cognito.
import { test, before, beforeEach, afterEach, mock } from 'node:test';
import assert from 'node:assert/strict';
import { api, seed, pool, config } from './helpers.js';

const CODE = '482913';
let calls; // [{action, body}]
let fail; // an error name Cognito answers with, or null
let n = 0;
const newEmail = () => `khach${++n}@example.com`; // a new address per test: one code per address per minute

before(seed);
beforeEach(() => {
  calls = [];
  fail = null;
  config.cognito = { clientId: 'test-client', region: 'ap-southeast-1' };
  const users = new Map(); // Cognito username → confirmed
  mock.method(globalThis, 'fetch', async (url, { headers, body }) => {
    const action = headers['X-Amz-Target'].split('.')[1];
    const input = JSON.parse(body);
    calls.push({ action, input });
    const answer = (status, json) => new Response(JSON.stringify(json), { status });
    if (fail) return answer(400, { __type: fail });
    if (action === 'SignUp') {
      users.set(input.Username, false);
      return answer(200, { UserConfirmed: false });
    }
    if (users.get(input.Username) !== false) return answer(400, { __type: 'NotAuthorizedException' });
    if (input.ConfirmationCode !== CODE) return answer(400, { __type: 'CodeMismatchException' });
    users.set(input.Username, true);
    return answer(200, {});
  });
});
afterEach(() => {
  mock.restoreAll();
  config.cognito = null;
});

const askCode = (email) => api().post('/api/auth/register/code').send({ email });
const register = (email, extra) =>
  api()
    .post('/api/auth/register')
    .send({ name: 'Khách Mới', email, password: 'mat-khau-rieng', ...extra });
const accounts = async (email) =>
  (await pool.query('SELECT count(*)::int AS n FROM users WHERE email = $1', [email])).rows[0].n;

test('CODE the right code makes the account; Cognito gets the address but never the password', async () => {
  const email = newEmail();
  const asked = await askCode(` ${email.toUpperCase()} `);
  assert.equal(asked.status, 200);
  assert.equal(await accounts(email), 0, 'asking for a code makes no account');
  const res = await register(email, { verificationToken: asked.body.verificationToken, code: CODE });
  assert.equal(res.status, 201);
  assert.equal(res.body.user.role, 'customer');
  assert.deepEqual(
    calls.map((c) => c.action),
    ['SignUp', 'ConfirmSignUp'],
  );
  assert.deepEqual(calls[0].input.UserAttributes, [{ Name: 'email', Value: email }]);
  assert.ok(!JSON.stringify(calls).includes('mat-khau-rieng'));
});

test('CODE without a code, with a wrong one or with a made-up token: 400 at fields.code and no account', async () => {
  const email = newEmail();
  const { verificationToken } = (await askCode(email)).body;
  for (const extra of [
    {},
    { verificationToken },
    { code: CODE },
    { verificationToken, code: '000000' },
    { verificationToken, code: 123456 },
    { verificationToken: 'x.y.z', code: CODE },
  ]) {
    const res = await register(email, extra);
    assert.equal(res.status, 400, JSON.stringify(extra));
    assert.ok(res.body.error.fields.code, JSON.stringify(extra));
  }
  assert.equal(await accounts(email), 0);
});

test('CODE a code for my address cannot register another address', async () => {
  const mine = newEmail();
  const other = newEmail();
  const { verificationToken } = (await askCode(mine)).body;
  const res = await register(other, { verificationToken, code: CODE });
  assert.equal(res.status, 400);
  assert.ok(res.body.error.fields.code);
  assert.equal(await accounts(other), 0);
  assert.equal(calls.filter((c) => c.action === 'ConfirmSignUp').length, 0, 'Cognito is not asked');
});

test('CODE the verification token does not sign anyone in', async () => {
  const { verificationToken } = (await askCode(newEmail())).body;
  const res = await api()
    .get('/api/auth/me')
    .set({ Authorization: `Bearer ${verificationToken}` });
  assert.equal(res.status, 401);
});

test('CODE a used address, a bad address and a second request within a minute send no e-mail', async () => {
  assert.equal((await askCode('linh@gradstudio.test')).status, 409);
  const bad = await askCode('khong-phai-email');
  assert.equal(bad.status, 400);
  assert.ok(bad.body.error.fields.email);
  assert.equal(calls.length, 0);
  const email = newEmail();
  assert.equal((await askCode(email)).status, 200);
  assert.equal((await askCode(email)).status, 409);
  assert.equal(calls.length, 1);
});

test('CODE when Cognito cannot send, the answer is 500 in plain words and the customer may try again at once', async () => {
  const email = newEmail();
  fail = 'LimitExceededException';
  const res = await askCode(email);
  assert.equal(res.status, 500);
  assert.equal(res.body.error.code, 'SERVER_ERROR');
  assert.doesNotMatch(res.text, /LimitExceeded|Cognito/);
  fail = null;
  assert.equal((await askCode(email)).status, 200);
});

test('CODE with the check off, no code is sent and registration works as before', async () => {
  config.cognito = null;
  const email = newEmail();
  const asked = await askCode(email);
  assert.equal(asked.status, 200);
  assert.equal(asked.body.verificationToken, null);
  assert.equal((await register(email)).status, 201);
  assert.equal(calls.length, 0);
});
