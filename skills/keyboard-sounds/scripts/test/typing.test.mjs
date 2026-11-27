import test from 'node:test';
import assert from 'node:assert/strict';
import { asset } from './ts-assets.mjs';

const { typingFrames, typedStrokes, navStrokes } = await asset('typing.ts');
const { delays, times, navDelays, resolve } = await asset('rhythm.ts');
const TEXTS = ['make a plan to refactor data loading\n', '/room join ABC-123 now\n', 'Hello, World! It is 9:41.', 'jess'];
const median = (a) => { const s = [...a].sort((x, y) => x - y); return s[Math.floor(s.length / 2)]; };

test('the same seed gives the same frames; another seed differs', () => {
  for (const t of TEXTS) {
    assert.deepEqual(typingFrames(t, 10, 60, { seed: 'a' }), typingFrames(t, 10, 60, { seed: 'a' }));
    assert.deepEqual(typingFrames(t, 10, 60, 'a'), typingFrames(t, 10, 60, { seed: 'a' }), 'a string is the seed');
    assert.notDeepEqual(typingFrames(t, 10, 60, { seed: 'a' }), typingFrames(t, 10, 60, { seed: 'b' }));
  }
  assert.deepEqual(typingFrames(TEXTS[0], 0, 30), typingFrames(TEXTS[0], 0, 30), 'the default seed is fixed');
});

test('one frame per character, the first a lead-in after startFrame, never going back', () => {
  for (const t of TEXTS) for (const fps of [30, 60]) {
    const at = typingFrames(t, 45, fps, { seed: 3, cps: 9 });
    assert.equal(at.length, [...t].length);
    const lead = Math.max(300, 2.5 * resolve({ cps: 9 }).m);
    assert.ok(at[0] - 45 >= Math.floor((0.85 * lead / 1000) * fps), `lead-in ${at[0] - 45} frames`);
    assert.equal(typingFrames(t, 45, fps, { seed: 3, lead: 0 })[0], 45, 'lead: 0 starts on startFrame');
    for (let i = 1; i < at.length; i++) assert.ok(at[i] >= at[i - 1], `frame ${i} goes back`);
    assert.ok(at[at.length - 1] > at[0]);
  }
});

test('the gap after a space is longer than the median gap', () => {
  const text = 'the cat sat on the mat and then it ran to the door';
  const after = [], all = [];
  for (let seed = 0; seed < 50; seed++) {
    const at = typingFrames(text, 0, 1000, { seed, thinking: 0 }); // 1000 fps: frames are ms
    for (let i = 1; i < at.length; i++) {
      const gap = at[i] - at[i - 1];
      all.push(gap);
      if (text[i - 1] === ' ') after.push(gap);
    }
  }
  assert.ok(median(after) > median(all), `after a space ${median(after)} ms vs median ${median(all)} ms`);
});

test('typedStrokes: the frames of typingFrames, with each character\'s code, t to the ms and a dwell', () => {
  const text = 'Hi /x\n\u{1F600}';
  const strokes = typedStrokes(text, 12, 30, 'seed');
  assert.deepEqual(strokes.map((s) => s.frame), typingFrames(text, 12, 30, 'seed'));
  assert.deepEqual(strokes.map((s) => s.code), ['KeyH', 'KeyI', 'Space', 'Slash', 'KeyX', 'Enter', 'Unidentified']);
  assert.deepEqual(strokes.map((s) => s.key), [...text]);
  const r = times(text, { seed: 'seed', typos: 0 });
  strokes.forEach((s, i) => {
    assert.equal(s.t, Math.round((12 / 30 + r.t[i] / 1000) * 1000) / 1000, 'seconds from frame 0, to the ms');
    assert.ok(Math.abs(s.t * 1000 - Math.round(s.t * 1000)) < 1e-6, 'whole ms');
    assert.ok(Math.abs(s.frame - s.t * 30) <= 0.5 + 1e-9, 'frame and t agree');
    assert.ok(s.hold >= 45 && s.hold <= 250);
  });
});

test('a preset name selects the preset; any other string is the seed', () => {
  const text = 'make a plan to refactor the loader\n';
  assert.deepEqual(typingFrames(text, 0, 1000, 'fast'), typingFrames(text, 0, 1000, { preset: 'fast' }));
  assert.ok(typingFrames(text, 0, 1000, { preset: 'considered' }).at(-1) > typingFrames(text, 0, 1000, { preset: 'fast' }).at(-1));
  assert.deepEqual(typingFrames(text, 0, 1000, 'abc'), typingFrames(text, 0, 1000, { seed: 'abc' }));
  assert.ok(delays(text, { seed: 'typing', preset: 'considered' }).keys.length >= [...text].length);
  assert.equal(typedStrokes(text, 0, 30, { preset: 'considered' }).length, [...text].length, 'typing.ts never types a slip');
});

test('navStrokes: a held arrow is one stroke whose hold spans the hold; taps are one stroke each', () => {
  const keys = [...Array(12).fill('Down'), 'Enter'];
  const d = navDelays(keys, { seed: 2 });
  const s = navStrokes(keys, 0, 60, { seed: 2 });
  assert.equal(s.length, d.held.filter((h) => !h).length);
  assert.equal(s[0].code, 'ArrowDown');
  assert.ok(s[0].hold > 375 + 9 * 33, `hold ${s[0].hold} ms`);
  assert.equal(s.at(-1).code, 'Enter');
  assert.deepEqual(navStrokes(['Up', 'C-c', 'Esc', 'ArrowLeft'], 0, 30).map((x) => x.code), ['ArrowUp', 'KeyC', 'Escape', 'ArrowLeft']);
});
