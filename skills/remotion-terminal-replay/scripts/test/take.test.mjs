import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { finalise, newMatches, paneBelow, paintBody } from '../take.mjs';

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
