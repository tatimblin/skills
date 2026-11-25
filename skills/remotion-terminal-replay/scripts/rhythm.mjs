/**
 * rhythm: one human typing model, shared by the recorder (take.mjs sleeps these gaps between real keystrokes) and
 * the replay (assets/rhythm.ts is the same algorithm, typed, for synthetic screens). Seeded and deterministic: the
 * same text and options always give the same gaps. Node built-ins only; no imports at all.
 *
 *   delays(text, opts) -> { keys, gaps, why, total }
 *     keys[i]  the key to press: a character, '\n' for Enter, '\b' for Backspace (typos only)
 *     gaps[i]  ms to wait before pressing keys[i] (gaps[0] is the lead-in before the first key)
 *     why[i]   the patterns that shaped gaps[i]: first word punct burst hard stumble think last enter typo notice fix
 *     total    the sum of gaps, ms
 *   frames(text, startFrame, fps, opts) -> { at, text }   the frame of each key (the first lands on startFrame)
 *
 * Keep assets/rhythm.ts in step: scripts/test/rhythm.test.mjs checks the two give identical output.
 */

/** The model's ranges, in ms or as multiples of the base gap (1000 / cps). Tests read these. */
export const RANGES = {
  jitter: 0.35, // a regular gap is base × (1 ± jitter)
  first: [2, 3], // × base: the first key comes slowly
  word: [0.6, 1.2], // × base, added before the first key of a word: the longest regular gap
  punct: [0.8, 1.6], // × base, added on top of `word` when the word before ended in . , ; : ! ?
  burst: [0.5, 0.7], // × the gap, inside a common bigram/trigram or a familiar word
  hard: [0.3, 0.6], // × base, added before a shifted character, a digit or a symbol
  stumble: [0.1, 0.25], // × base, added between letters on opposite sides of the keyboard
  think: [400, 1200], // ms, added: a thinking pause
  thinkClause: 0.3, // chance of a pause at a clause boundary (× opts.thinking)
  thinkMid: 0.01, // chance of a pause before any other letter (× opts.thinking)
  last: [1.1, 1.25], // × the gap, over the last 3 keys of a line
  lastKeys: 3,
  enter: [300, 600], // ms, the whole gap before Enter
  notice: [180, 350], // ms before the Backspace that fixes a typo
  fix: [0.8, 1.2], // × base, before the corrected key
};

export const BIGRAMS = ['th', 'he', 'er', 'in', 'on', 'an', 're', 'at', 'en', 'nd', 'es', 'st', 'ed', 'or', 'ou'];
export const TRIGRAMS = ['ing', 'the', 'and', 'ion', 'ent', 'her', 'tha'];
export const FAMILIAR = ['the', 'and', 'to', 'of', 'in', 'is', 'it', 'you', 'that', 'for', 'on', 'with', 'ls', 'cd',
  'git', 'echo', 'npm', 'claude', '/room', '/help', '/exit'];
const CLAUSE_WORDS = ['and', 'to', 'so', 'but', 'then', 'or', 'because'];

// QWERTY, unshifted and shifted, one string per row; a key's column is its index in its row
const ROWS = ['`1234567890-=', 'qwertyuiop[]\\', "asdfghjkl;'", 'zxcvbnm,./'];
const SHIFTED = ['~!@#$%^&*()_+', 'QWERTYUIOP{}|', 'ASDFGHJKL:"', 'ZXCVBNM<>?'];
const OFFSET = [0, 1, 1.3, 1.8]; // row stagger, in key widths

function position(ch) {
  for (let r = 0; r < ROWS.length; r++) {
    const i = ROWS[r].indexOf(ch) >= 0 ? ROWS[r].indexOf(ch) : SHIFTED[r].indexOf(ch);
    if (i >= 0) return { row: r, col: i + OFFSET[r] };
  }
  return null;
}

/** FNV-1a: a string seed as 32 bits. */
function hash(s) {
  let h = 0x811c9dc5;
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 0x01000193) >>> 0;
  }
  return h >>> 0;
}

