// PA#6 — a proposal is an answer: the conversation leaves "Chưa trả lời" (03-conversations.md).
import { test, beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import { api, seed, bearer, P1 } from './helpers.js';

beforeEach(seed);

const url = '/api/conversations/c-khoa';
const status = async (auth) => (await api().get(url).set(auth)).body.conversation.status;

test('G5 a proposal moves an unanswered conversation to "Đang tư vấn", a refused one does not', async () => {
  const thao = await bearer('thao');
  assert.equal(await status(thao), 'Chưa trả lời');
  const clash = { ...P1, makeup: { ...P1.makeup, start: '09:00', end: '10:00' } };
  assert.equal((await api().post(`${url}/proposals`).set(thao).send(clash)).status, 409);
  assert.equal(await status(thao), 'Chưa trả lời');
  assert.equal((await api().post(`${url}/proposals`).set(thao).send(P1)).status, 201);
  assert.equal(await status(thao), 'Đang tư vấn');
});
