import test from 'node:test';
import assert from 'node:assert/strict';
import { delays, frames, RANGES } from '../rhythm.mjs';
import { asset } from './ts-assets.mjs';

const TEXTS = ['echo hello world\n', 'the cat sat on the mat, and then it ran to the door\n', '/room join ABC-123 now\n',
  'Hello, World! It is 9:41.', 'ls -la ~/Projects && git status\n'];
const between = (x, [lo, hi], slack = 1) => x >= lo - slack && x <= hi + slack;

test('the same text and seed give the same gaps; another seed differs', () => {
  for (const t of TEXTS) {
    assert.deepEqual(delays(t, { seed: 7 }), delays(t, { seed: 7 }));
    assert.notDeepEqual(delays(t, { seed: 7 }).gaps, delays(t, { seed: 8 }).gaps);
  }
});

test('keys spell the text when typos are off', () => {
  for (const t of TEXTS) assert.equal(delays(t).keys.join(''), t);
});

test('Enter waits 300-600 ms; thinking pauses add 400-1200 ms', () => {
  let thinks = 0;
  for (let seed = 0; seed < 200; seed++) {
    const d = delays(TEXTS[1], { seed });
    d.keys.forEach((k, i) => {
      if (k === '\n') assert.ok(between(d.gaps[i], RANGES.enter), `enter gap ${d.gaps[i]}`);
      if (d.why[i].includes('think')) { thinks++; assert.ok(d.gaps[i] >= RANGES.think[0] - 1, `think gap ${d.gaps[i]}`); }
    });
  }
  assert.ok(thinks > 50, `thinking pauses happen at clause boundaries (${thinks} in 200 runs)`);
  const none = delays(TEXTS[1], { seed: 3, thinking: 0 });
  assert.ok(!none.why.flat().includes('think'), 'thinking: 0 turns them off');
});

test('the word beat after a space is the longest regular gap, longer after punctuation', () => {
  const base = 1000 / 9;
  const word = [], punct = [], plain = [];
  for (let seed = 0; seed < 100; seed++) {
    const d = delays(TEXTS[1], { seed, thinking: 0 });
    d.why.forEach((w, i) => {
      if (w.includes('last')) return;
      if (w.includes('punct')) punct.push(d.gaps[i]);
      else if (w.includes('word')) word.push(d.gaps[i]);
      else if (w.length === 0) plain.push(d.gaps[i]);
    });
  }
  const mean = (a) => a.reduce((s, x) => s + x, 0) / a.length;
  for (const g of word) assert.ok(g >= base * (RANGES.word[0] + (1 - RANGES.jitter) * RANGES.burst[0]) - 1);
  assert.ok(Math.max(...plain) < Math.min(...word) + base, 'a plain gap never far exceeds a word beat');
  assert.ok(mean(word) > mean(plain) * 1.5, `word ${mean(word).toFixed(0)} vs plain ${mean(plain).toFixed(0)}`);
  assert.ok(mean(punct) > mean(word), `punct ${mean(punct).toFixed(0)} vs word ${mean(word).toFixed(0)}`);
});

test('bursts run faster than the base rate; hard keys slower', () => {
  const base = 1000 / 9;
  const burst = [], hard = [];
  for (let seed = 0; seed < 100; seed++) {
    for (const t of TEXTS) {
      const d = delays(t, { seed, thinking: 0 });
      d.why.forEach((w, i) => {
        if (w.length === 1 && w[0] === 'burst') burst.push(d.gaps[i]);
        if (w.length === 1 && w[0] === 'hard') hard.push(d.gaps[i]);
      });
    }
  }
  const mean = (a) => a.reduce((s, x) => s + x, 0) / a.length;
  assert.ok(burst.length > 100 && hard.length > 100);
  assert.ok(mean(burst) < base * 0.75, `burst mean ${mean(burst).toFixed(0)} ms < base ${base.toFixed(0)} ms`);
  assert.ok(Math.max(...burst) <= base * (1 + RANGES.jitter) * RANGES.burst[1] + 1);
  assert.ok(mean(hard) > base * 1.2, `hard mean ${mean(hard).toFixed(0)} ms`);
});

test('the first key is slow; the last keys of a line slow a little', () => {
  const base = 1000 / 9;
  const d = delays('echo hello world', { seed: 1 });
  assert.ok(between(d.gaps[0], [base * RANGES.first[0], base * RANGES.first[1]]));
  assert.deepEqual(d.why.slice(-3).map((w) => w.includes('last')), [true, true, true]);
  assert.ok(!d.why[d.why.length - 4].includes('last'));
});

test('typos (opt-in) slip to a neighbour, pause, backspace, fix', () => {
  const d = delays('the quick brown fox jumps over the lazy dog', { seed: 4, typos: 0.3 });
  const i = d.why.findIndex((w) => w.includes('typo'));
  assert.ok(i > 0, 'a typo happened');
  assert.equal(d.keys[i + 1], '\b');
  assert.ok(between(d.gaps[i + 1], RANGES.notice));
  assert.notEqual(d.keys[i], d.keys[i + 2]);
  // typing out the keys with backspaces gives the text back
  const out = [];
  for (const k of d.keys) if (k === '\b') out.pop(); else out.push(k);
  assert.equal(out.join(''), 'the quick brown fox jumps over the lazy dog');
});

test('frames(): the first key on startFrame, then monotonic', () => {
  const { at, text } = frames('echo hi\n', 30, 30, { seed: 2 });
  assert.equal(at[0], 30);
  assert.equal(text, 'echo hi\n');
  for (let i = 1; i < at.length; i++) assert.ok(at[i] >= at[i - 1]);
});

test('assets/rhythm.ts gives exactly what rhythm.mjs gives', async () => {
  const ts = await asset('rhythm.ts');
  for (const t of TEXTS) for (const o of [{}, { seed: 5, typos: 0.2 }, { cps: 12, thinking: 2 }]) {
    assert.deepEqual(ts.delays(t, o), delays(t, o));
    assert.deepEqual(ts.frames(t, 10, 60, o), frames(t, 10, 60, o));
  }
});
