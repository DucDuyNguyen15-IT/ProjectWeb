// S2 — no secret in the code: without JWT_SECRET the server stops with a message; no fallback value in src/.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { api } from './helpers.js';

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');

test('S2 the server refuses to start without JWT_SECRET, and starts the app with it', async () => {
  // An empty value counts as missing; dotenv never overrides a variable that is already set.
  const r = spawnSync(process.execPath, ['src/index.js'], {
    cwd: root,
    env: { ...process.env, JWT_SECRET: '', PORT: '0' },
    encoding: 'utf8',
    timeout: 15000,
  });
  assert.notEqual(r.status, 0);
  assert.match(r.stderr, /JWT_SECRET/);
  // With the secret (the test environment's), the same app answers.
  assert.equal((await api().get('/api/services')).status, 200);
});

test('S2 no secret value or fallback in server/src', () => {
  const files = [];
  const walk = (d) =>
    fs
      .readdirSync(d, { withFileTypes: true })
      .forEach((e) => (e.isDirectory() ? walk(path.join(d, e.name)) : files.push(path.join(d, e.name))));
  walk(path.join(root, 'src'));
  for (const f of files) {
    const src = fs.readFileSync(f, 'utf8');
    assert.doesNotMatch(src, /process\.env\.\w+\s*(\|\||\?\?)\s*['"`]/, `${f}: fallback value for an env variable`);
    assert.doesNotMatch(src, /postgres(ql)?:\/\/[^\s'"`]*:[^\s'"`@]+@/, `${f}: connection string with a password`);
  }
  const cfg = fs.readFileSync(path.join(root, 'src', 'config.js'), 'utf8');
  assert.match(cfg, /JWT_SECRET/);
});

test('S2 .env.example lists every variable the server reads, with placeholders', () => {
  const example = fs.readFileSync(path.join(root, '.env.example'), 'utf8');
  const cfg = fs.readFileSync(path.join(root, 'src', 'config.js'), 'utf8');
  const read = [...cfg.matchAll(/env\.([A-Z][A-Z0-9_]+)/g)].map((m) => m[1]);
  assert.ok(read.length >= 10);
  for (const name of read) assert.match(example, new RegExp(`^${name}=`, 'm'), name);
  assert.match(example, /^JWT_SECRET=CHANGE_ME/m);
});
