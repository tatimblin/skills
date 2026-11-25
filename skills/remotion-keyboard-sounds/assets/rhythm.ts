/**
 * The human typing model, for synthetic screens in Remotion: the same algorithm as remotion-terminal-replay's
 * scripts/rhythm.mjs (which the recorder uses between real keystrokes), so a drawn prompt types with the rhythm a
 * recorded one has. Seeded and deterministic; no imports.
 *
 * Copies to keep in sync (each plugin installs on its own, so none can import another):
 *   remotion-terminal-replay/assets/rhythm.ts     typed, for replay
 *   remotion-keyboard-sounds/assets/rhythm.ts     byte-identical to it (keyboard-sounds scripts/test/typing.test.mjs checks)
 *   remotion-terminal-replay/scripts/rhythm.mjs   the same algorithm untyped (terminal-replay scripts/test/rhythm.test.mjs checks)
 *
 *   delays(text, opts) -> { keys, gaps, why, total }   gaps[i] = ms before keys[i] (gaps[0] is the lead-in)
 *   frames(text, startFrame, fps, opts) -> { at, text }  the frame of each key, for a screen and for KeyClicks
 */

export type RhythmOptions = {
  /** base characters per second (8–12 reads fluent) */
  cps?: number;
  /** any string or number; the same seed gives the same rhythm (default: the text) */
  seed?: string | number;
  /** how uneven regular gaps are, 0–1 */
  jitter?: number;
  /** scales how often thinking pauses happen; 0 turns them off */
  thinking?: number;
  /** chance per letter of a slip (wrong neighbour, a beat, Backspace, the fix); 0, off, by default */
  typos?: number;
  /** words typed in a burst */
  familiar?: string[];
};

export type Delays = { keys: string[]; gaps: number[]; why: string[][]; total: number };

type Range = readonly [number, number];

export const RANGES = {
  jitter: 0.35,
  first: [2, 3] as Range,
  word: [0.6, 1.2] as Range,
  punct: [0.8, 1.6] as Range,
  burst: [0.5, 0.7] as Range,
  hard: [0.3, 0.6] as Range,
  stumble: [0.1, 0.25] as Range,
  think: [400, 1200] as Range,
  thinkClause: 0.3,
  thinkMid: 0.01,
  last: [1.1, 1.25] as Range,
  lastKeys: 3,
  enter: [300, 600] as Range,
  notice: [180, 350] as Range,
  fix: [0.8, 1.2] as Range,
};

export const BIGRAMS = ['th', 'he', 'er', 'in', 'on', 'an', 're', 'at', 'en', 'nd', 'es', 'st', 'ed', 'or', 'ou'];
export const TRIGRAMS = ['ing', 'the', 'and', 'ion', 'ent', 'her', 'tha'];
export const FAMILIAR = ['the', 'and', 'to', 'of', 'in', 'is', 'it', 'you', 'that', 'for', 'on', 'with', 'ls', 'cd',
  'git', 'echo', 'npm', 'claude', '/room', '/help', '/exit'];
const CLAUSE_WORDS = ['and', 'to', 'so', 'but', 'then', 'or', 'because'];

const ROWS = ['`1234567890-=', 'qwertyuiop[]\\', "asdfghjkl;'", 'zxcvbnm,./'];
const SHIFTED = ['~!@#$%^&*()_+', 'QWERTYUIOP{}|', 'ASDFGHJKL:"', 'ZXCVBNM<>?'];
const OFFSET = [0, 1, 1.3, 1.8];

function position(ch: string): { row: number; col: number } | null {
  for (let r = 0; r < ROWS.length; r++) {
    const i = ROWS[r].indexOf(ch) >= 0 ? ROWS[r].indexOf(ch) : SHIFTED[r].indexOf(ch);
    if (i >= 0) return { row: r, col: i + OFFSET[r] };
  }
  return null;
}

function hash(s: string): number {
  let h = 0x811c9dc5;
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 0x01000193) >>> 0;
  }
  return h >>> 0;
}

