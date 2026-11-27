import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { finalise, newMatches, paneBelow, paintBody, Take, TakeError, checkBeat, RESERVED_BEATS, storyHelpers } from '../take.mjs';
import * as cc from '../claude-code.mjs';
import { explore } from '../explore.mjs';
import * as rhythm from '../rhythm.mjs';

test('finalise: meta first and merged, lines sorted by t (stable), torn lines dropped', () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'take-test-'));
  const f = path.join(dir, 'capture.jsonl');
  const lines = [
    { t: 0, kind: 'meta', version: 1, sessions: { a: { cols: 80, rows: 12 } } },
    { t: 30, kind: 'frame', session: 'a', ansi: '2' },
    { t: 10, kind: 'key', session: 'a', key: 'x' },
    { t: 30, kind: 'marker', beat: 'after-frame' },
    { t: 20, kind: 'frame', session: 'a', ansi: '1' },
  ];
  fs.writeFileSync(f, lines.map((o) => JSON.stringify(o)).join('\n') + '\n{"t":40,"kind":"fr');
  const counts = finalise(f, { sessions: { b: { cols: 10, rows: 2 } } });
  const out = fs.readFileSync(f, 'utf8').trim().split('\n').map((l) => JSON.parse(l));
  assert.deepEqual(counts, { frames: 2, keys: 1, markers: 1, waits: 0 });
  assert.equal(out[0].kind, 'meta');
  assert.deepEqual(Object.keys(out[0].sessions), ['a', 'b']);
  assert.deepEqual(out.slice(1).map((o) => o.t), [10, 20, 30, 30]);
  assert.equal(out[4].kind, 'marker', 'equal t keep their order');
  fs.rmSync(dir, { recursive: true });
});

test('waits: new matches are counted, below cuts the pane, spinners do not count as paint', () => {
  assert.deepEqual(newMatches(/ok/, 'ok', 'ok\nok'), ['ok']);
  assert.deepEqual(newMatches(/ok \d/, 'ok 1', 'ok 1\nok 2'), ['ok 2']);
  assert.equal(paneBelow('a\n---\nb\n---\nc', /^---$/), 'c');
  assert.equal(paneBelow('a', /^---$/), '');
  assert.equal(paintBody('✻ Thinking… (12s)'), paintBody('✶ Thinking… (13s)'));
});

// a Take that never boots: the constructor starts no tmux, so the guards can be tested without it
const idle = () => new Take({ dir: path.join(os.tmpdir(), 'take-guard'), sessions: { a: {} } });

test('mark: start and end are reserved for the edit; other beats need recording first', () => {
  assert.deepEqual(RESERVED_BEATS, ['start', 'end']);
  for (const b of ['start', 'end']) {
    assert.throws(() => idle().mark(b), (e) => e instanceof TakeError && /reserved/.test(e.message) && /'ready'/.test(e.message));
  }
  assert.throws(() => checkBeat(''), /non-empty/);
  assert.doesNotThrow(() => checkBeat('ready'));
  assert.doesNotThrow(() => checkBeat('started'));
  assert.throws(() => idle().mark('ready'), /not recording yet/);
});

test('waits: timeouts are seconds, and over 600 is refused as a unit slip', async () => {
  const t = idle();
  await assert.rejects(t.until('x', () => true, { timeout: 30000 }), /timeout is in seconds.*did you mean 30\?/);
  await assert.rejects(t.until('x', () => true, { timeout: -1 }), /number of seconds/);
  assert.equal(await t.until('x', () => 'yes', { timeout: 600 }), 'yes');
  await assert.rejects(t.waitFor('a', /x/, { timeout: 5000 }), /in seconds/);
  assert.throws(() => t.waitPaint('a', { quiet: 1500 }), /quiet 1500 is over 600/);
  assert.throws(() => t.waitIdle('a', 3000), /quietSec 3000/);
});

test('nav: named keys on navDelays; a hold logs one press with its hold and silent repeats', async () => {
  const t = idle();
  const sent = [];
  t._send = (name, key, literal, extra = {}) => sent.push({ name, key, literal, ...extra });
  await t.nav('a', ...Array(7).fill('Down'), { seed: 1 });
  assert.ok(sent.every((s) => s.name === 'a' && s.literal === false));
  assert.equal(sent.filter((s) => s.key === 'Down' && !s.repeat).length, 1, 'one press');
  assert.ok(sent[0].hold > 375, `hold ${sent[0].hold}`);
  assert.ok(sent.filter((s) => s.repeat).length >= 6);
  assert.equal(sent.reduce((n, s) => n + (s.key === 'Down' ? 1 : s.key === 'Up' ? -1 : 0), 0), 7, 'back on the target');
  await assert.rejects(t.nav('a', 'Sideways'), /unknown key/);
});

test('storyHelpers: a story gets claude-code, explore and rhythm without knowing the skill path', async () => {
  const h = await storyHelpers();
  assert.equal(h.cc, cc);
  assert.equal(h.explore, explore);
  assert.equal(h.rhythm, rhythm);
  assert.equal(typeof h.cc.ready, 'function');
  assert.equal(h.skillDir, path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..'));
  assert.ok(fs.existsSync(path.join(h.skillDir, 'SKILL.md')));
  assert.ok(Object.isFrozen(h));
});

const hasTmux = (() => { try { execFileSync('tmux', ['-V'], { stdio: 'ignore' }); return true; } catch { return false; } })();

// The recorder is only verified on macOS: on Linux CI, tmux reports "server exited unexpectedly" at boot (see
// CHANGELOG 2.1.0). Until Linux is supported, the end-to-end run is a macOS test.
const skipRun = !hasTmux ? 'tmux not installed' : process.platform !== 'darwin' && 'recorder is verified on macOS only';
test('run: hands the helpers to config() and to the story', { skip: skipRun }, () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'take-run-'));
  const story = path.join(dir, 'story.mjs');
  const seen = path.join(dir, 'seen.json');
  fs.writeFileSync(story, `import fs from 'node:fs';
let fromConfig;
export const config = (h) => { fromConfig = typeof h.cc.ready; return { sessions: { sh: { size: '20x4', cwd: ${JSON.stringify(dir)}, cmd: ['sh'] } } }; };
export default async (take, h) => {
  fs.writeFileSync(${JSON.stringify(seen)}, JSON.stringify({ fromConfig, keys: Object.keys(h), ready: typeof h.cc.ready, explore: typeof h.explore, delays: typeof h.rhythm.delays, skillDir: h.skillDir }));
};
`);
  const takeMjs = fileURLToPath(new URL('../take.mjs', import.meta.url));
  execFileSync(process.execPath, [takeMjs, 'run', story, '--dir', path.join(dir, 'take')], { stdio: 'pipe' });
  const s = JSON.parse(fs.readFileSync(seen, 'utf8'));
  assert.deepEqual(s.keys.sort(), ['cc', 'explore', 'rhythm', 'skillDir']);
  assert.deepEqual([s.fromConfig, s.ready, s.explore, s.delays], ['function', 'function', 'function', 'function']);
  assert.equal(s.skillDir, path.dirname(path.dirname(takeMjs)));
  fs.rmSync(dir, { recursive: true, force: true });
});
