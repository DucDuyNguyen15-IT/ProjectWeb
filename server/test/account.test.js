// Phone, password change and reset, and the limit on wrong passwords (01-auth.md). fetch is replaced: no test reaches Cognito.
import { test, beforeEach, afterEach, mock } from 'node:test';
import assert from 'node:assert/strict';
import { api, seed, pool, config, ACCOUNTS } from './helpers.js';

const CODE = '482913';
let calls;
beforeEach(async () => {
  await seed();
  calls = [];
  const users = new Set();
  mock.method(globalThis, 'fetch', async (url, { headers, body }) => {
    const action = headers['X-Amz-Target'].split('.')[1];
    const input = JSON.parse(body);
    calls.push({ action, input });
    const answer = (status, json) => new Response(JSON.stringify(json), { status });
    if (action === 'SignUp') return (users.add(input.Username), answer(200, {}));
    if (!users.has(input.Username)) return answer(400, { __type: 'NotAuthorizedException' });
    if (input.ConfirmationCode !== CODE) return answer(400, { __type: 'CodeMismatchException' });
    users.delete(input.Username);
    return answer(200, {});
  });
});
afterEach(() => {
  mock.restoreAll();
  config.cognito = null;
});

let n = 0;
const PASSWORD = 'mat-khau-cu-1';
const post = (path, body, token) => {
  const r = api().post(`/api/auth/${path}`);
  if (token) r.set({ Authorization: `Bearer ${token}` });
  return r.send(body);
};
const login = (email, password) => post('login', { email, password });
// A new customer per test: the wrong-password count and the wait between codes live as long as the process.
async function customer() {
  const email = `tk${++n}@example.com`;
  const res = await post('register', { name: 'Khách Mới', email, password: PASSWORD });
  assert.equal(res.status, 201);
  return { email, token: res.body.token, id: res.body.user.id };
}
const get = (path, token) =>
  api()
    .get(path)
    .set({ Authorization: `Bearer ${token}` });

test('PHONE is stored in one form, shown to the studio in the booking, and can be removed', async () => {
  const linh = (await login(...ACCOUNTS.linh)).body.token;
  const thao = (await login(...ACCOUNTS.thao)).body.token;
  const patch = (phone, token = linh) =>
    api()
      .patch('/api/auth/profile')
      .set({ Authorization: `Bearer ${token}` })
      .send({ phone });
  assert.equal((await get('/api/auth/profile', linh)).body.profile.phone, null);
  for (const [typed, stored] of [
    ['0912 345.678', '0912345678'],
    ['+84 912-345-678', '0912345678'],
  ])
    assert.equal((await patch(typed)).body.profile.phone, stored);
  assert.equal((await get('/api/bookings/GS-1023', thao)).body.booking.customer.phone, '0912345678');
  for (const wrong of ['12345', '09123456789', '0912<b>5678', 912345678, '', undefined]) {
    const res = await patch(wrong);
    assert.equal(res.status, 400, String(wrong));
    assert.ok(res.body.error.fields.phone);
  }
  assert.equal((await get('/api/auth/profile', linh)).body.profile.phone, '0912345678');
  assert.equal((await patch('0912345678', thao)).status, 403);
  assert.equal((await patch(null)).body.profile.phone, null);
});

test('PASSWORD change needs the current one, ends the old sessions and keeps this one', async () => {
  const c = await customer();
  const NEW = 'mat-khau-moi-2';
  const wrong = await post('password', { currentPassword: 'khong-phai', password: NEW }, c.token);
  assert.equal(wrong.status, 400);
  assert.ok(wrong.body.error.fields.currentPassword);
  for (const password of ['ngan', 12345678, PASSWORD]) {
    const res = await post('password', { currentPassword: PASSWORD, password }, c.token);
    assert.equal(res.status, 400);
    assert.ok(res.body.error.fields.password);
  }
  const res = await post('password', { currentPassword: PASSWORD, password: NEW }, c.token);
  assert.equal(res.status, 200);
  assert.equal((await get('/api/auth/me', c.token)).status, 401, 'the old token is dead');
  assert.equal((await get('/api/auth/me', res.body.token)).status, 200);
  assert.equal((await login(c.email, PASSWORD)).status, 401);
  assert.equal((await login(c.email, NEW)).status, 200);
  assert.equal((await post('password', { currentPassword: NEW, password: 'x'.repeat(9) })).status, 401);
});

