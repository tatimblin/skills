import test from 'node:test';
import assert from 'node:assert/strict';
import { asset } from './ts-assets.mjs';

const { planClicks, random01, dwellFor } = await asset('plan.ts');
const { typedStrokes } = await asset('typing.ts');
const strokes = typedStrokes('the quick brown fox\n', 30, 30, 'p');

test('deterministic per seed; another seed differs', () => {
  assert.deepEqual(planClicks(strokes, null, { fps: 30, seed: 'a' }), planClicks(strokes, null, { fps: 30, seed: 'a' }));
  assert.notDeepEqual(planClicks(strokes, null, { fps: 30, seed: 'a' }), planClicks(strokes, null, { fps: 30, seed: 'b' }));
  assert.equal(random01('x-1-level'), random01('x-1-level'));
  for (let i = 0; i < 200; i++) { const r = random01(`k${i}`); assert.ok(r >= 0 && r < 1); }
});

test('one press and one release per stroke, in stroke order, files relative', () => {
  const c = planClicks(strokes, null, { fps: 30 });
  assert.equal(c.length, strokes.length * 2);
  c.forEach((x, i) => {
    assert.equal(x.edge, i % 2 ? 'up' : 'down');
    assert.equal(x.file, `${x.code}-${x.edge}.wav`);
  });
  assert.equal(c[0].t, strokes[0].t); // t wins over frame
  assert.equal(planClicks([{ frame: 30, code: 'KeyA' }], null, { fps: 30 })[0].t, 1); // frame 30 at 30 fps
  assert.equal(planClicks([{ t: 2.25, code: 'ArrowUp' }], null)[0].file, 'ArrowUp-down.wav');
});

test('fallback: codes the pack lacks and Unidentified play the fallback', () => {
  const s = [{ t: 0, code: 'ArrowUp' }, { t: 1, code: 'Unidentified' }, { t: 2, code: 'KeyA' }];
  assert.deepEqual(planClicks(s, ['KeyA', 'KeyJ']).filter((c) => c.edge === 'down').map((c) => c.code), ['KeyJ', 'KeyJ', 'KeyA']);
  assert.deepEqual(planClicks(s, { codes: ['KeyA'] }, { fallback: 'Space' }).filter((c) => c.edge === 'down').map((c) => c.code),
    ['Space', 'Space', 'KeyA']);
  assert.deepEqual(planClicks(s, null).filter((c) => c.edge === 'down').map((c) => c.code), ['ArrowUp', 'KeyJ', 'KeyA'],
    'without a code list only Unidentified falls back');
});

test('a stroke\'s own hold wins; else opts.hold; else the dwell model', () => {
  const own = planClicks([{ t: 1, code: 'KeyA', hold: 140 }, { t: 2, code: 'ArrowDown', hold: 1200 }], null, { hold: [60, 100] });
  assert.ok(Math.abs(own[1].t - 1.14) < 1e-9);
  assert.ok(Math.abs(own[3].t - 3.2) < 1e-9, 'a held arrow: one release after the whole hold');
  const bare = strokes.map(({ hold, ...s }) => s);
  const ms = (c, i) => (c[i + 1].t - c[i].t) * 1000;
  const model = planClicks(bare, null, { fps: 30 });
  const dw = [];
  for (let i = 0; i < model.length; i += 2) {
    dw.push(ms(model, i));
    assert.ok(ms(model, i) >= 45 - 1e-6 && ms(model, i) <= 250 + 1e-6);
  }
  const sorted = [...dw].sort((a, b) => a - b);
  assert.ok(sorted[Math.floor(sorted.length / 2)] > 80 && sorted[Math.floor(sorted.length / 2)] < 125, 'median near 100 ms');
  let long = [];
  for (let i = 0; i < 400; i++) long.push(dwellFor('Backspace', `b${i}`));
  long.sort((a, b) => a - b);
  assert.ok(Math.abs(long[200] - 75) < 6, `Backspace median ${long[200]}`);
});

test('the release lands within the hold range after its press', () => {
  const bare = strokes.map(({ hold, ...s }) => s);
  for (const hold of [[60, 100], [20, 30]]) {
    const c = planClicks(bare, null, { fps: 30, hold });
    for (let i = 0; i < c.length; i += 2) {
      const ms = (c[i + 1].t - c[i].t) * 1000;
      assert.ok(ms >= hold[0] - 1e-6 && ms <= hold[1] + 1e-6, `${ms} ms outside ${hold}`);
    }
  }
});

test('levels: Space and Enter at full volume, others in [1 - spread, 1], releases at 80%', () => {
  for (const spread of [0.2, 0.5, 0]) {
    const c = planClicks(strokes, null, { fps: 30, volume: 0.8, spread });
    let varied = false;
    for (let i = 0; i < c.length; i += 2) {
      const { code, gain } = c[i];
      if (code === 'Space' || code === 'Enter') assert.equal(gain, 0.8);
      else {
        assert.ok(gain >= 0.8 * (1 - spread) - 1e-9 && gain <= 0.8 + 1e-9, `${code} ${gain}`);
        if (gain !== c[0].gain) varied = true;
      }
      assert.ok(Math.abs(c[i + 1].gain - gain * 0.8) < 1e-12);
    }
    assert.equal(varied, spread > 0);
  }
});

test('a frame needs an fps; a stroke needs a time', () => {
  assert.throws(() => planClicks([{ frame: 3, code: 'KeyA' }], null), /fps/);
  assert.throws(() => planClicks([{ code: 'KeyA' }], null, { fps: 30 }), /neither/);
});

test('silent clips: a silent release is skipped, a silent press plays the fallback', () => {
  const s = [{ t: 0, code: 'ArrowDown' }, { t: 1, code: 'KeyA' }, { t: 2, code: 'KeyB' }];
  const pack = { codes: ['ArrowDown', 'KeyA', 'KeyB', 'KeyJ'], silent: ['ArrowDown-up', 'KeyB-down'] };
  const c = planClicks(s, pack);
  assert.deepEqual(c.map((x) => `${x.code}-${x.edge}`), ['ArrowDown-down', 'KeyA-down', 'KeyA-up', 'KeyJ-down', 'KeyJ-up']);
  // a whole keys.json works as the pack, and without `silent` nothing changes
  assert.equal(planClicks(s, { codes: pack.codes }).length, 6);
  assert.equal(planClicks(s, { silent: ['KeyA-up'] }).length, 5, 'silent applies without codes too');
});
