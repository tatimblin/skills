import test from 'node:test';
import assert from 'node:assert/strict';
import { asset } from './ts-assets.mjs';

const { parseTake, frameAt, frameText } = await asset('capture.ts');
const { resolveEdit, resolveAnchor, sourceTime, outputFrame, segmentAt, findRow, anchorFrame, rowAt, followRow } = await asset('edl.ts');
const { keystrokes, codeForKey, TMUX_CODE } = await asset('keystrokes.ts');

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

test('keystrokes map logged keys through the edit as KeyStrokes', () => {
  const k = keystrokes(take, 'a', edit, fps);
  assert.deepEqual(k.strokes, [
    { frame: 3, code: 'KeyH', key: 'h' },
    { frame: 9, code: 'KeyI', key: 'i' },
    { frame: 15, code: 'Enter', key: 'Enter' },
    { frame: 33 + 30 + 30 + 9, code: 'Escape', key: 'Escape' },
  ]);
  assert.deepEqual(Object.keys(k).sort(), ['dropped', 'strokes', 'warnings'], 'no at/text/keys any more');
  assert.deepEqual(k.dropped, []);
  assert.deepEqual(k.warnings, []);
});

test('keystrokes: a take.nav() hold sounds once, with its hold; its repeats are silent', () => {
  const nav = parseTake([
    { t: 0, kind: 'meta', version: 1, sessions: { a: { cols: 20, rows: 3 } } },
    { t: 10, kind: 'frame', session: 'a', ansi: '>' },
    { t: 1000, kind: 'key', session: 'a', key: 'Down', hold: 900 },
    ...[1375, 1408, 1441].map((t) => ({ t, kind: 'key', session: 'a', key: 'Down', repeat: true })),
    { t: 2100, kind: 'key', session: 'a', key: 'Up', hold: 95 },
    { t: 3000, kind: 'frame', session: 'a', ansi: '>>' },
  ].map((o) => JSON.stringify(o)).join('\n') + '\n', 'nav');
  const all = resolveEdit(nav, { segments: [{ id: 'all', from: 'start', to: 'end' }] }, fps);
  assert.deepEqual(keystrokes(nav, 'a', all, fps).strokes, [
    { frame: 30, code: 'ArrowDown', key: 'Down', hold: 900 },
    { frame: 63, code: 'ArrowUp', key: 'Up', hold: 95 },
  ]);
  const half = resolveEdit(nav, { segments: [{ id: 'all', from: 'start', to: 'end', speed: 2 }] }, fps);
  assert.equal(keystrokes(nav, 'a', half, fps).strokes[0].hold, 450, 'a sped-up hold is shorter');
});

test('keystrokes: model and fast segments are silent; "*" takes every session', () => {
  const fast = resolveEdit(take, { segments: [{ id: 'all', from: 'type', to: 'end', speed: 3 }] }, fps);
  assert.deepEqual(keystrokes(take, 'a', fast, fps).strokes, [], 'faster than maxRate 2');
  assert.equal(keystrokes(take, 'a', fast, fps, { maxRate: 4 }).strokes.length, 4);
  const model = resolveEdit(take, { segments: [{ id: 'm', from: 'type', to: 'end', model: true }] }, fps);
  assert.equal(keystrokes(take, 'a', model, fps).strokes.length, 0);
  assert.equal(keystrokes(take, 'a', model, fps, { skipModel: false }).strokes.length, 4);
  assert.equal(keystrokes(take, '*', edit, fps).strokes.length, 4);
  assert.equal(keystrokes(take, 'other', edit, fps).strokes.length, 0);
});

test('codeForKey: characters by US layout, tmux names, chords, paste, the rest Unidentified', () => {
  const table = {
    a: 'KeyA', Z: 'KeyZ', q: 'KeyQ', 0: 'Digit0', 7: 'Digit7',
    ' ': 'Space', '\n': 'Enter', '\t': 'Tab',
    '`': 'Backquote', '~': 'Backquote', '-': 'Minus', _: 'Minus', '=': 'Equal', '+': 'Equal',
    '[': 'BracketLeft', '{': 'BracketLeft', ']': 'BracketRight', '}': 'BracketRight', '\\': 'Backslash', '|': 'Backslash',
    ';': 'Semicolon', ':': 'Semicolon', "'": 'Quote', '"': 'Quote', ',': 'Comma', '<': 'Comma', '.': 'Period', '>': 'Period',
    '/': 'Slash', '?': 'Slash', '!': 'Digit1', '@': 'Digit2', '#': 'Digit3', $: 'Digit4', '%': 'Digit5', '^': 'Digit6',
    '&': 'Digit7', '*': 'Digit8', '(': 'Digit9', ')': 'Digit0',
    Enter: 'Enter', BSpace: 'Backspace', Tab: 'Tab', BTab: 'Tab', Space: 'Space', Escape: 'Escape',
    Up: 'ArrowUp', Down: 'ArrowDown', Left: 'ArrowLeft', Right: 'ArrowRight', Home: 'Home', End: 'End',
    PageUp: 'PageUp', PageDown: 'PageDown', DC: 'Delete', IC: 'Insert', F1: 'F1', F12: 'F12',
    'C-c': 'KeyC', 'M-x': 'KeyX', 'C-M-Up': 'ArrowUp', 'C-/': 'Slash', '⌘V': 'KeyV',
    é: 'Unidentified', '⏺': 'Unidentified', F13: 'Unidentified', Bogus: 'Unidentified', 'C-': 'Unidentified', '': 'Unidentified',
  };
  for (const [k, code] of Object.entries(table)) assert.equal(codeForKey(k), code, JSON.stringify(k));
  for (const [k, code] of Object.entries(TMUX_CODE)) assert.match(code, /^[A-Z]\w+$/, `${k} -> ${code}`);
});

