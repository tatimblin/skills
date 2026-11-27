import test from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const SCRIPT = fileURLToPath(new URL('../mix-keys.mjs', import.meta.url));
const run = (...args) => spawnSync(process.execPath, [SCRIPT, ...args], { encoding: 'utf8' });

// A fake pack: dry runs never read the clips, only keys.json.
const pack = fs.mkdtempSync(path.join(os.tmpdir(), 'ks-pack-'));
fs.writeFileSync(path.join(pack, 'keys.json'), JSON.stringify({ pack: 'fake', codes: ['KeyA', 'KeyJ', 'Enter', 'Space'] }));
const strokes = path.join(pack, 'strokes.json');
fs.writeFileSync(strokes, JSON.stringify({ fps: 30, strokes: [{ frame: 15, code: 'KeyA' }, { t: 1, code: 'ArrowUp' }, { t: 2, code: 'Enter' }] }));

test('--help prints usage and exit codes, exit 0', () => {
  const r = run('--help');
  assert.equal(r.status, 0);
  assert.match(r.stdout, /--pack DIR/);
  assert.match(r.stdout, /Exit codes/);
});

test('usage errors exit 2', () => {
  assert.equal(run().status, 2);
  assert.equal(run('--pack', pack).status, 2, 'no strokes or text');
  assert.equal(run('--pack', pack, '--text', 'a', '--strokes', strokes).status, 2, 'both');
  assert.equal(run('--pack', pack, '--text', 'a', '--video', 'x.mp4').status, 2, '--video without --mux');
  assert.equal(run('--pack', pack, '--text', 'a', '--bogus').status, 2);
});

test('--preset is checked', () => {
  assert.equal(run('--pack', pack, '--text', 'a', '--preset', 'turbo').status, 2);
  assert.equal(run('--pack', pack, '--text', 'a', '--preset', 'fast', '--dry-run').status, 0);
});

test('a missing pack exits 3', () => {
  assert.equal(run('--pack', path.join(pack, 'nope'), '--text', 'a').status, 3);
});

test('--dry-run prints the ffmpeg command: adelay per clip, amix normalize=0, fallback applied', () => {
  const r = run('--pack', pack, '--strokes', strokes, '--out', 'k.wav', '--dry-run');
  assert.equal(r.status, 0, r.stderr);
  const line = r.stdout.trim();
  assert.ok(line.startsWith('ffmpeg '));
  assert.match(line, /amix=inputs=6:normalize=0/);
  assert.match(line, /\[0:a\]asplit=/);
  assert.match(line, /adelay=24000S:all=1/, 'frame 15 at 30 fps = 0.5 s = 24000 samples');
  assert.match(line, /adelay=48000S:all=1/);
  assert.match(line, /KeyJ-down\.wav/, 'ArrowUp is not in the pack: the fallback plays');
  assert.doesNotMatch(line, /ArrowUp/);
});

test('--dry-run with --text and --video prints two commands', () => {
  const r = run('--pack', pack, '--text', 'a a\\n', '--start', '1', '--video', 'in.mp4', '--mux', 'out.mp4', '--dry-run');
  assert.equal(r.status, 0, r.stderr);
  const lines = r.stdout.trim().split('\n');
  assert.equal(lines.length, 2);
  const first = Number(/adelay=(\d+)S/.exec(lines[0])[1]);
  assert.ok(first >= 48000 + 0.3 * 48000 * 0.99 && first < 48000 * 2, `the first key a lead-in after --start 1 s (${first})`);
  const all = [...lines[0].matchAll(/adelay=(\d+)S/g)].map((x) => Number(x[1]));
  assert.ok(all.some((x) => x % 1600 !== 0), 'placed to the ms, not on a 30 fps frame grid');
  assert.match(lines[0], /amix=inputs=8:normalize=0/);
  assert.match(lines[1], /-c:v copy/);
});
