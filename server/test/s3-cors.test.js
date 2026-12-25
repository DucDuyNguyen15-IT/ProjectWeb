// S3 — cors() open to every origin: a foreign Origin gets no Access-Control-Allow-Origin at all.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { api } from './helpers.js';

test('S3 a request from http://attacker.example gets no Access-Control-Allow-Origin, the API still answers', async () => {
  const res = await api().get('/api/services').set('Origin', 'http://attacker.example');
  assert.equal(res.status, 200);
  assert.ok(Array.isArray(res.body.services));
  assert.equal(res.headers['access-control-allow-origin'], undefined);
  const pre = await api()
    .options('/api/auth/login')
    .set('Origin', 'http://attacker.example')
    .set('Access-Control-Request-Method', 'POST');
  assert.equal(pre.headers['access-control-allow-origin'], undefined);
  assert.notEqual(pre.headers['access-control-allow-origin'], '*');
});
