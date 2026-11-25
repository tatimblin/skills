import test from 'node:test';
import assert from 'node:assert/strict';
import { resolveConfig, scrubText, scrubRows, scrubLine, audit, stripAnsi } from '../scrub.mjs';

const id = { user: 'jdoe', hosts: ['Janes-MacBook-Pro.local', 'Janes-MacBook-Pro'] };
const cfg = (o = {}) => resolveConfig(o, id);
const B = '\x1b[1m', R = '\x1b[0m', DIM = '\x1b[2m';

test('identity rules: home paths, username, hostname, temp dirs, emails, hosts', () => {
  const c = cfg();
  assert.equal(scrubText('cwd: /Users/jdoe/repos/app', c), 'cwd: ~/repos/app');
  assert.equal(scrubText(`${B}/home/jdoe${R}/x`, c), `${B}~${R}/x`);
  assert.equal(scrubText('-Users-jdoe-repos-app', c), '-Users-you-repos-app');
  assert.equal(scrubText('jdoe@Janes-MacBook-Pro.local:~$', c), 'you@example.com:~$');
  assert.equal(scrubText('ssh Janes-MacBook-Pro', c), 'ssh devbox');
  assert.equal(scrubText('box.tail1234.ts.net and printer.local', c), 'devbox and devbox');
  assert.equal(scrubText('/private/var/folders/ab/cd_ef/T/tmp.123/app', c), '/tmp/tmp.123/app');
  assert.equal(scrubText('jdoes and ajdoe stay', c), 'jdoes and ajdoe stay');
});

test('escape sequences survive, and a styled word is still found', () => {
  const c = cfg();
  const s = `\x1b[38;2;1;2;3mhi ${B}jdoe${R} \x1b]8;;file:///Users/jdoe/a\x07link\x1b]8;;\x07`;
  const out = scrubText(s, c);
  assert.equal(stripAnsi(out), 'hi you link');
  assert.ok(out.includes('\x1b[38;2;1;2;3m') && out.includes('file://~/a'), out);
});

test('the take config: replace first, words, hostname, allow', () => {
  const c = cfg({ replace: [['/private/tmp/x/app', '~/app'], ['/inv-[a-z0-9]{4}/g', 'inv-····']], words: ['jess-laptop'], hostname: 'jess-mbp', allow: ['noreply@anthropic.com'] });
  assert.equal(scrubText('/private/tmp/x/app/src inv-a1b2', c), '~/app/src inv-····');
  assert.equal(scrubText('from jess-laptop via Janes-MacBook-Pro', c), 'from you via jess-mbp');
  assert.equal(scrubText('noreply@anthropic.com', c), 'noreply@anthropic.com');
});

test('Claude Code preset: tips, login, update nag and the suggestion go; the model/plan line stays by default', () => {
  const c = cfg();
  const screen = [
    ' ▐▛███▜▌   Claude Code v2.1.332',
    '▝▜█████▛▘  Opus 5.5 (1M context) · Claude Max',
    '  ⎿  Tip: Run /install-github-app to tag @claude',
    'Your login expires in 3 days · run /login to renew',
    `❯ ${DIM}Try "refactor app.js"${R}`,
    '  Update available! Run: claude update',
  ].join('\n');
  const out = scrubRows(scrubText(screen, c), c).split('\n').map(stripAnsi);
  assert.equal(out.length, 6, 'rows are blanked in place');
  assert.equal(out[1], '▝▜█████▛▘  Opus 5.5 (1M context) · Claude Max');
  assert.deepEqual(out.slice(2), ['', '', '❯ ', '']);
  const on = cfg({ claudeCode: { modelPlan: true, tips: false } });
  const out2 = scrubRows(scrubText(screen, on), on).split('\n').map(stripAnsi);
  assert.equal(out2[1].trim(), '▝▜█████▛▘');
  assert.equal(out2[2], '  ⎿  Tip: Run /install-github-app to tag @claude');
  const none = cfg({ preset: null });
  assert.equal(scrubRows(screen, none), screen);
});

test('dropRows remove rows and pad at the bottom; menus are opt-in', () => {
  const c = cfg({ dropRows: ['noise'], claudeCode: { menus: true } });
  const out = scrubRows('a\nnoise here\n    /review  Review a pull request\nb', c).split('\n');
  assert.deepEqual(out, ['a', '', 'b', '']);
});

test('scrubLine drops wait lines and scrubs captions', () => {
  const c = cfg();
  assert.equal(scrubLine({ t: 1, kind: 'wait', what: '/Users/jdoe' }, c), null);
  assert.equal(scrubLine({ t: 1, kind: 'marker', beat: 'x', caption: 'in /Users/jdoe' }, c).caption, 'in ~');
  assert.deepEqual(scrubLine({ t: 1, kind: 'key', session: 'a', key: 'j' }, c), { t: 1, kind: 'key', session: 'a', key: 'j' });
});

test('audit: hits on what must not ship, quiet on a clean take; model names only when that rule is on', () => {
  const dirty = [
    { t: 5, kind: 'frame', session: 'a', ansi: 'cd /Users/jdoe\nmail jane@example.org\nOpus 5.5 · Claude Max' },
    { t: 6, kind: 'frame', session: 'a', ansi: 'host Janes-MacBook-Pro \x1b]8;;file:///home/jdoe\x07x\x1b]8;;\x07' },
    { t: 7, kind: 'marker', beat: 'b', caption: 'by jdoe' },
  ];
  const hits = audit(dirty, cfg()).hits.map((h) => h.what).sort();
  assert.deepEqual(hits, ['email', 'home path', 'home path', 'hostname', 'username', 'username', 'username']);
  const c = cfg();
  const clean = dirty.map((o) => scrubLine(o, c));
  const res = audit(clean, c);
  assert.deepEqual(res.hits, []);
  assert.ok(res.lines.has('Opus 5.5 · Claude Max'));
  const strict = cfg({ claudeCode: { modelPlan: true } });
  assert.deepEqual(audit(dirty.map((o) => scrubLine(o, strict)), strict).hits, []);
  assert.deepEqual(audit(clean, strict).hits.map((h) => h.what), ['model or plan']);
});
