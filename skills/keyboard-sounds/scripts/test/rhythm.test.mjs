// The typing model against the measurements it was fitted to (136M-keystrokes study and its re-analysis), over
// many seeds. Ratios are against m, the preset's median letter→letter gap.
import test from 'node:test';
import assert from 'node:assert/strict';
import { asset } from './ts-assets.mjs';

const { delays, times, frames, navDelays, resolve, PRESETS, RANGES } = await asset('rhythm.ts');

const PROSE = ['The quick brown fox jumps over the lazy dog, and then it runs back to the barn.',
  'Please refactor the data loading so that each request is cached, and add tests for it.',
  'We should make a plan to move the database before the end of the month. Then check it.',
  'Hello there, this is a short note about the weekly meeting. It moved to Thursday.',
  'Can you explain why the build fails when I run it on a clean checkout of the branch?',
  'She said the report was ready, but nobody had read it yet.',
  'Our team will ship the new search page next week if the review goes well.'];
const SHELL = ['git commit -m "fix the loader"\n', 'ls -la ~/Projects && git status\n', 'npm install --save-dev vitest\n',
  'cd src/components/Button\n', 'git checkout 3f9a2c1\n', 'rm -rf node_modules\n', 'claude --resume abc123\n'];
const SEEDS = 300;
const median = (a) => { const s = [...a].sort((x, y) => x - y); return s[Math.floor(s.length / 2)]; };
const isLetter = (c) => /^[a-z]$/i.test(c);
const EPISODE = ['think', 'typo', 'late', 'notice', 'backspace', 'fix', 'slow'];

/** Letter→letter and other transition gaps over PROSE × SEEDS, outside thinking pauses and typo episodes. */
function collect(preset) {
  const out = { ll: [], word: [], space: [], sameFinger: [], alternate: [], min: Infinity };
  for (let seed = 0; seed < SEEDS; seed++) for (const t of PROSE) {
    const d = delays(t, { seed, preset });
    for (let i = 1; i < d.keys.length; i++) {
      out.min = Math.min(out.min, d.gaps[i]);
      const w = d.why[i];
      if (w.some((x) => EPISODE.includes(x))) continue;
      const p = d.keys[i - 1], c = d.keys[i];
      if (isLetter(p) && isLetter(c)) {
        out.ll.push(d.gaps[i]);
        if (w.includes('sameFinger')) out.sameFinger.push(d.gaps[i]);
        if (w.includes('alternate')) out.alternate.push(d.gaps[i]);
      }
      if (p === ' ' && w.includes('word')) out.word.push(d.gaps[i]);
      if (isLetter(p) && c === ' ') out.space.push(d.gaps[i]);
    }
  }
  return out;
}
const STATS = Object.fromEntries(Object.keys(PRESETS).map((p) => [p, collect(p)]));

test('the median letter→letter gap is m, within 5%, for every preset', () => {
  for (const [p, s] of Object.entries(STATS)) {
    const m = PRESETS[p].m;
    assert.ok(Math.abs(median(s.ll) / m - 1) < 0.05, `${p}: median ${median(s.ll)} vs m ${m}`);
  }
});

test('the tail: 5–10% of letter gaps exceed 2m; none is under the 55 ms floor', () => {
  for (const [p, s] of Object.entries(STATS)) {
    const m = PRESETS[p].m;
    const tail = s.ll.filter((g) => g > 2 * m).length / s.ll.length;
    assert.ok(tail >= 0.05 && tail <= 0.1, `${p}: P(>2m) ${tail.toFixed(3)}`);
    assert.ok(s.min >= RANGES.floor, `${p}: min ${s.min}`);
  }
});

test('word initiation is 1.15–1.45× m; letter→space is under 1×; same finger is slower than alternation', () => {
  for (const [p, s] of Object.entries(STATS)) {
    const M = median(s.ll);
    const word = median(s.word) / M;
    assert.ok(word >= 1.15 && word <= 1.45, `${p}: word-initial ${word.toFixed(2)}`);
    assert.ok(median(s.space) / M < 1, `${p}: letter→space ${(median(s.space) / M).toFixed(2)}`);
    assert.ok(median(s.sameFinger) > median(s.alternate) * 1.2, `${p}: same finger ${median(s.sameFinger)} vs alternate ${median(s.alternate)}`);
  }
});