test('RESET the right code sets the password and signs in; it works once and old sessions end', async () => {
  const c = await customer();
  config.cognito = { clientId: 'test-client', region: 'ap-southeast-1' };
  const { verificationToken } = (await post('password/code', { email: ` ${c.email.toUpperCase()}` })).body;
  assert.deepEqual(calls[0].input.UserAttributes, [{ Name: 'email', Value: c.email }]);
  assert.equal((await get('/api/auth/me', verificationToken)).status, 401, 'not a sign-in token');
  const NEW = 'dat-lai-2026';
  const reset = (extra) =>
    post('password/reset', { email: c.email, verificationToken, code: CODE, password: NEW, ...extra });
  for (const extra of [
    { code: '000000' },
    { code: undefined },
    { code: 482913 },
    { verificationToken: 'x' },
    { email: 'linh@gradstudio.test' },
  ]) {
    const res = await reset(extra);
    assert.equal(res.status, 400, JSON.stringify(extra));
    assert.ok(res.body.error.fields.code);
  }
  assert.ok((await reset({ password: 'ngan' })).body.error.fields.password);
  assert.equal((await login(c.email, PASSWORD)).status, 200, 'nothing changed yet');
  const done = await reset();
  assert.equal(done.status, 200);
  assert.equal(done.body.user.id, c.id);
  assert.equal((await get('/api/auth/me', done.body.token)).status, 200);
  assert.equal((await get('/api/auth/me', c.token)).status, 401);
  assert.equal((await login(c.email, NEW)).status, 200);
  assert.ok(!JSON.stringify(calls).includes(NEW));
  assert.equal((await reset({ password: 'lan-thu-hai-1' })).status, 400);
});

test('RESET an unknown e-mail gets the same answers and no code is sent', async () => {
  config.cognito = { clientId: 'test-client', region: 'ap-southeast-1' };
  const email = 'khong-co-ai@example.com';
  const res = await post('password/code', { email });
  assert.equal(res.status, 200);
  assert.equal(typeof res.body.verificationToken, 'string');
  assert.equal((await post('password/code', { email })).status, 409, 'the same wait as a real account');
  const reset = await post('password/reset', { email, ...res.body, code: '000000', password: 'mat-khau-9' });
  assert.equal(reset.status, 400);
  assert.equal(reset.body.error.fields.code, 'Mã không đúng.');
  assert.equal(calls.length, 0);
});

test('RESET a code asked for at registration cannot set a password; an account without a password stays closed', async () => {
  config.cognito = { clientId: 'test-client', region: 'ap-southeast-1' };
  const email = 'chua-dang-ky@example.com';
  const { verificationToken } = (await post('register/code', { email })).body;
  await pool.query(
    "INSERT INTO users (id, name, role, email, password_hash) VALUES ('u-khong-mat-khau','Tài khoản khóa','customer',$1,NULL)",
    [email],
  );
  const res = await post('password/reset', { email, verificationToken, code: CODE, password: 'mat-khau-9' });
  assert.equal(res.status, 400);
  const { rows } = await pool.query("SELECT password_hash FROM users WHERE id = 'u-khong-mat-khau'");
  assert.equal(rows[0].password_hash, null);
  // The same address and the right code, but the account can sign in: only the purpose of the code is wrong.
  const other = 'dang-ky-roi@example.com';
  const asked = (await post('register/code', { email: other })).body;
  config.cognito = null;
  assert.equal((await post('register', { name: 'Khách Mới', email: other, password: PASSWORD })).status, 201);
  config.cognito = { clientId: 'test-client', region: 'ap-southeast-1' };
  const wrong = await post('password/reset', { email: other, ...asked, code: CODE, password: 'mat-khau-9' });
  assert.equal(wrong.status, 400);
  assert.ok(wrong.body.error.fields.code);
  assert.equal((await login(other, PASSWORD)).status, 200);
});

test('RESET with the code service off: no token, and the reset is refused', async () => {
  const c = await customer();
  assert.deepEqual((await post('password/code', { email: c.email })).body, { verificationToken: null });
  const res = await post('password/reset', {
    email: c.email,
    verificationToken: 'x',
    code: CODE,
    password: 'mat-khau-9',
  });
  assert.equal(res.status, 409);
  assert.equal((await login(c.email, PASSWORD)).status, 200);
});

test('LIMIT after 5 wrong passwords even the right one waits; other accounts do not; a success starts again', async () => {
  const [a, b] = [await customer(), await customer()];
  for (let i = 0; i < 4; i++) assert.equal((await login(a.email, 'sai-roi')).status, 401);
  assert.equal((await login(a.email, PASSWORD)).status, 200);
  for (let i = 0; i < 5; i++) assert.equal((await login(a.email.toUpperCase(), 'sai-roi')).status, 401);
  const locked = await login(a.email, PASSWORD);
  assert.equal(locked.status, 429);
  assert.equal(locked.body.error.code, 'TOO_MANY_REQUESTS');
  assert.match(locked.body.error.message, /15 phút/);
  assert.equal((await login(b.email, PASSWORD)).status, 200);
});

test('LIMIT many wrong passwords at the same moment are counted too', async () => {
  const c = await customer();
  const all = await Promise.all(Array.from({ length: 12 }, () => login(c.email, 'sai-roi')));
  assert.equal(all.filter((r) => r.status === 401).length, 5);
  assert.equal(all.filter((r) => r.status === 429).length, 7);
});
