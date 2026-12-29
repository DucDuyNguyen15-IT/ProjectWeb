// PA#6 — the first booking request names the conversation of a customer who registered (03-conversations.md).
import { test, beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import { api, seed, bearer } from './helpers.js';

beforeEach(seed);

const request = { serviceId: 'svc-chan-dung', preferredDate: '2026-10-28', preferredTime: '09:00' };
const newCustomer = async () => {
  const res = await api()
    .post('/api/auth/register')
    .send({ name: 'Lê An', email: 'an@gradstudio.test', password: 'an-demo-2026' });
  return { Authorization: `Bearer ${res.body.token}` };
};
const conversation = async (auth) => {
  const { body } = await api().get('/api/conversations').set(auth);
  return `/api/conversations/${body.conversations[0].id}`;
};
const topic = async (auth, url) => (await api().get(url).set(auth)).body.conversation.topic;

test('G3 the first request names the conversation after its package, and later ones keep that name', async () => {
  const auth = await newCustomer();
  const url = await conversation(auth);
  assert.equal(await topic(auth, url), 'Buổi chụp mới');
  const refused = await api().post(`${url}/requests`).set(auth).send({ serviceId: 'svc-chan-dung' });
  assert.equal(refused.status, 400);
  assert.equal(await topic(auth, url), 'Buổi chụp mới');
  const premium = { ...request, serviceId: 'svc-tot-nghiep', packageId: 'pkg-tn-premium' };
  assert.equal((await api().post(`${url}/requests`).set(auth).send(premium)).status, 201);
  assert.equal(await topic(auth, url), 'Gói Tốt nghiệp Premium');
  assert.equal((await api().post(`${url}/requests`).set(auth).send(request)).status, 201);
  assert.equal(await topic(auth, url), 'Gói Tốt nghiệp Premium');
});

test('G3 a request without a package names the conversation after its service', async () => {
  const auth = await newCustomer();
  const url = await conversation(auth);
  assert.equal((await api().post(`${url}/requests`).set(auth).send(request)).status, 201);
  assert.equal(await topic(auth, url), 'Chân dung/CV');
});

test('G3 a topic that is already set stays', async () => {
  const linh = await bearer('linh');
  assert.equal((await api().post('/api/conversations/c-linh/requests').set(linh).send(request)).status, 201);
  assert.equal(await topic(linh, '/api/conversations/c-linh'), 'Gói Tốt nghiệp Premium');
});