// The report's preset table gives ≈4.5–5, ≈6.5–7 and ≈8–8.5 chars/s; its own data (mean IKI ≈ 1.3–1.45 m, which
// includes human error rates of 2–3 fixes per 100 characters against the presets' 0.3–1) puts m 105 and 88
// slightly faster, so each range is checked with 0.25 c/s of slack.
const EFFECTIVE = { considered: [4.5, 5], fluent: [6.5, 7], fast: [8, 8.5] };
test('effective chars/s (first key to last, Enter excluded) per preset, over prose', () => {
  for (const [p, [lo, hi]] of Object.entries(EFFECTIVE)) {
    let chars = 0, ms = 0;
    for (let seed = 0; seed < SEEDS; seed++) for (const t of PROSE) {
      const d = delays(t, { seed, preset: p });
      chars += [...t].length - 1;
      ms += d.gaps.slice(1).reduce((a, b) => a + b, 0);
    }
    const cps = chars / (ms / 1000);
    assert.ok(cps >= lo - 0.25 && cps <= hi + 0.25, `${p}: ${cps.toFixed(2)} c/s, report ≈${lo}–${hi}`);
  }
  assert.ok(Math.abs(resolve({ cps: 9 }).m - 1000 / (9 * 0.95)) < 1e-9, 'the cps shim');
  assert.equal(resolve({ m: 40 }).m, RANGES.ceiling, 'never faster than the 75 ms ceiling');
  assert.equal(resolve({ cps: 30 }).m, RANGES.ceiling);
});

/** Replay keys with Backspace: what is on screen at the end. */
const screen = (keys) => {
  const out = [];
  for (const k of keys) if (k === '\b') out.pop(); else out.push(k);
  return out.join('');
};

test('typos: about the configured rate, never in a familiar word, never past a space, and the text comes out right', () => {
  for (const rate of [0.6, 2]) {
    let chars = 0, episodes = 0;
    for (let seed = 0; seed < SEEDS; seed++) for (const t of [...PROSE, ...SHELL]) {
      const d = delays(t, { seed, typos: rate });
      chars += [...t].length;
      assert.equal(screen(d.keys), t, `seed ${seed}: ${JSON.stringify(d.keys.join(''))}`);
      d.why.forEach((w, i) => {
        if (!w.includes('typo')) return;
        episodes++;
        let j = i;
        while (d.keys[j] !== '\b') {
          assert.notEqual(d.keys[j], ' ', 'the slip is noticed before the space');
          assert.notEqual(d.keys[j], '\n');
          j++;
        }
        assert.ok(d.why[j].includes('notice'));
        assert.ok(d.gaps[j] > 2 * resolve({}).m * 0.5, 'noticing takes ~3m');
        let b = j;
        while (d.keys[b] === '\b') b++;
        assert.ok(d.why[b].includes('fix') || d.keys[b] === '\n', 'the first retyped key (or Enter after a doubled last letter)');
      });
    }
    const per100 = (episodes / chars) * 100;
    assert.ok(Math.abs(per100 / rate - 1) < 0.2, `rate ${rate}: ${per100.toFixed(2)} per 100 characters`);
  }
  // never inside a familiar word or a muscle-memory flag
  for (let seed = 0; seed < 500; seed++) {
    const d = delays('the and git cd ls -la that with', { seed, typos: 5 });
    assert.ok(!d.why.flat().includes('typo'), `seed ${seed}: ${d.keys.join('')}`);
  }
  assert.ok(!delays(PROSE[0], { typos: 0 }).why.flat().includes('typo'), 'typos: 0 turns them off');
});

test('typo kinds: substitution, transposition, omission and doubling all occur; Backspaces tap at ~145 ms', () => {
  const kinds = {};
  const bs = [];
  for (let seed = 0; seed < SEEDS; seed++) for (const t of PROSE) {
    const d = delays(t, { seed, typos: 3 });
    d.why.forEach((w, i) => {
      for (const k of ['substitution', 'transposition', 'omission', 'doubling']) if (w.includes(k)) kinds[k] = (kinds[k] ?? 0) + 1;
      if (w.includes('backspace')) bs.push(d.gaps[i]);
    });
  }
  for (const k of ['substitution', 'transposition', 'omission', 'doubling']) assert.ok(kinds[k] > 20, `${k}: ${kinds[k]}`);
  assert.ok(kinds.substitution > kinds.transposition + kinds.omission, JSON.stringify(kinds));
  assert.ok(Math.abs(median(bs) - RANGES.typo.backspace) < 10, `Backspace run ${median(bs)} ms`);
});