function prng(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const isLetter = (ch: string | undefined): boolean => ch !== undefined && /^[a-z]$/i.test(ch);
const isHard = (ch: string): boolean => ch !== ' ' && ch !== '\n' && (/[A-Z0-9]/.test(ch) || /[^a-z]/i.test(ch));

function neighbour(ch: string, r: () => number): string {
  const lower = ch.toLowerCase();
  for (const row of ROWS) {
    const i = row.indexOf(lower);
    if (i < 0) continue;
    const opts = [row[i - 1], row[i + 1]].filter((k): k is string => k !== undefined && isLetter(k));
    const k = opts[Math.floor(r() * opts.length)] ?? lower;
    return ch === lower ? k : k.toUpperCase();
  }
  return ch;
}

function familiarMask(chars: string[], familiar: string[]): boolean[] {
  const mask: boolean[] = new Array(chars.length).fill(false);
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

/** Per-key delays for typing `text` like a person (see the header and scripts/rhythm.mjs). */
export function delays(text: string, opts: RhythmOptions = {}): Delays {
  const cps = opts.cps ?? 9;
  const jitter = opts.jitter ?? RANGES.jitter;
  const thinking = opts.thinking ?? 1;
  const typos = opts.typos ?? 0;
  const familiar = (opts.familiar ?? FAMILIAR).map((w) => w.toLowerCase());
  const r = prng(hash(String(opts.seed ?? text)));
  const u = ([lo, hi]: Range): number => lo + r() * (hi - lo);
  const base = 1000 / cps;
  const chars = [...text];
  const fam = familiarMask(chars, familiar);
  const lineEnd: number[] = new Array(chars.length);
  for (let i = chars.length - 1, end = chars.length; i >= 0; i--) {
    if (chars[i] === '\n') end = i;
    lineEnd[i] = end;
  }
  const keys: string[] = [];
  const gaps: number[] = [];
  const why: string[][] = [];
  const push = (key: string, gap: number, tags: string[]): void => { keys.push(key); gaps.push(Math.round(gap)); why.push(tags); };

  for (let i = 0; i < chars.length; i++) {
    const ch = chars[i];
    const prev: string | undefined = chars[i - 1];
    const prev2: string | undefined = chars[i - 2];
    const tags: string[] = [];
    let g = base * (1 + jitter * (2 * r() - 1));
    if (ch === '\n') {
      push(ch, u(RANGES.enter), ['enter']);
      continue;
    }
    if (i === 0) { g = base * u(RANGES.first); tags.push('first'); }
    else {
      const low = (s: string | undefined): string => (s ?? '').toLowerCase();
      const bi = low(prev) + low(ch);
      const tri = low(prev2) + bi;
      const burst = prev !== ' ' && (BIGRAMS.includes(bi) || TRIGRAMS.includes(tri) || fam[i]);
      if (burst) { g *= u(RANGES.burst); tags.push('burst'); }
      if (prev === ' ' && ch !== ' ') {
        g += base * u(RANGES.word); tags.push('word');
        if (prev2 && /[.,;:!?]/.test(prev2)) { g += base * u(RANGES.punct); tags.push('punct'); }
      }
      if (isHard(ch)) { g += base * u(RANGES.hard); tags.push('hard'); }
      const a = position(low(prev));
      const b = position(low(ch));
      if (isLetter(prev) && isLetter(ch) && a && b && Math.abs(a.col - b.col) >= 6) {
        g += base * u(RANGES.stumble); tags.push('stumble');
      }
      const rest = chars.slice(i).join('').toLowerCase();
      const clause = (prev === ' ' && /[,;]/.test(prev2 ?? '')) ||
        (prev === ' ' && CLAUSE_WORDS.some((w) => rest.startsWith(w) && !/[a-z]/.test(rest[w.length] ?? '')));
      const p = (clause ? RANGES.thinkClause : isLetter(ch) && !burst ? RANGES.thinkMid : 0) * thinking;
      if (r() < p) { g += u(RANGES.think); tags.push('think'); }
      if (lineEnd[i] - i <= RANGES.lastKeys) { g *= u(RANGES.last); tags.push('last'); }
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
 * The frame each key lands on: the first on startFrame, then the gaps. `text` is the key sequence (with '\b'
 * where a typo is fixed), the form KeyClicks' `text` takes; give `at` to both the screen and KeyClicks.
 */
export function frames(text: string, startFrame: number, fps: number, opts: RhythmOptions = {}): { at: number[]; text: string } {
  const d = delays(text, opts);
  const at: number[] = [];
  let ms = 0;
  d.gaps.forEach((g, i) => { if (i > 0) ms += g; at.push(Math.round(startFrame + (ms / 1000) * fps)); });
  return { at, text: d.keys.join('') };
}
