import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { asset } from './ts-assets.mjs';

const { typingFrames } = await asset('typing.ts');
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

test('one frame per character, the first on startFrame, never going back', () => {
  for (const t of TEXTS) for (const fps of [30, 60]) {
    const at = typingFrames(t, 45, fps, { seed: 3, cps: 9 });
    assert.equal(at.length, [...t].length);
    assert.equal(at[0], 45);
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

test('assets/rhythm.ts is byte-identical to remotion-terminal-replay/assets/rhythm.ts', () => {
  const mine = readFileSync(new URL('../../assets/rhythm.ts', import.meta.url));
  const theirs = readFileSync(new URL('../../../remotion-terminal-replay/assets/rhythm.ts', import.meta.url));
  assert.ok(mine.equals(theirs), 'copy remotion-terminal-replay/assets/rhythm.ts over this skill\'s assets/rhythm.ts');
});
