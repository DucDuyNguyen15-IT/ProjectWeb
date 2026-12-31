// Red when a commit that is not on origin/main yet weakens server/test without saying why, or when a test is
// switched off. The rule is in CLAUDE.md (NEVER); what this cannot see is in HARNESS.md §8.
// Run from anywhere in the repo: node tools/test-guard.mjs
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { readdirSync, readFileSync } from 'node:fs';
import path from 'node:path';

const DIR = 'server/test';
const root = path.join(import.meta.dirname, '..');
const git = (...args) => execFileSync('git', ['-c', 'core.quotePath=false', ...args], { cwd: root, encoding: 'utf8' });
const lines = (text) => text.split(/\r?\n/).filter(Boolean);
const problems = [];

// test.skip( · t.todo( · test['only'] · { skip: true } · { skip }
const OFF =
  /\.(skip|only|todo)\b|\[\s*['"`](skip|only|todo)\b|\b(skip|only|todo)['"]?\s*:|\{\s*(skip|only|todo)\s*[,}]|,\s*(skip|only|todo)\s*\}/;
for (const s of ["test.skip('a')", 't.todo()', "test['only']('a')", '{ skip: true }', '{ timeout: 1, skip }'])
  assert.match(s, OFF);
for (const s of ["test('R6 for the admin only; others get 404')", '// GS-1023: deposit only. Link added'])
  assert.doesNotMatch(s, OFF);

for (const file of readdirSync(path.join(root, DIR), { recursive: true }).filter((f) => /\.[cm]?js$/.test(f))) {
  readFileSync(path.join(root, DIR, file), 'utf8')
    .split('\n')
    .forEach((line, i) => {
      if (OFF.test(line))
        problems.push(
          `${DIR}/${file.replaceAll('\\', '/')}:${i + 1} switches a test off (skip, only or todo): ${line.trim()}`,
        );
    });
}

// Commits already on main are not checked again, so a push to main has nothing to check.
// --remerge-diff: a clean merge shows nothing, a merge that also edits a test shows the edit.
const show = (sha, ...args) => lines(git('show', '--remerge-diff', '--format=', ...args, sha, '--', DIR));
for (const sha of lines(git('rev-list', '--reverse', 'origin/main..HEAD'))) {
  const message = git('log', '-1', '--format=%B', sha);
  if (/^Test-change:[ \t]*\S/m.test(message)) continue;
  const commit = `${sha.slice(0, 7)} "${message.split('\n')[0]}"`;
  for (const row of show(sha, '--name-status', '--find-renames=100%')) {
    const [status, file, renamed] = row.split('\t');
    if (status === 'D') problems.push(`${commit} deletes ${file}`);
    else if (status[0] === 'R') {
      // An unchanged file may move, as long as it is still a test in this folder.
      if (!renamed.endsWith('.test.js')) problems.push(`${commit} renames ${file} to ${renamed}`);
    } else if (status !== 'A') {
      const removed = lines(git('show', '--remerge-diff', '--format=', '--numstat', sha, '--', file))[0]?.split(
        '\t',
      )[1];
      if (removed !== '0') problems.push(`${commit} removes or changes ${removed} existing line(s) in ${file}`);
    }
  }
}

if (problems.length) {
  console.error(`test-guard: ${problems.length} problem(s)\n${problems.map((p) => `  - ${p}`).join('\n')}
What to do: undo that change and fix the code instead. If the test itself has to change, agree it with a team member
and put it in its own commit whose message has a line "Test-change: <reason>". Every commit is checked by itself, so a
later commit does not clear an earlier one: reword or drop that commit on your branch. skip, only and todo always fail.`);
  process.exit(1);
}
console.log('test-guard: no test removed, changed without a reason, or switched off');