test('first key and Enter: a lead-in of max(300, 2.5m); Enter ~350 ms, ~700 after a long or consequential line', () => {
  for (const p of Object.keys(PRESETS)) {
    const lead = Math.max(300, 2.5 * PRESETS[p].m);
    for (let seed = 0; seed < 50; seed++) {
      const g = delays('echo hi\n', { seed, preset: p }).gaps[0];
      assert.ok(g >= 300 && g >= lead * 0.6 && g <= lead * 1.6, `${p} lead ${g}`);
    }
  }
  const enter = (t) => median(Array.from({ length: SEEDS }, (_, seed) => delays(t, { seed, typos: 0 }).gaps.at(-1)));
  assert.ok(Math.abs(enter('ls\n') - 350) < 40, `short ${enter('ls\n')}`);
  assert.ok(Math.abs(enter('rm -rf build\n') - 700) < 70, `consequential ${enter('rm -rf build\n')}`);
  assert.ok(Math.abs(enter(`${PROSE[1]}\n`) - 700) < 70, 'a long prompt');
  let long = 0;
  for (let seed = 0; seed < 3000; seed++) if (delays('ls\n', { seed, preset: 'considered' }).why.at(-1).includes('think')) long++;
  assert.ok(long > 10 && long < 60, `considered: ${long} long Enter pauses in 3000`);
  const { at } = frames('echo hi\n', 30, 30, { seed: 2 });
  assert.ok(at[0] >= 30 + 9, 'frames() honours the lead-in');
  for (let i = 1; i < at.length; i++) assert.ok(at[i] >= at[i - 1]);
});

test('shell text: rare tokens, digit and symbol boundaries cost more than runs inside a class', () => {
  const tags = {};
  for (let seed = 0; seed < 100; seed++) for (const t of SHELL) {
    const d = delays(t, { seed, typos: 0, thinking: 0 });
    d.why.forEach((w, i) => { for (const x of w) (tags[x] ??= []).push(d.gaps[i]); });
  }
  assert.ok(median(tags.rare) > median(tags.familiar) * 1.4, `rare ${median(tags.rare)} vs familiar ${median(tags.familiar)}`);
  assert.ok(median(tags.symbol) > 2 * median(tags.symbols), `boundary ${median(tags.symbol)} vs run ${median(tags.symbols)}`);
  assert.ok(median(tags.digit) > 1.5 * median(tags.digits), `letter↔digit ${median(tags.digit)} vs digit run ${median(tags.digits)}`);
  assert.ok(tags.flag.length > 0, 'muscle-memory flags');
});

test('composition pauses sit at word starts, lognormal around 700 ms, capped at 2.5 s', () => {
  const p = [];
  for (let seed = 0; seed < SEEDS; seed++) for (const t of PROSE) {
    const d = delays(t, { seed, preset: 'considered', typos: 0 });
    d.why.forEach((w, i) => {
      if (!w.includes('think')) return;
      assert.equal(d.keys[i - 1], ' ', 'after a space');
      p.push(d.gaps[i]);
    });
  }
  assert.ok(p.length > 200, `${p.length} pauses`);
  assert.ok(Math.max(...p) < RANGES.think.max + 600);
  assert.ok(median(p) > 650 && median(p) < 1000, `median ${median(p)}`);
  assert.ok(!delays(PROSE[0], { seed: 1, thinking: 0 }).why.flat().includes('think'), 'thinking: 0 turns them off');
});

test('tempo drifts line to line; correlation is opt-in', () => {
  const text = Array(20).fill('the cat sat on the mat').join('\n') + '\n';
  const lines = [];
  const d = delays(text, { seed: 4, typos: 0, thinking: 0 });
  let cur = [];
  d.keys.forEach((k, i) => {
    if (k === '\n') { lines.push(median(cur)); cur = []; } else if (!d.why[i].includes('first')) cur.push(d.gaps[i]);
  });
  const logs = lines.map(Math.log);
  const mean = logs.reduce((a, b) => a + b, 0) / logs.length;
  const sd = Math.sqrt(logs.reduce((a, b) => a + (b - mean) ** 2, 0) / logs.length);
  assert.ok(sd > 0.05 && sd < 0.25, `line tempo log-SD ${sd.toFixed(3)}`);
  const flat = delays(text, { seed: 4, typos: 0, thinking: 0, drift: 0 });
  assert.notDeepEqual(flat.gaps, d.gaps);
  assert.notDeepEqual(delays(text, { seed: 4, correlation: 0.3 }).gaps, delays(text, { seed: 4 }).gaps);
});

test('times(): ms per key from the cue, dwell by key, Shift around capitals; releases may outlast the next press', () => {
  const r = times('Hello World, USA rocks!\b\n', { seed: 3, typos: 0 });
  let ms = 0;
  r.gaps.forEach((g, i) => { ms += g; assert.equal(r.t[i], ms); });
  const by = (k) => r.dwell.filter((_, i) => r.keys[i] === k);
  for (const d of r.dwell) assert.ok(d >= RANGES.dwell.min && d <= RANGES.dwell.max);
  assert.ok(r.shift[0] && r.shift[0].down < r.t[0] && r.shift[0].up > r.t[0], 'Shift before H, released after');
  const u = r.keys.indexOf('U');
  assert.ok(r.shift[u] && r.shift[u + 1] === null && r.shift[u + 2] === null && r.shift[u].up > r.t[u + 2], 'one Shift spans USA');
  assert.equal(r.shift[1], null);
  let overlap = 0, all = 0;
  for (let seed = 0; seed < 100; seed++) {
    const x = times(PROSE[0], { seed, preset: 'fast', typos: 0 });
    for (let i = 0; i + 1 < x.keys.length; i++) { all++; if (x.t[i] + x.dwell[i] > x.t[i + 1]) overlap++; }
  }
  assert.ok(overlap / all > 0.1, `rollover ${(overlap / all).toFixed(2)}`);
  const bs = [], letters = [];
  for (let seed = 0; seed < 200; seed++) {
    const x = times('abc\b\b\n', { seed, typos: 0 });
    x.keys.forEach((k, i) => (k === '\b' ? bs : /[a-z]/.test(k) ? letters : []).push(x.dwell[i]));
  }
  assert.ok(Math.abs(median(letters) - 100) < 8 && Math.abs(median(bs) - 75) < 8, `${median(letters)} / ${median(bs)}`);
  assert.ok(by('\n').length === 1);
});

