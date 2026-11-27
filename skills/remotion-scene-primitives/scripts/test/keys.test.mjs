import { test } from 'node:test';
import assert from 'node:assert/strict';
import { asset } from './ts-assets.mjs';

const { keyFrames, keyStrokes, typedCount, codeFor } = await asset('keys.ts');

test('keyStrokes are keyFrames on screen, with W3C codes', () => {
  const text = 'Ship it, now!';
  const frames = keyFrames(text, 0.4, 14, 30);
  const strokes = keyStrokes(text, 0.4, 14, 30);
  // the default lead (1 s) puts the first keys before the cut; those have no sound
  assert.ok(frames[0] < 0);
  assert.deepEqual(strokes.map((s) => s.frame), frames.filter((f) => f >= 0));
  for (const s of strokes) assert.equal(s.code, codeFor(s.key));
  assert.equal(codeFor('S'), 'KeyS');
  assert.equal(codeFor(' '), 'Space');
  assert.equal(codeFor('!'), 'Digit1');
  assert.equal(codeFor('é'), 'Unidentified');
});

test('every stroke lands on the frame its character appears', () => {
  const text = 'hello world';
  const frames = keyFrames(text, 0, 12, 30, 'x', 0);
  const strokes = keyStrokes(text, 0, 12, 30, 'x', 0);
  assert.equal(strokes.length, text.length);
  strokes.forEach((s, i) => {
    assert.equal(typedCount(frames, s.frame - 1) <= i, true);
    assert.equal(typedCount(frames, s.frame) > i, true);
  });
});

test('lead shifts the schedule by whole seconds', () => {
  const a = keyFrames('abc', 2, 10, 30, 's', 0);
  const b = keyFrames('abc', 2, 10, 30, 's', 1);
  assert.deepEqual(b, a.map((f) => f - 30));
});
