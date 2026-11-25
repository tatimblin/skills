import test from 'node:test';
import assert from 'node:assert/strict';
import { asset } from './ts-assets.mjs';

const { parseTake, frameAt, frameText } = await asset('capture.ts');
const { resolveEdit, resolveAnchor, sourceTime, outputFrame, segmentAt, findRow } = await asset('edl.ts');
const { keystrokes } = await asset('keystrokes.ts');

// a synthetic take: a prompt typed at 1.0-1.4 s, a program "thinking" 2-12 s, its answer at 12 s
const L = [
  { t: 0, kind: 'meta', version: 1, sessions: { a: { cols: 20, rows: 3 } } },
  { t: 10, kind: 'frame', session: 'a', ansi: '$' },
  { t: 900, kind: 'marker', beat: 'type', caption: 'ask' },
  ...[...'hi'].map((k, i) => ({ t: 1000 + i * 200, kind: 'key', session: 'a', key: k })),
  { t: 1050, kind: 'frame', session: 'a', ansi: '$ h' },
  { t: 1250, kind: 'frame', session: 'a', ansi: '$ h\x1b[1mi\x1b[0m' },
  { t: 1400, kind: 'key', session: 'a', key: 'Enter' },
  { t: 2000, kind: 'marker', beat: 'think' },
  { t: 2100, kind: 'frame', session: 'a', ansi: '$ hi\n· thinking' },
  { t: 12000, kind: 'frame', session: 'a', ansi: '$ hi\nhello there\n$' },
  { t: 12800, kind: 'key', session: 'a', key: 'Escape' },
  { t: 13000, kind: 'frame', session: 'a', ansi: '$ hi\nhello there\n$ ' },
];
const take = parseTake(L.map((o) => JSON.stringify(o)).join('\n') + '\n{"t":14000,"kind":"fr', 'synthetic');
const fps = 30;
const edit = resolveEdit(take, { segments: [
  { id: 'type', from: 'type', to: 'think' },
  { id: 'think', from: 'think', to: { after: 'think', session: 'a', text: 'hello' }, fit: 1, model: true },
  { id: 'answer', from: { after: 'think', session: 'a', text: 'hello' }, hold: 1 },
  { id: 'tail', from: { any: ['nope', 'think+10.5s'] }, to: 'end' },
] }, fps);

test('a torn last line is skipped; frames, keys and markers are parsed and sorted', () => {
  assert.equal(take.frames.a.length, 6);
  assert.equal(take.keys.length, 4);
  assert.deepEqual(take.markers.map((m) => m.beat), ['type', 'think']);
  assert.equal(take.end, 13000);
});

test('frameAt is the latest frame at or before t (the first before it)', () => {
  assert.equal(frameAt(take, 'a', 0).t, 10);
  assert.equal(frameAt(take, 'a', 1249).ansi, '$ h');
  assert.equal(frameAt(take, 'a', 1250).t, 1250);
  assert.deepEqual(frameText(take, frameAt(take, 'a', 1300)), ['$ hi', '', '']);
});

test('anchors: markers, offsets, text on screen, any', () => {
  assert.equal(resolveAnchor(take, 'think+1.5s'), 3500);
  assert.equal(resolveAnchor(take, 'type-100ms'), 800);
  assert.equal(resolveAnchor(take, { after: 'think', session: 'a', text: 'hello' }), 12000);
  assert.equal(resolveAnchor(take, { after: 'type', session: 'a', text: ['nothing'] }), null);
  assert.equal(resolveAnchor(take, { any: ['nope', 'think'] }), 2000);
});

test('resolveEdit: speeds, fit, hold, with no warnings', () => {
  assert.deepEqual(edit.warnings, []);
  const [type, think, answer, tail] = edit.segments;
  assert.equal(type.rate, 1);
  assert.equal(type.outFrames, 33);
  assert.equal(type.captionText, 'ask');
  assert.equal(think.rate, 10);
  assert.equal(think.outFrames, 30);
  assert.equal(answer.rate, 0);
  assert.equal(answer.outFrames, 30);
  assert.equal(tail.srcStart, 12500);
  assert.equal(edit.frames, 33 + 30 + 30 + 15);
  assert.equal(segmentAt(edit, 70).seg.id, 'answer');
});

test('a missing anchor is a warning, not a crash', () => {
  const w = resolveEdit(take, { segments: [{ id: 'x', from: 'missing', to: 'end' }, { id: 'y', from: 'think', to: 'type' }] }, fps);
  assert.equal(w.segments.length, 0);
  assert.equal(w.warnings.length, 2);
});

test('sourceTime and outputFrame round-trip within a frame', () => {
  for (let f = 0; f < 33 + 30; f++) {
    const t = sourceTime(edit, f, fps);
    const o = outputFrame(edit, t, fps);
    assert.ok(o, `frame ${f} -> ${t} ms plays`);
    assert.equal(o.frame, f, `frame ${f} -> ${t} ms -> frame ${o.frame}`);
  }
  assert.equal(sourceTime(edit, 70, fps), 12000, 'a hold shows its anchor');
  assert.equal(outputFrame(edit, 500, fps), null, 'before the first segment: cut');
});

test('keystrokes map logged keys through the edit for KeyClicks', () => {
  const k = keystrokes(take, 'a', edit, fps);
  assert.deepEqual(k.keys, ['h', 'i', 'Enter', 'Escape']);
  assert.equal(k.text, 'hi\nj');
  assert.deepEqual(k.at.slice(0, 3), [3, 9, 15]);
  assert.equal(k.at[3], 33 + 30 + 30 + 9);
});

test('findRow finds the row holding text near a segment end', () => {
  assert.equal(findRow(take, 'a', edit.segments[2], 'hello'), 1);
  assert.equal(findRow(take, 'a', edit.segments[0], 'nowhere'), null);
});
