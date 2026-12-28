// A customer makes an account (01-auth.md) and can write to the studio at once (03-conversations.md).
import { test, before } from 'node:test';
import assert from 'node:assert/strict';
import { api, seed, pool, bearer } from './helpers.js';

before(seed);

const register = (body) => api().post('/api/auth/register').send(body);
const auth = (res) => ({ Authorization: `Bearer ${res.body.token}` });
const count = async () => (await pool.query('SELECT count(*)::int AS n FROM users')).rows[0].n;

test('AUTH register: the customer is signed in, and can sign in again with any letter case', async () => {
  const res = await register({ name: '  Nguyễn Văn An ', email: ' An@GradStudio.test ', password: 'an-demo-2026' });
  assert.equal(res.status, 201);
  assert.equal(res.body.user.name, 'Nguyễn Văn An');
  assert.equal(res.body.user.role, 'customer');
  assert.doesNotMatch(res.text, /password|hash/);
  const me = await api().get('/api/auth/me').set(auth(res));
  assert.deepEqual(me.body.user, res.body.user);
  const again = await api().post('/api/auth/login').send({ email: 'AN@gradstudio.test', password: 'an-demo-2026' });
  assert.equal(again.status, 200);
  assert.deepEqual(again.body.user, res.body.user);
  const { rows } = await pool.query("SELECT * FROM users WHERE email = 'an@gradstudio.test'");
  assert.equal(rows.length, 1);
  assert.ok(!JSON.stringify(rows).includes('an-demo-2026'));
});

test('AUTH register: role and id in the body are ignored', async () => {
  const res = await register({
    name: 'Kẻ Mạo Danh',
    email: 'maodanh@gradstudio.test',
    password: 'mao-danh-2026',
    role: 'superadmin',
    id: 'u-thao',
  });
  assert.equal(res.status, 201);
  assert.equal(res.body.user.role, 'customer');
  assert.notEqual(res.body.user.id, 'u-thao');
  assert.equal((await api().get('/api/admins').set(auth(res))).status, 403);
});

test('AUTH register: every wrong field gets 400 with its message and no account is made', async () => {
  const n = await count();
  const good = { name: 'Lê Bình', email: 'binh@gradstudio.test', password: 'binh-demo-2026' };
  const wrong = {
    name: [undefined, 5, ' B ', 'x'.repeat(101), 'Bình\u0000'],
    email: [undefined, {}, 'binh', 'a b@x.vn', 'b\u0000@x.vn', `${'b'.repeat(250)}@x.vn`],
    password: [undefined, 12345678, '1234567', 'x'.repeat(129)],
  };
  for (const [field, values] of Object.entries(wrong)) {
    for (const v of values) {
      const res = await register({ ...good, [field]: v });
      assert.equal(res.status, 400, `${field} = ${JSON.stringify(v)?.slice(0, 40)}`);
      assert.deepEqual(Object.keys(res.body.error.fields), [field]);
    }
  }
  assert.equal(await count(), n);
});

test('AUTH register: a used e-mail gets 409, also when two requests race for it', async () => {
  const used = await register({ name: 'Linh 2', email: 'LINH@gradstudio.test', password: 'linh-demo-2026' });
  assert.equal(used.status, 409);
  assert.equal(used.body.error.code, 'CONFLICT');
  const body = { name: 'Trần Cúc', email: 'cuc@gradstudio.test', password: 'cuc-demo-2026' };
  const both = await Promise.all([register(body), register(body)]);
  assert.deepEqual(both.map((r) => r.status).sort(), [201, 409]);
});

test('G3 a new customer has an empty conversation; the studio sees it from the first message on', async () => {
  const res = await register({ name: 'Phan Dung', email: 'dung@gradstudio.test', password: 'dung-demo-2026' });
  const { conversations } = (await api().get('/api/conversations').set(auth(res))).body;
  assert.equal(conversations.length, 1);
  assert.equal(conversations[0].lastMessage, null);
  assert.equal(conversations[0].unread, 0);
  const { id } = conversations[0];
  const inbox = async () =>
    (
      await api()
        .get('/api/conversations')
        .set(await bearer('thao'))
    ).body.conversations.find((c) => c.id === id);
  assert.equal(await inbox(), undefined);
  const sent = await api().post(`/api/conversations/${id}/messages`).set(auth(res)).send({ text: 'Chào studio' });
  assert.equal(sent.status, 201);
  const seen = await inbox();
  assert.equal(seen.lastMessage.text, 'Chào studio');
  assert.equal(seen.unread, 1);
  assert.equal(seen.customer.name, 'Phan Dung');
  const other = await api()
    .get(`/api/conversations/${id}`)
    .set(await bearer('linh'));
  assert.equal(other.status, 403);
});
