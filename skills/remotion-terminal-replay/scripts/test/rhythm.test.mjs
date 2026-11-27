// The recorder's copy of the typing model. The statistical tests (gap shape, context factors, presets, typos,
// navigation) live with the canonical copy, keyboard-sounds/scripts/test/rhythm.test.mjs; this file checks what
// take.mjs relies on, the CLI, and that scripts/rhythm.mjs and assets/rhythm.ts give identical output.
import test from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { delays, frames, times, navDelays, resolve, PRESETS, RANGES } from '../rhythm.mjs';
import { asset } from './ts-assets.mjs';

const TEXTS = ['echo hello world\n', 'the cat sat on the mat, and then it ran to the door\n', '/room join ABC-123 now\n',
  'Hello, World! It is 9:41.', 'ls -la ~/Projects && git status\n', 'git checkout 3f9a2c1 && npm run build\n',
  'Please refactor the loader so each request is cached, then add tests.\nrm -rf dist\n'];
const screen = (keys) => {
  const out = [];
  for (const k of keys) if (k === '\b') out.pop(); else out.push(k);
  return out.join('');
};

test('the same text and seed give the same gaps; another seed differs', () => {
  for (const t of TEXTS) {
    assert.deepEqual(delays(t, { seed: 7 }), delays(t, { seed: 7 }));
    assert.notDeepEqual(delays(t, { seed: 7 }).gaps, delays(t, { seed: 8 }).gaps);
  }
});

test('keys spell the text when typos are off; with typos, Backspaces fix every slip', () => {
  for (const t of TEXTS) {
    assert.equal(delays(t, { typos: 0 }).keys.join(''), t);
    for (let seed = 0; seed < 100; seed++) {
      const d = delays(t, { seed, typos: 3 });
      assert.equal(screen(d.keys), t);
      assert.ok(d.keys.every((k) => k === '\b' || [...k].length === 1), 'one character or a Backspace per key');
    }
  }
});

test('every gap is at least the 55 ms floor; the first key waits a lead-in; Enter after rm waits longer', () => {
  for (let seed = 0; seed < 100; seed++) for (const t of TEXTS) {
    const d = delays(t, { seed });
    assert.ok(d.gaps.every((g) => g >= RANGES.floor), `${t}: ${Math.min(...d.gaps)}`);
    assert.ok(d.gaps[0] >= RANGES.lead.min);
    assert.ok(d.why[0].includes('first'));
  }
  const med = (a) => [...a].sort((x, y) => x - y)[a.length >> 1];
  const enter = (t) => med(Array.from({ length: 200 }, (_, seed) => delays(t, { seed, typos: 0 }).gaps.at(-1)));
  assert.ok(enter('rm -rf dist\n') > 1.5 * enter('ls\n'));
});

test('presets and the cps shim', () => {
  assert.deepEqual(Object.keys(PRESETS), ['considered', 'fluent', 'fast']);
  assert.equal(resolve().m, 105);
  assert.ok(Math.abs(resolve({ cps: 10 }).m - 1000 / 9.5) < 1e-9);
  const span = (p) => delays(TEXTS[1], { seed: 1, preset: p, typos: 0, thinking: 0 }).total;
  assert.ok(span('considered') > span('fluent') && span('fluent') > span('fast'));
});

test('frames(): the first key a lead-in after startFrame, then monotonic', () => {
  const { at, text } = frames('echo hi\n', 30, 30, { seed: 2, typos: 0 });
  assert.ok(at[0] >= 30 + Math.round(0.3 * 30));
  assert.equal(frames('echo hi\n', 30, 30, { seed: 2, lead: 0 }).at[0], 30);
  assert.equal(text, 'echo hi\n');
  for (let i = 1; i < at.length; i++) assert.ok(at[i] >= at[i - 1]);
});

test('navDelays: a held run is one press and silent repeats', () => {
  const d = navDelays(Array(10).fill('Down'), { seed: 3 });
  assert.equal(d.held.filter((h, i) => !h && d.keys[i] === 'Down').length, 1);
  assert.ok(d.held.filter(Boolean).length >= 9);
});

test('the CLI: --help, JSON out, usage errors exit 2', () => {
  const cli = fileURLToPath(new URL('../rhythm.mjs', import.meta.url));
  const run = (...a) => spawnSync(process.execPath, [cli, ...a], { encoding: 'utf8' });
  assert.equal(run('--help').status, 0);
  assert.match(run('--help').stdout, /--preset/);
  const out = JSON.parse(run('ls\\n', '--seed', '1', '--times', '--fps', '30').stdout);
  assert.deepEqual(out.keys, ['l', 's', '\n']);
  assert.equal(out.t.length, 3);
  assert.equal(out.at.length, 3);
  assert.deepEqual(JSON.parse(run('ls', '--seed', '1').stdout), delays('ls', { seed: '1' }));
  assert.ok(JSON.parse(run('--nav', 'Down Down Enter').stdout).held);
  assert.equal(run().status, 2);
  assert.equal(run('x', '--preset', 'turbo').status, 2);
});

test('assets/rhythm.ts gives exactly what rhythm.mjs gives', async () => {
  const ts = await asset('rhythm.ts');
  const opts = [{}, { seed: 5, typos: 2 }, { cps: 12, thinking: 2 }, { preset: 'considered', correlation: 0.3 },
    { preset: 'fast', drift: 0, lead: 500 }, { m: 130, familiar: ['echo'] }];
  for (const t of TEXTS) for (const o of opts) {
    assert.deepEqual(ts.delays(t, o), delays(t, o));
    assert.deepEqual(ts.times(t, o), times(t, o));
    assert.deepEqual(ts.frames(t, 10, 60, o), frames(t, 10, 60, o));
  }
  for (const k of [['Down', 'Down', 'Enter'], [...Array(9).fill('Up'), 'Escape', 'C-c']]) {
    for (const o of [{}, { scan: true }, { overshoot: false, seed: 2 }]) assert.deepEqual(ts.navDelays(k, o), navDelays(k, o));
  }
  assert.deepEqual(ts.RANGES, RANGES);
  assert.deepEqual(ts.PRESETS, PRESETS);
  for (const name of ['BIGRAMS', 'TRIGRAMS', 'COMMON', 'FAMILIAR', 'FLAGS']) assert.deepEqual(ts[name], (await import('../rhythm.mjs'))[name]);
});