test('navDelays: taps near 150 ms (110 floor), scanning ~350, a long run is one held press, Enter and Escape wait', () => {
  const taps = [], scans = [];
  for (let seed = 0; seed < 200; seed++) {
    const d = navDelays(['Down', 'Down', 'Down', 'Down', 'Enter'], { seed });
    assert.ok(d.gaps[0] >= 250 && d.gaps[0] <= 450, 'first press after the screen settles');
    d.why.forEach((w, i) => { if (w.includes('tap') && !w.includes('last')) taps.push(d.gaps[i]); });
    assert.ok(d.gaps.every((g, i) => i === 0 || g >= RANGES.nav.tapFloor));
    assert.ok(d.gaps.at(-1) >= 300 && d.gaps.at(-1) <= 600, 'Enter verify');
    assert.ok(d.held.every((h) => !h));
    navDelays(['Down', 'Down', 'Down'], { seed, scan: true }).gaps.slice(1).forEach((g) => scans.push(g));
  }
  assert.ok(Math.abs(median(taps) - 150) < 12, `tap ${median(taps)}`);
  assert.ok(Math.abs(median(scans) - 350) < 40, `scan ${median(scans)}`);

  const keys = Array(15).fill('Down');
  const h = navDelays([...keys, 'Enter'], { seed: 1 });
  const presses = h.keys.filter((k, i) => k === 'Down' && !h.held[i]);
  assert.equal(presses.length, 1, 'a hold is one press');
  assert.ok(h.dwell[0] > RANGES.nav.repeatDelay + 13 * (1000 / 30), `hold ${h.dwell[0]} ms`);
  assert.equal(h.gaps[1], RANGES.nav.repeatDelay, 'the OS repeat delay');
  assert.equal(h.gaps[2], Math.round(1000 / 30), 'then 30/s');
  const net = h.keys.reduce((a, k) => a + (k === 'Down' ? 1 : k === 'Up' ? -1 : 0), 0);
  assert.equal(net, 15, 'overshoot, then corrective taps back to the target');
  const over = h.keys.filter((k) => k === 'Up').length;
  assert.ok(over >= 4 && over <= 9, `overshoot ${over} rows`);
  const exact = navDelays(keys, { seed: 1, overshoot: false });
  assert.equal(exact.keys.length, 15);
  assert.equal(navDelays(keys, { seed: 1, hold: false }).held.filter(Boolean).length, 0);
  assert.equal(navDelays(['ArrowUp', ...Array(7).fill('ArrowUp')], { seed: 1 }).keys.filter((k) => k === 'ArrowDown').length > 0, true);
  const esc = navDelays(['Down', 'Escape'], { seed: 5, read: true });
  assert.ok(esc.gaps[1] >= 600 && esc.gaps[1] <= 1200);
  const chord = navDelays(['Down', 'C-c'], { seed: 5 });
  assert.ok(chord.why[1].includes('chord'));
});

test('deterministic per seed; another seed differs', () => {
  for (const t of [...PROSE.slice(0, 2), ...SHELL.slice(0, 3)]) {
    assert.deepEqual(delays(t, { seed: 7 }), delays(t, { seed: 7 }));
    assert.deepEqual(times(t, { seed: 7 }), times(t, { seed: 7 }));
    assert.notDeepEqual(delays(t, { seed: 7 }).gaps, delays(t, { seed: 8 }).gaps);
    assert.deepEqual(delays(t), delays(t), 'the seed defaults to the text');
  }
  const k = ['Down', 'Down', 'Enter'];
  assert.deepEqual(navDelays(k, { seed: 1 }), navDelays(k, { seed: 1 }));
  assert.notDeepEqual(navDelays(k, { seed: 1 }).gaps, navDelays(k, { seed: 2 }).gaps);
  assert.throws(() => delays('x', { preset: 'turbo' }), /unknown preset/);
});
