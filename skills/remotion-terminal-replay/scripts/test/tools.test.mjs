import test from 'node:test';
import assert from 'node:assert/strict';
import { when, frameAtT, numbered } from '../at.mjs';
import { caretTo, waitThrough, ASKS } from '../claude-code.mjs';

const lines = [
  { t: 0, kind: 'meta', sessions: { a: { cols: 10, rows: 2 } } },
  { t: 100, kind: 'frame', session: 'a', ansi: '$ \x1b[1mhi\x1b[0m\nok' },
  { t: 500, kind: 'marker', beat: 'step-2' },
  { t: 900, kind: 'marker', beat: 'sent' },
  { t: 1000, kind: 'frame', session: 'a', ansi: 'later' },
];

test('at: moments by marker, offset, ms and seconds; the frame at or before', () => {
  assert.equal(when(lines, 'sent'), 900);
  assert.equal(when(lines, 'sent+80'), 980);
  assert.equal(when(lines, 'sent-0.5s'), 400);
  assert.equal(when(lines, 'step-2'), 500, 'a beat with a dash is a beat, not an offset');
  assert.equal(when(lines, 't=1200'), 1200);
  assert.equal(when(lines, '1.5s'), 1500);
  assert.equal(when(lines, 'nope'), null);
  assert.equal(frameAtT(lines, 'a', 999).t, 100);
  assert.equal(numbered(frameAtT(lines, 'a', 999).ansi), ' 0|$ hi\n 1|ok');
});

// a fake take: a three-option card whose caret moves with Up/Down, then a prompt that goes once declined
function card() {
  const opts = ['1. Yes', "2. Yes, and don't ask again", '3. No'];
  const s = { cur: 0, asked: true, sent: [], marks: [] };
  return {
    s,
    text: () => s.asked
      ? ['Do you want to proceed?', ...opts.map((o, i) => (i === s.cur ? '❯ ' : '  ') + o)].join('\n')
      : 'Done.',
    async keys(_n, ...ks) {
      for (const k of ks) {
        if (typeof k !== 'string') continue;
        s.sent.push(k);
        if (k === 'Down') s.cur = Math.min(2, s.cur + 1);
        if (k === 'Up') s.cur = Math.max(0, s.cur - 1);
        if (k === 'Enter' && s.cur === 2) s.asked = false;
      }
    },
    async type(_n, t) { s.sent.push(t); },
    mark(b) { s.marks.push(b); },
    sleep: async () => {},
  };
}

test('claude-code: caretTo walks the caret; waitThrough declines with a reason, never Yes', async () => {
  const t = card();
  await caretTo(t, 'a', /No\b/);
  assert.equal(t.s.cur, 2);
  await caretTo(t, 'a', /^\s*❯?\s*1\. Yes/);
  assert.equal(t.s.cur, 0);
  assert.ok(ASKS.test(t.text()));
  await waitThrough(t, 'a', /Done/, { why: 'not now', timeout: 1 });
  assert.equal(t.text(), 'Done.');
  assert.deepEqual(t.s.sent.slice(-5), ['Down', 'Down', 'Tab', 'not now', 'Enter']);
  assert.deepEqual(t.s.marks, ['declined-a']);
  await assert.rejects(caretTo(card(), 'a', /Maybe/), /no row/);
});