test('keystrokes report keys cut between segments, one warning per run', () => {
  // the edit cuts 1.15-2.0 s, where 'i' and Enter were pressed; keys before the first segment stay quiet
  const cut = resolveEdit(take, { segments: [
    { id: 'a', from: 'type+150ms', to: 'type+250ms' },
    { id: 'b', from: 'think', to: 'end' },
  ] }, fps);
  const k = keystrokes(take, 'a', cut, fps, { warn: false });
  assert.deepEqual(k.strokes.map((x) => x.key), ['Escape'], 'h is before the edit, i and Enter are cut');
  assert.deepEqual(k.dropped.map((d) => d.key), ['i', 'Enter']);
  assert.equal(k.warnings.length, 1);
  assert.match(k.warnings[0], /2 keys of a at 1\.20–1\.40 s \(i Enter\)/);
});

test('anchorFrame: plays, holds, segment ends, and warns for cut or missing anchors', () => {
  const w = [];
  assert.equal(anchorFrame(take, edit, 'think', fps, w), 33);
  assert.equal(anchorFrame(take, edit, { after: 'think', session: 'a', text: 'hello' }, fps, w), 63, 'a hold');
  assert.equal(anchorFrame(take, edit, 'end', fps, w), edit.frames, "the last segment's to");
  assert.deepEqual(w, []);
  const prev = console.warn;
  const logged = [];
  console.warn = (m) => logged.push(m);
  try {
    assert.equal(anchorFrame(take, edit, 'think+10.2s', fps, w), null, 'between the hold and the tail: cut');
    assert.equal(anchorFrame(take, edit, 'think+10.2s', fps, w), null);
    assert.equal(anchorFrame(take, edit, 'nope', fps, w), null);
  } finally {
    console.warn = prev;
  }
  assert.equal(w.length, 3);
  assert.match(w[0], /12\.20 s falls in cut time/);
  assert.match(w[2], /nope: not in take/);
  assert.equal(logged.length, 2, 'console.warn once per message');
});

test('findRow finds the row holding text near a segment end', () => {
  assert.equal(findRow(take, 'a', edit.segments[2], 'hello'), 1);
  assert.equal(findRow(take, 'a', edit.segments[0], 'nowhere'), null);
});

// a log that scrolls: the "▶" line moves down a row at 1 s and 2 s; "done" appears only at 3 s
const LOG = [
  { t: 0, kind: 'meta', version: 1, sessions: { s: { cols: 10, rows: 4 } } },
  { t: 0, kind: 'frame', session: 's', ansi: '▶ a\nb\nc' },
  { t: 1000, kind: 'frame', session: 's', ansi: 'x\n▶ a\nb' },
  { t: 2000, kind: 'frame', session: 's', ansi: 'x\ny\n▶ a' },
  { t: 3000, kind: 'frame', session: 's', ansi: 'x\ny\n▶ a\ndone ▶' },
];
const log = parseTake(LOG.map((o) => JSON.stringify(o)).join('\n'), 'log');

test('rowAt: regex, substring or predicate; first or last; null when absent', () => {
  assert.equal(rowAt(log, 's', 0, /^▶/), 0);
  assert.equal(rowAt(log, 's', 1500, '▶ a'), 1);
  assert.equal(rowAt(log, 's', 3500, '▶'), 2);
  assert.equal(rowAt(log, 's', 3500, '▶', { last: true }), 3);
  assert.equal(rowAt(log, 's', 3500, (text, row) => row > 0 && text === 'y'), 1);
  assert.equal(rowAt(log, 's', 500, /done/), null);
  assert.equal(rowAt(log, 's', 500, /b/g), 1, 'a g flag never makes the test stateful');
  assert.equal(rowAt(log, 's', 500, /b/g), 1);
  assert.equal(rowAt(log, 'nope', 0, /x/), null);
});

test('followRow eases between rows, never jumps, and is pure on (t, from)', () => {
  const lin = { ease: 400, easing: (p) => p };
  assert.equal(followRow(log, 's', 0, /^▶/, lin), 0);
  assert.equal(followRow(log, 's', 999, /^▶/, lin), 0);
  assert.equal(followRow(log, 's', 1200, /^▶/, lin), 0.5);
  assert.equal(followRow(log, 's', 1400, /^▶/, lin), 1);
  assert.equal(followRow(log, 's', 2200, /^▶/, lin), 1.5);
  assert.equal(followRow(log, 's', 9000, /^▶/, lin), 2);
  // a second move mid-ease starts from where the first had got to
  const quick = { ease: 2000, easing: (p) => p };
  assert.equal(followRow(log, 's', 2000, /^▶/, quick), 0.5);
  assert.equal(followRow(log, 's', 3000, /^▶/, quick), 0.5 + (2 - 0.5) * 0.5);
  // from: starts on the row matched there; null until anything matches, then snaps
  assert.equal(followRow(log, 's', 1100, /^▶/, { ...lin, from: 1000 }), 1);
  assert.equal(followRow(log, 's', 2500, /done/, lin), null);
  assert.equal(followRow(log, 's', 3100, /done/, lin), 3);
  // default easing: symmetric, monotone
  const mid = followRow(log, 's', 1100, /^▶/), end = followRow(log, 's', 1199, /^▶/);
  assert.ok(mid > 0 && mid < end && end <= 1, `${mid} ${end}`);
  assert.equal(followRow(log, 's', 1100, /^▶/), followRow(log, 's', 1100, /^▶/));
});