/** mulberry32: a small seeded PRNG, uniform in [0, 1). */
function prng(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const isLetter = (ch) => /^[a-z]$/i.test(ch);
const isHard = (ch) => ch !== ' ' && ch !== '\n' && (/[A-Z0-9]/.test(ch) || /[^a-z]/i.test(ch));

/** The neighbour key a slip lands on (same row, one key left or right). */
function neighbour(ch, r) {
  const lower = ch.toLowerCase();
  for (const row of ROWS) {
    const i = row.indexOf(lower);
    if (i < 0) continue;
    const opts = [row[i - 1], row[i + 1]].filter((k) => k !== undefined && isLetter(k));
    const k = opts[Math.floor(r() * opts.length)] ?? lower;
    return ch === lower ? k : k.toUpperCase();
  }
  return ch;
}

/** For each key (code point), whether it continues a familiar word (any but the word's first character). */
function familiarMask(chars, familiar) {
  const mask = new Array(chars.length).fill(false);
  for (let i = 0; i < chars.length;) {
    if (/\s/.test(chars[i])) { i++; continue; }
    let j = i;
    while (j < chars.length && !/\s/.test(chars[j])) j++;
    const word = chars.slice(i, j).join('').toLowerCase().replace(/[.,;:!?]+$/, '');
    if (familiar.includes(word)) for (let k = i + 1; k < i + [...word].length; k++) mask[k] = true;
    i = j;
  }
  return mask;
}

/**
 * Per-key delays for typing `text` like a person. Options:
 *   cps (9)        base characters per second (8–12 reads fluent)
 *   seed (text)    any string or number; the same seed gives the same rhythm
 *   jitter (0.35)  how uneven regular gaps are, 0–1
 *   thinking (1)   scales how often thinking pauses happen; 0 turns them off
 *   typos (0)      chance per letter of a slip (wrong neighbour, a beat, Backspace, the fix); off by default
 *   familiar       words typed in a burst (default FAMILIAR)
 */
export function delays(text, opts = {}) {
  const cps = opts.cps ?? 9;
  const jitter = opts.jitter ?? RANGES.jitter;
  const thinking = opts.thinking ?? 1;
  const typos = opts.typos ?? 0;
  const familiar = (opts.familiar ?? FAMILIAR).map((w) => w.toLowerCase());
  const r = prng(hash(String(opts.seed ?? text)));
  const u = ([lo, hi]) => lo + r() * (hi - lo);
  const base = 1000 / cps;
  const chars = [...text];
  const fam = familiarMask(chars, familiar);
  // the index of each line's end ('\n' or the end of the text), to find a line's last few keys
  const lineEnd = new Array(chars.length);
  for (let i = chars.length - 1, end = chars.length; i >= 0; i--) {
    if (chars[i] === '\n') end = i;
    lineEnd[i] = end;
  }
  const keys = [], gaps = [], why = [];
  const push = (key, gap, tags) => { keys.push(key); gaps.push(Math.round(gap)); why.push(tags); };

  for (let i = 0; i < chars.length; i++) {
    const ch = chars[i], prev = chars[i - 1], prev2 = chars[i - 2];
    const tags = [];
    let g = base * (1 + jitter * (2 * r() - 1));
    if (ch === '\n') {
      push(ch, u(RANGES.enter), ['enter']);
      continue;
    }
    if (i === 0) { g = base * u(RANGES.first); tags.push('first'); }
    else {
      const low = (s) => (s ?? '').toLowerCase();
      const bi = low(prev) + low(ch), tri = low(prev2) + bi;
      const burst = prev !== ' ' && (BIGRAMS.includes(bi) || TRIGRAMS.includes(tri) || fam[i]);
      if (burst) { g *= u(RANGES.burst); tags.push('burst'); }
      if (prev === ' ' && ch !== ' ') {
        g += base * u(RANGES.word); tags.push('word');
        if (prev2 && /[.,;:!?]/.test(prev2)) { g += base * u(RANGES.punct); tags.push('punct'); }
      }
      if (isHard(ch)) { g += base * u(RANGES.hard); tags.push('hard'); }
      const a = position(low(prev)), b = position(low(ch));
      if (isLetter(prev) && isLetter(ch) && a && b && Math.abs(a.col - b.col) >= 6) {
        g += base * u(RANGES.stumble); tags.push('stumble');
      }
      // thinking: at a clause boundary (after , or ;, or before and/to/so…), rarely before any other letter
      const rest = chars.slice(i).join('').toLowerCase();
      const clause = (prev === ' ' && /[,;]/.test(prev2 ?? '')) ||
        (prev === ' ' && CLAUSE_WORDS.some((w) => rest.startsWith(w) && !/[a-z]/.test(rest[w.length] ?? '')));
      const p = (clause ? RANGES.thinkClause : isLetter(ch) && !burst ? RANGES.thinkMid : 0) * thinking;
      if (r() < p) { g += u(RANGES.think); tags.push('think'); }
      if (lineEnd[i] - i <= RANGES.lastKeys) { g *= u(RANGES.last); tags.push('last'); }
      // a slip: the wrong neighbour, a beat, Backspace, then the right key
      if (typos > 0 && isLetter(ch) && !burst && r() < typos) {
        push(neighbour(ch, r), g, [...tags, 'typo']);
        push('\b', u(RANGES.notice), ['notice']);
        push(ch, base * u(RANGES.fix), ['fix']);
        continue;
      }
    }
    push(ch, g, tags);
  }
  return { keys, gaps, why, total: gaps.reduce((s, x) => s + x, 0) };
}

/**
 * The frame each key lands on, for a synthetic screen and KeyClicks: the first key on startFrame, then the gaps.
 * `text` is the key sequence (with '\b' where a typo is fixed), the form KeyClicks' `text` takes.
 */
export function frames(text, startFrame, fps, opts = {}) {
  const d = delays(text, opts);
  const at = [];
  let ms = 0;
  d.gaps.forEach((g, i) => { if (i > 0) ms += g; at.push(Math.round(startFrame + (ms / 1000) * fps)); });
  return { at, text: d.keys.join('') };
}
