// Vendored from keyboard-sounds/assets/rhythm.ts: do not edit here; scripts/check-vendored.mjs at the repo root keeps them identical.
/**
 * rhythm: one human typing model, shared by the recorder (take.mjs sleeps these gaps between real keystrokes) and
 * the replay (assets/rhythm.ts is the same algorithm, typed, for synthetic screens). Seeded and deterministic: the
 * same text and options always give the same gaps. Node built-ins only; no imports at all. Fitted to the
 * 136M-keystrokes study (Dhakal et al., CHI 2018); factors are relative to m, the median letter→letter gap.
 *
 *   delays(text, opts) -> { keys, gaps, why, total }
 *     keys[i]  the key to press: a character, '\n' for Enter, '\b' for Backspace (typo episodes)
 *     gaps[i]  ms to wait before pressing keys[i] (gaps[0] is the lead-in before the first key)
 *     why[i]   what shaped gaps[i]: first word sentence space capital camel digit(s) symbol(s) punct familiar flag
 *              rare bigram alternate sameHand sameFinger repeat think enter long typo late notice backspace fix slow
 *     total    the sum of gaps, ms
 *   times(text, opts) -> { ...delays, t, dwell, shift }   t[i] ms from the cue, dwell[i] press→release ms
 *   frames(text, startFrame, fps, opts) -> { at, text }   the frame of each key (the first a lead-in after startFrame)
 *   navDelays(keys, opts) -> { keys, gaps, held, dwell, why, total }   named keys in a TUI; held[i] = an OS repeat
 *
 * Options (delays, times, frames):
 *   preset ('fluent')   'considered' m 150 · 'fluent' m 105 · 'fast' m 88: speed, thinking and typos together
 *   m                   the median letter→letter gap in ms (never below 75)
 *   cps                 legacy base rate: m = 1000 / (cps × 0.95); the rate heard is lower
 *   seed (the text)     any string or number
 *   thinking (1)        scales the chance of composition pauses; 0 turns them off
 *   typos (preset)      typo episodes per 100 characters (1 · 0.6 · 0.3); 0 turns them off
 *   familiar            words typed as a learned chunk (FAMILIAR)
 *   drift (0.12)        log-SD of the per-line tempo        correlation (0)  AR(1) of the per-key noise, ≤ 0.3
 *   lead                ms before each line's first key (max(300, 2.5m))
 * navDelays options: seed, preset/m/cps (chords), scan, hold (true), holdFrom (6), overshoot (true), repeatDelay
 * (375), repeatRate (30), fromTyping, read.
 *
 * Keep assets/rhythm.ts in step: this is its body with the types stripped (scripts/test/rhythm.test.mjs checks the
 * two give identical output).
 */

export const PRESETS = {
  considered: { m: 150, thinkClause: 0.35, thinkWord: 0.08, typos: 1, enterLong: 0.01 },
  fluent: { m: 105, thinkClause: 0.2, thinkWord: 0.03, typos: 0.6, enterLong: 0 },
  fast: { m: 88, thinkClause: 0.1, thinkWord: 0.01, typos: 0.3, enterLong: 0 },
};

/** The model's constants: ms, or multiples of m. Tests read these. */
export const RANGES = {
  exGauss: { mu: 0.59, sigma: 0.17, tau: 0.55 },
  floor: 55,
  ceiling: 75,
  /** letter→letter factors are divided by this, so their median gap over English stays m */
  norm: 0.943,
  /** the most a letter→letter pair's factors stack to (same finger on a rare bigram is not 2×) */
  letterMax: 1.6,
  jitter: 0.1,
  drift: 0.12,
  lead: { min: 300, m: 2.5 },
  factor: {
    alternate: 0.93, sameHand: 1.03, sameFinger: 1.45, repeat: 1.2,
    bigram: 0.9, familiar: 0.82, flag: 0.9, rare: 1.4,
    toSpace: 0.92, punctSpace: 1.05, wordStart: 1.28, sentenceStart: 1.85, toPunct: 1.6,
    capital: 2.3, sentenceCapital: 2.6, camel: 1.9, capsRun: 1.1,
    digit: 2.2, digitRun: 1.2, symbol: 2.3, shiftedSymbol: 2.8, symbolRun: 1.1, other: 1.5,
  },
  think: { median: 700, sigma: 0.5, max: 2500 },
  enter: { short: 350, long: 700, longChars: 40, longPause: [1200, 1600], min: 150 },
  typo: {
    kinds: [0.6, 0.15, 0.15, 0.1], // substitution, transposition, omission, doubling
    lag: [0.53, 0.25, 0.11, 0.05, 0.06], // P(k = 0…4 more keys typed before noticing)
    wrong: 0.9, notice: 3.2, noticeSigma: 0.25, backspace: 145, backspaceSigma: 0.15,
    retype: 1.65, retypeSigma: 0.2, slow: 1.13, slowKeys: 3,
  },
  dwell: {
    key: 100, space: 100, enter: 115, backspace: 75, sigma: 0.25, spaceSigma: 0.18, min: 45, max: 250,
    shiftLead: 0.4, shiftAfter: [60, 100],
  },
  chord: 2.3,
  nav: {
    first: [250, 450], fromTyping: [600, 700],
    tap: 150, tapSigma: 0.2, tapFloor: 110, lastTap: 1.3,
    scan: 350, scanSigma: 0.35, read: 0.1, readPause: [600, 900],
    holdFrom: 6, repeatDelay: 375, repeatRate: 30, release: 220, releaseSigma: 0.15, correct: 180,
    enter: [300, 600], escape: [250, 500], escapeRead: [600, 1200],
  },
};

/** The 30 commonest English bigrams (0.9×), and trigrams typed the same way */
export const BIGRAMS = ['th', 'he', 'in', 'er', 'an', 're', 'on', 'at', 'en', 'nd', 'ti', 'es', 'or', 'te', 'of', 'ed',
  'is', 'it', 'al', 'ar', 'st', 'to', 'nt', 'ng', 'se', 'ha', 'as', 'ou', 'io', 'le'];
export const TRIGRAMS = ['ing', 'the', 'and', 'ion', 'ent', 'her', 'tha', 'for', 'ter', 'hat'];
/** The commonest bigrams; a letter pair outside them, in a plain word, is rare (1.4×) */
export const COMMON = [...BIGRAMS, 've', 'co', 'me', 'de', 'hi', 'ri', 'ro', 'ic', 'ne', 'ea', 'ra', 'ce', 'li', 'ch',
  'll', 'be', 'ma', 'si', 'om', 'ur', 'ca', 'el', 'ta', 'la', 'ns', 'di', 'fo', 'ho', 'pe', 'ec', 'pr', 'no', 'ct',
  'us', 'ac', 'ot', 'il', 'tr', 'ly', 'nc', 'et', 'ut', 'ss', 'so', 'rs', 'un', 'lo', 'wa', 'ge', 'ie', 'wh', 'ee',
  'wi', 'em', 'ad', 'ol', 'rt', 'po', 'we', 'na', 'ul', 'ni', 'ts', 'mo', 'ow', 'pa', 'im', 'mi', 'ai', 'sh', 'ir',
  'su', 'id', 'os', 'iv', 'ia', 'am', 'fi', 'ci', 'vi', 'pl', 'ig', 'tu', 'ev', 'ld', 'ry', 'mp', 'fe', 'bl', 'ab',
  'gh', 'ty', 'op', 'wo', 'sa', 'ay', 'ex', 'ke', 'fr', 'oo', 'av', 'ag', 'if', 'ap', 'gr', 'od', 'bo', 'sp', 'rd',
  'do', 'uc', 'bu', 'ei', 'ov', 'by', 'rm', 'ep', 'tt', 'oc', 'fa', 'ef', 'cu', 'rn', 'sc', 'gi', 'da', 'yo', 'cr',
  'cl', 'du', 'ga', 'qu', 'ue', 'ff', 'ba', 'ey', 'ls', 'va', 'um', 'pp', 'ua', 'up', 'lu', 'go', 'ht', 'ru', 'ug',
  'ck', 'ew', 'ys', 'ks', 'ok', 'ms', 'ds', 'rk', 'ny', 'wn', 'ph', 'my'];
/** Words typed as a learned chunk (letters 2..n at 0.82×, never a typo): common English words and shell words */
export const FAMILIAR = ['the', 'be', 'to', 'of', 'and', 'a', 'in', 'that', 'have', 'i', 'it', 'for', 'not', 'on',
  'with', 'he', 'as', 'you', 'do', 'at', 'this', 'but', 'his', 'by', 'from', 'they', 'we', 'say', 'her', 'she', 'or',
  'an', 'will', 'my', 'one', 'all', 'would', 'there', 'their', 'what', 'so', 'up', 'out', 'if', 'about', 'who', 'get',
  'which', 'go', 'me', 'is', 'are', 'was', 'can', 'make', 'new', 'now', 'just', 'like', 'how', 'when', 'then', 'no',
  'ls', 'cd', 'git', 'echo', 'npm', 'npx', 'node', 'cat', 'grep', 'sudo', 'claude', 'run', 'test', 'add', 'commit',
  'push', 'pull', 'status', 'diff', 'log', 'cp', 'mv', 'rm', 'mkdir', 'src', 'lib', 'bin', 'docs', 'main', 'index',
  'home', 'usr', 'tmp', 'dev', 'build', 'install', 'help', 'exit', '/room', '/help', '/exit', '/clear'];
/** Flags typed from muscle memory (0.9×, never a typo); any other flag is a rare token */
export const FLAGS = ['-a', '-l', '-la', '-al', '-m', '-rf', '-r', '-f', '-p', '-n', '-v', '-h', '-i', '-e', '-c', '-d',
  '-g', '-u', '-s', '-am', '-b', '--help', '--version', '--force', '--all', '--save-dev', '--global', '--dry-run'];
const CLAUSE_WORDS = ['and', 'to', 'so', 'but', 'then', 'or', 'because', 'which', 'when', 'if'];
const FUNCTION_WORDS = ['the', 'a', 'an', 'to', 'of', 'in', 'on', 'for', 'with', 'and', 'or', 'but', 'is', 'it',
  'that', 'this', 'my', 'your', 'our', 'its', 'at', 'by', 'from', 'as', 'be', 'are', 'was', 'some', 'all', 'any'];
const CONSEQUENTIAL = /(^|\s)(rm|push|deploy|publish|drop|delete|reset|sudo|kill|shutdown|merge)(\s|$)|--force|--hard/;

// QWERTY, unshifted and shifted, one string per row; a key's column is its index plus the row's stagger
const ROWS = ['`1234567890-=', 'qwertyuiop[]\\', "asdfghjkl;'", 'zxcvbnm,./'];
const SHIFTED = ['~!@#$%^&*()_+', 'QWERTYUIOP{}|', 'ASDFGHJKL:"', 'ZXCVBNM<>?'];
const OFFSET = [0, 1.5, 1.75, 2.25];
const UNSHIFTED_SYM = "`-=[]\\;',./";
const SHIFTED_SYM = '~!@#$%^&*()_+{}|:"<>?';
/** Touch-typing fingers 0–7, left pinky to right pinky (0–3 the left hand), as in the study's analysis */
const FINGER_KEYS = ['qaz1`', 'wsx2', 'edc3', 'rfvtgb45', 'yhnujm67', 'ik,8', 'ol.9', "p;/0-'[]="];

function finger(ch) {
  const c = ch.toLowerCase();
  for (let f = 0; f < FINGER_KEYS.length; f++) if (FINGER_KEYS[f].includes(c)) return f;
  return -1;
}

function position(ch) {
  for (let r = 0; r < ROWS.length; r++) {
    const i = ROWS[r].indexOf(ch) >= 0 ? ROWS[r].indexOf(ch) : SHIFTED[r].indexOf(ch);
    if (i >= 0) return { row: r, col: i + OFFSET[r] };
  }
  return null;
}

function hash(s) {
  let h = 0x811c9dc5;
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 0x01000193) >>> 0;
  }
  return h >>> 0;
}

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

/** Draws from one seeded stream: uniform, standard normal (Box–Muller), unit-median ex-Gaussian, ±10% jitter. */
function sampler(r) {
  const normal = () => Math.sqrt(-2 * Math.log(1 - r())) * Math.cos(2 * Math.PI * r());
  const { mu, sigma, tau } = RANGES.exGauss;
  return {
    r,
    u: ([lo, hi]) => lo + r() * (hi - lo),
    normal,
    exGauss: () => mu + sigma * normal() + tau * -Math.log(1 - r()),
    logn: (median, s) => median * Math.exp(s * normal()),
    jit: () => 1 + RANGES.jitter * (2 * r() - 1),
  };
}

/** The class of a key: lower, upper, digit, space, sym (unshifted), ssym (shifted), enter, other, none. */
function cls(ch) {
  if (ch === undefined) return 'none';
  if (/^[a-z]$/.test(ch)) return 'lower';
  if (/^[A-Z]$/.test(ch)) return 'upper';
  if (/^[0-9]$/.test(ch)) return 'digit';
  if (ch === ' ') return 'space';
  if (ch === '\n') return 'enter';
  if (UNSHIFTED_SYM.includes(ch)) return 'sym';
  if (SHIFTED_SYM.includes(ch)) return 'ssym';
  return 'other';
}
const isLetter = (ch) => ch !== undefined && /^[a-z]$/i.test(ch);
const needsShift = (ch) => /^[A-Z]$/.test(ch) || (ch.length === 1 && SHIFTED_SYM.includes(ch));

/** The key a slip lands on: a letter next to `ch` on its row, or touching it on the row above or below. */
function neighbour(ch, r) {
  const lower = ch.toLowerCase();
  const p = position(lower);
  if (!p) return ch;
  const opts = [];
  for (let row = Math.max(0, p.row - 1); row <= Math.min(ROWS.length - 1, p.row + 1); row++) {
    for (let i = 0; i < ROWS[row].length; i++) {
      const k = ROWS[row][i];
      const d = Math.abs(i + OFFSET[row] - p.col);
      if (k !== lower && isLetter(k) && (row === p.row ? d <= 1 : d <= 0.8)) opts.push(k);
    }
  }
  const k = opts[Math.floor(r() * opts.length)] ?? lower;
  return ch === lower ? k : k.toUpperCase();
}

/** How each character's token is typed: a familiar chunk, a muscle-memory flag, a rare token, or a plain word. */
function tokenKinds(chars, familiar) {
  const kind = new Array(chars.length).fill(null);
  for (let i = 0; i < chars.length;) {
    if (/\s/.test(chars[i])) { i++; continue; }
    let j = i;
    while (j < chars.length && !/\s/.test(chars[j])) j++;
    const tok = chars.slice(i, j).join('').toLowerCase();
    const lead = (/^["'(`]+/.exec(tok) ?? [''])[0].length;
    const core = tok.slice(lead).replace(/[.,;:!?)"'`]+$/, '');
    let whole = null;
    if (familiar.includes(core)) whole = 'familiar';
    else if (FLAGS.includes(core)) whole = 'flag';
    else if (/^-/.test(core)) whole = 'rare';
    else if (!/[\/._~]/.test(core)) whole = /\d/.test(core) || (core.length >= 4 && !/[aeiouy]/.test(core)) ? 'rare' : 'word';
    if (whole !== null) {
      for (let x = i; x < j; x++) kind[x] = whole;
    } else {
      // a path or file name: each segment on its own; one not typed a hundred times before is rare
      let x = i;
      while (x < j) {
        let y = x;
        while (y < j && !/[\/._~\-]/.test(chars[y])) y++;
        const seg = chars.slice(x, y).join('').toLowerCase();
        const k = familiar.includes(seg) ? 'familiar' : 'rare';
        for (let z = x; z < y; z++) kind[z] = k;
        if (y < j) kind[y] = 'rare';
        x = y + 1;
      }
    }
    i = j;
  }
  return kind;
}

function settings(opts) {
  const p = PRESETS[opts.preset ?? 'fluent'];
  if (!p) throw new Error(`rhythm: unknown preset "${opts.preset}" (considered, fluent, fast)`);
  const m = opts.m ?? (opts.cps ? 1000 / (opts.cps * 0.95) : p.m);
  return { ...p, m: Math.max(RANGES.ceiling, m), typos: opts.typos ?? p.typos };
}

/** The settings options resolve to: the preset's, with m (floored at the 75 ms ceiling) and typos applied. */
export function resolve(opts = {}) {
  return settings(opts);
}

/** The context factor for typing `c` after `p` (and `p2` before that), with the tags that explain it. */
function context(p2, p, c, kind, jit) {
  const F = RANGES.factor;
  const P = cls(p);
  const C = cls(c);
  const tags = [];
  let f = 1;
  const use = (tag, x) => {
    f *= x * jit();
    tags.push(tag);
  };
  const letters = (k) => k === 'lower' || k === 'upper';
  if (C === 'space') {
    if (letters(P)) use('space', F.toSpace);
    else if (p !== undefined && /[.,;:!?]/.test(p)) use('space', F.punctSpace);
  } else if (P === 'space' || p === '\t') {
    const sentence = p2 !== undefined && /[.,;:!?]/.test(p2);
    if (C === 'lower') use(sentence ? 'sentence' : 'word', sentence ? F.sentenceStart : F.wordStart);
    else if (C === 'upper') use('capital', sentence ? F.sentenceCapital : F.capital);
    else if (C === 'digit') use('digit', F.digit);
    else if (C === 'sym') use('symbol', F.symbol);
    else if (C === 'ssym') use('symbol', F.shiftedSymbol);
    else use('other', F.other);
  } else if (letters(C)) {
    if (letters(P)) {
      if (C === 'upper' && P === 'lower') use('camel', F.camel);
      else {
        const lp = (p).toLowerCase();
        const lc = c.toLowerCase();
        const bi = lp + lc;
        const tri = (p2 ?? '').toLowerCase() + bi;
        if (kind === 'familiar') use('familiar', F.familiar);
        else if (kind === 'flag') use('flag', F.flag);
        else if (kind === 'rare') use('rare', F.rare);
        else if (BIGRAMS.includes(bi) || TRIGRAMS.includes(tri)) use('bigram', F.bigram);
        else if (!COMMON.includes(bi)) use('rare', F.rare);
        if (kind !== 'familiar') {
          const a = finger(lp);
          const b = finger(lc);
          if (lp === lc) use('repeat', F.repeat);
          else if (a === b) use('sameFinger', F.sameFinger);
          else if ((a < 4) === (b < 4)) use('sameHand', F.sameHand);
          else use('alternate', F.alternate);
        }
        if (C === 'upper' && P === 'upper') use('caps', F.capsRun);
        f = Math.min(f, RANGES.letterMax) / RANGES.norm;
      }
    } else if (P === 'digit') use('digit', F.digit);
    else if (P === 'sym' || P === 'ssym') use('symbol', F.symbol);
    else use('other', F.other);
  } else if (C === 'digit') {
    if (P === 'digit') use('digits', F.digitRun);
    else use('digit', F.digit);
  } else if (C === 'sym' || C === 'ssym') {
    if ((c === '.' || c === ',') && (letters(P) || P === 'digit')) use('punct', F.toPunct);
    else if (P === C) use('symbols', F.symbolRun);
    else use('symbol', C === 'sym' ? F.symbol : F.shiftedSymbol);
  } else use('other', F.other);
  return { f, tags };
}

/** Per-key delays for typing `text` like a person (see the header and scripts/rhythm.mjs). */
export function delays(text, opts = {}) {
  const S = settings(opts);
  const m = S.m;
  const thinking = opts.thinking ?? 1;
  const rate = Math.max(0, S.typos);
  const driftSd = opts.drift ?? RANGES.drift;
  const rho = Math.min(0.9, Math.max(0, opts.correlation ?? 0));
  const familiar = (opts.familiar ?? FAMILIAR).map((w) => w.toLowerCase());
  const s = sampler(prng(hash(String(opts.seed ?? text))));
  const T = RANGES.typo;
  const chars = [...text];
  const n = chars.length;
  const kind = tokenKinds(chars, familiar);
  const keys = [];
  const gaps = [];
  const why = [];
  const push = (key, gap, tags) => {
    keys.push(key);
    gaps.push(Math.round(gap));
    why.push(tags);
  };

  // the end of each character's word (the next whitespace): a slip is noticed before the space
  const wordEnd = new Array(n);
  for (let i = n - 1, end = n; i >= 0; i--) {
    if (/\s/.test(chars[i])) end = i;
    wordEnd[i] = end;
  }
  // where slips happen: letters outside familiar words and flags, twice as likely at a rare bigram or a
  // same-finger pair; scaled so the text gets `rate` episodes per 100 characters
  const weight = chars.map((ch, i) => {
    if (!isLetter(ch) || i === 0 || kind[i] === 'familiar' || kind[i] === 'flag' || chars[i - 1] === '\n') return 0;
    const p = chars[i - 1];
    if (!isLetter(p)) return 1;
    return kind[i] === 'rare' || !COMMON.includes((p + ch).toLowerCase()) || finger(p) === finger(ch) ? 2 : 1;
  });
  const wsum = weight.reduce((a, b) => a + b, 0);
  const pTypo = weight.map((w) => (wsum > 0 ? Math.min(0.5, ((rate / 100) * n * w) / wsum) : 0));

  let tempo = Math.exp(driftSd * s.normal());
  let z = 0;
  const noise = () => {
    if (rho <= 0) return 1;
    z = rho * z + Math.sqrt(1 - rho * rho) * s.normal();
    return Math.exp(0.1 * z);
  };
  const lead = () => opts.lead ?? Math.max(RANGES.lead.min, RANGES.lead.m * m * tempo * s.jit());
  const gapFor = (p2, p, c, k) => {
    const ctx = context(p2, p, c, k, s.jit);
    return { g: Math.max(RANGES.floor, m * s.exGauss() * tempo * noise() * ctx.f), tags: ctx.tags };
  };

  let fix = false;
  let slow = 0;
  let noTypo = -1;
  let lineStart = 0;
  for (let i = 0; i < n; i++) {
    const ch = chars[i];
    const prev = chars[i - 1];
    const prev2 = chars[i - 2];
    if (ch === '\n') {
      // Enter: a glance before committing, longer after a long or consequential line
      const line = chars.slice(lineStart, i).join('');
      const E = RANGES.enter;
      const long = line.length > E.longChars || CONSEQUENTIAL.test(line);
      let g = Math.max(E.min, (long ? E.long : E.short) * s.exGauss());
      const tags = long ? ['enter', 'long'] : ['enter'];
      if (S.enterLong > 0 && s.r() < S.enterLong * thinking) {
        g = s.u(E.longPause);
        tags.push('think');
      }
      push(ch, g, tags);
      tempo = Math.exp(driftSd * s.normal());
      lineStart = i + 1;
      slow = 0;
      fix = false;
      continue;
    }
    let g;
    let tags;
    if (i === 0 || prev === '\n') {
      g = lead();
      tags = ['first'];
    } else if (fix) {
      g = Math.max(RANGES.floor, T.retype * m * tempo * Math.exp(T.retypeSigma * s.normal()));
      tags = ['fix'];
      fix = false;
      slow = T.slowKeys;
    } else {
      ({ g, tags } = gapFor(prev2, prev, ch, kind[i]));
      if (slow > 0) {
        g *= T.slow;
        tags.push('slow');
        slow--;
      }
      // composition pauses at word starts: likelier at a clause start, rarer before a content word
      if (prev === ' ' && ch !== ' ' && thinking > 0) {
        const word = chars.slice(i, wordEnd[i]).join('').toLowerCase().replace(/[^a-z]+$/, '');
        let w0 = i - 1;
        while (w0 > 0 && !/\s/.test(chars[w0 - 1])) w0--;
        const before = chars.slice(w0, i - 1).join('').toLowerCase().replace(/[^a-z]+$/, '');
        const clause = (prev2 !== undefined && /[,;.:!?]/.test(prev2)) || CLAUSE_WORDS.includes(word);
        const content = FUNCTION_WORDS.includes(before) && !FUNCTION_WORDS.includes(word);
        const p = (clause ? S.thinkClause : content ? S.thinkWord : 0) * thinking;
        if (p > 0 && s.r() < p) {
          g += Math.min(RANGES.think.max, s.logn(RANGES.think.median, RANGES.think.sigma));
          tags.push('think');
        }
      }
    }

    if (rate > 0 && i > noTypo && pTypo[i] > 0 && s.r() < pTypo[i]) {
      // a typo episode: the slip, k more keys of the same word, a noticing pause, Backspaces, then the fix
      const end = wordEnd[i];
      const x = s.r();
      const K = T.kinds;
      let type = x < K[0] ? 'substitution' : x < K[0] + K[1] ? 'transposition' : x < K[0] + K[1] + K[2] ? 'omission' : 'doubling';
      const next = chars[i + 1];
      if (type === 'transposition' && !(i + 1 < end && isLetter(next) && (finger(ch) < 4) !== (finger(next) < 4))) type = 'substitution';
      if (type === 'omission' && !(i + 1 < end)) type = 'substitution';
      const y = s.r();
      let lag = 0;
      let acc = T.lag[0];
      while (lag < T.lag.length - 1 && y >= acc) {
        lag++;
        acc += T.lag[lag];
      }
      let typed;
      let from = i; // the first wrong position, where retyping starts
      if (type === 'substitution') {
        typed = [neighbour(ch, s.r), ...chars.slice(i + 1, i + 1 + Math.min(lag, end - i - 1))];
      } else if (type === 'transposition') {
        typed = [next, ch, ...chars.slice(i + 2, i + 2 + Math.min(lag, end - i - 2))];
      } else if (type === 'omission') {
        typed = chars.slice(i + 1, i + 2 + Math.min(lag, end - i - 2));
      } else {
        push(ch, g, tags);
        typed = [ch, ...chars.slice(i + 1, i + 1 + Math.min(lag, end - i - 1))];
        from = i + 1;
      }
      let q2 = from === i ? prev2 : prev;
      let q = from === i ? prev : ch;
      typed.forEach((key, j) => {
        if (j === 0 && from === i) push(key, Math.max(RANGES.floor, g * T.wrong), [...tags, 'typo', type]);
        else {
          const late = gapFor(q2, q, key, kind[Math.min(from + j, n - 1)]);
          if (j === 0) push(key, Math.max(RANGES.floor, late.g * T.wrong), [...late.tags, 'typo', type]);
          else push(key, late.g, [...late.tags, 'late']);
        }
        q2 = q;
        q = key;
      });
      typed.forEach((_, j) => {
        if (j === 0) push('\b', Math.max(RANGES.floor, T.notice * m * tempo * Math.exp(T.noticeSigma * s.normal())), ['notice']);
        else push('\b', Math.max(RANGES.floor, T.backspace * Math.exp(T.backspaceSigma * s.normal())), ['backspace']);
      });
      fix = true;
      noTypo = end;
      i = from - 1;
      continue;
    }
    push(ch, g, tags);
  }
  return { keys, gaps, why, total: gaps.reduce((a, b) => a + b, 0) };
}

/**
 * delays() as times, for audio at ms precision: t[i] is each press in ms from the cue (t[0] is the lead-in),
 * dwell[i] each key's press→release ms (it may outlast the next press: rollover is normal), and shift[i] the Shift
 * press a capital or shifted symbol rides on, { down, up } in ms; one Shift spans a run, given on its first key.
 */
export function times(text, opts = {}) {
  const d = delays(text, opts);
  const { m } = settings(opts);
  const s = sampler(prng(hash(`${String(opts.seed ?? text)}/dwell`)));
  const D = RANGES.dwell;
  const t = [];
  let ms = 0;
  for (const g of d.gaps) {
    ms += g;
    t.push(ms);
  }
  const dwell = d.keys.map((k) => {
    const median = k === '\b' ? D.backspace : k === '\n' ? D.enter : k === ' ' ? D.space : D.key;
    const v = median * Math.exp((k === ' ' ? D.spaceSigma : D.sigma) * s.normal());
    return Math.round(Math.min(D.max, Math.max(D.min, v)));
  });
  const shift = [];
  let run = null;
  d.keys.forEach((k, i) => {
    if (!needsShift(k)) {
      run = null;
      shift.push(null);
      return;
    }
    const up = t[i] + Math.round(s.u(D.shiftAfter));
    if (run) {
      run.up = Math.max(run.up, up);
      shift.push(null);
      return;
    }
    const after = i > 0 ? t[i - 1] + 10 : 0;
    const down = Math.round(Math.min(t[i] - 10, Math.max(after, t[i] - D.shiftLead * m * Math.exp(D.sigma * s.normal()))));
    run = { down: Math.max(0, down), up };
    shift.push(run);
  });
  return { ...d, t, dwell, shift };
}

/**
 * The frame each key lands on: the first a lead-in after startFrame (max(300 ms, 2.5m), or opts.lead), then the
 * gaps. `text` is the key sequence (with '\b' where a typo is fixed); pair at[i] with codeForChar(text[i]) for key
 * strokes. Frames round to the frame grid; place sound from times() for ms precision.
 */
export function frames(text, startFrame, fps, opts = {}) {
  const d = delays(text, opts);
  const at = [];
  let ms = 0;
  for (const g of d.gaps) {
    ms += g;
    at.push(Math.round(startFrame + (ms / 1000) * fps));
  }
  return { at, text: d.keys.join('') };
}

const OPPOSITE = {
  Up: 'Down', Down: 'Up', Left: 'Right', Right: 'Left',
  ArrowUp: 'ArrowDown', ArrowDown: 'ArrowUp', ArrowLeft: 'ArrowRight', ArrowRight: 'ArrowLeft',
};
const isArrow = (k) => Object.prototype.hasOwnProperty.call(OPPOSITE, k);
const isEnter = (k) => k === 'Enter' || k === '\n' || k === 'Return';
const isEscape = (k) => k === 'Escape' || k === 'Esc';
const isChord = (k) => /^(?:[CMS]-)+./.test(k) || /^(?:Ctrl|Control|Alt|Meta)\+/.test(k);

/**
 * Gaps for navigating a TUI with named keys ('Down' or 'ArrowDown', 'Enter', 'Escape', 'C-c', …): taps to a near
 * target at a ~150 ms median (110 ms floor), the last tap slower; scanning at ~350 ms; a run of holdFrom or more of
 * one arrow as one held press (the OS repeat delay, then 30/s, released ~220 ms after the target row, overshooting,
 * then corrective taps back); a verify pause before Enter, a dismiss pause before Escape, chords at 2.3m.
 * `keys` is every event to send, repeats included; held[i] marks the repeats; dwell[i] is each real press's
 * press→release ms (the whole hold for a held press, 0 for a repeat), so a hold sounds one press and one release.
 */
export function navDelays(keyList, opts = {}) {
  const N = RANGES.nav;
  const D = RANGES.dwell;
  const { m } = settings(opts);
  const s = sampler(prng(hash(String(opts.seed ?? keyList.join(' ')))));
  const holdFrom = Math.max(2, opts.holdFrom ?? N.holdFrom);
  const interval = 1000 / (opts.repeatRate ?? N.repeatRate);
  const repeatDelay = opts.repeatDelay ?? N.repeatDelay;
  const keys = [];
  const gaps = [];
  const held = [];
  const dwell = [];
  const why = [];
  const push = (k, gap, tags, repeat, dw) => {
    keys.push(k);
    gaps.push(Math.round(gap));
    held.push(repeat);
    dwell.push(Math.round(dw));
    why.push(tags);
  };
  const tapDwell = (k) =>
    Math.min(D.max, Math.max(D.min, (isEnter(k) ? D.enter : D.key) * Math.exp(D.sigma * s.normal())));
  const tap = (median) => Math.max(N.tapFloor, s.logn(median, N.tapSigma));
  for (let i = 0; i < keyList.length;) {
    const k = keyList[i];
    let j = i;
    while (j < keyList.length && keyList[j] === k) j++;
    const run = j - i;
    const first = keys.length === 0;
    const start = () => s.u(opts.fromTyping ? N.fromTyping : N.first);
    if (isArrow(k) && opts.hold !== false && !opts.scan && run >= holdFrom) {
      // one press, held: the OS repeats it, and the release comes a reaction time after the target row
      const g0 = first ? start() : tap(N.tap);
      const rt = opts.overshoot === false ? Math.min(interval / 2, 20) : s.logn(N.release, N.releaseSigma);
      const over = opts.overshoot === false ? 0 : Math.floor(rt / interval);
      const reach = repeatDelay + (run - 2) * interval; // ms from the press to the target row's event
      const holdMs = reach + rt;
      push(k, g0, first ? ['first', 'hold'] : ['hold'], false, holdMs);
      for (let x = 1; x < run + over; x++) push(k, x === 1 ? repeatDelay : interval, ['repeat'], true, 0);
      for (let x = 0; x < over; x++) {
        const g = (x === 0 ? rt - over * interval : 0) + tap(N.correct);
        push(OPPOSITE[k], g, ['correct'], false, tapDwell(k));
      }
      i = j;
      continue;
    }
    for (let x = 0; x < run; x++) {
      const tags = [];
      let g;
      if (first && x === 0) {
        g = start();
        tags.push('first');
      } else if (isEnter(k)) {
        g = x === 0 ? s.u(N.enter) : tap(N.tap);
        tags.push('enter');
      } else if (isEscape(k)) {
        g = s.u(opts.read ? N.escapeRead : N.escape);
        tags.push('escape');
      } else if (isChord(k)) {
        g = Math.max(RANGES.floor, RANGES.chord * m * Math.exp(0.2 * s.normal()));
        tags.push('chord');
      } else if (opts.scan) {
        g = s.r() < N.read ? s.u(N.readPause) : Math.max(N.tapFloor, s.logn(N.scan, N.scanSigma));
        tags.push('scan');
      } else {
        g = tap(N.tap);
        tags.push('tap');
        if (x === run - 1 && run > 1) {
          g *= N.lastTap;
          tags.push('last');
        }
      }
      push(k, g, tags, false, tapDwell(k));
    }
    i = j;
  }
  return { keys, gaps, held, dwell, why, total: gaps.reduce((a, b) => a + b, 0) };
}

// ---- CLI (not part of the model): preview a rhythm. Kept to the end so the model above stays a plain copy.
const HELP = `rhythm: the human typing model take.mjs types with. Mostly a library (import { delays, times, navDelays }).

Usage:
  node rhythm.mjs "text" [--preset fluent] [--m MS] [--cps N] [--seed S] [--typos 0.6] [--thinking 1] [--fps 30] [--times]
      prints {"keys","gaps","why","total"} as JSON, plus "at" (frames from 0) with --fps, "t" and "dwell" with --times
  node rhythm.mjs --nav "Down Down Down Enter" [--seed S] [--scan]
      prints navDelays: {"keys","gaps","held","dwell","why","total"}
  node rhythm.mjs --help

Presets: considered (m 150 ms), fluent (m 105, the default), fast (m 88); m is the median letter-to-letter gap.
Exit codes: 0 printed; 2 usage.
`;
if (typeof process !== 'undefined' && process.argv[1] && import.meta.url === new URL(`file://${process.argv[1]}`).href) {
  const args = process.argv.slice(2);
  if (args.includes('--help') || args.includes('-h')) {
    process.stdout.write(HELP);
    process.exit(0);
  }
  const o = {};
  const rest = [];
  const FLAGS_ONLY = ['times', 'scan'];
  for (let i = 0; i < args.length; i++) {
    if (args[i].startsWith('--')) {
      const k = args[i].slice(2);
      o[k] = FLAGS_ONLY.includes(k) ? true : args[++i];
    } else rest.push(args[i]);
  }
  const num = (k) => (o[k] == null ? undefined : Number(o[k]));
  const clean = (x) => { for (const k of Object.keys(x)) if (x[k] === undefined) delete x[k]; return x; };
  if (o.nav !== undefined) {
    if (rest.length || typeof o.nav !== 'string') {
      process.stderr.write(HELP);
      process.exit(2);
    }
    const out = navDelays(o.nav.split(/\s+/).filter(Boolean), clean({ seed: o.seed, scan: o.scan, preset: o.preset }));
    process.stdout.write(JSON.stringify(out) + '\n');
    process.exit(0);
  }
  if (rest.length !== 1 || (o.preset !== undefined && !Object.prototype.hasOwnProperty.call(PRESETS, o.preset))) {
    process.stderr.write(HELP);
    process.exit(2);
  }
  const text = rest[0].replace(/\\n/g, '\n');
  const opts = clean({ preset: o.preset, m: num('m'), cps: num('cps'), seed: o.seed, typos: num('typos'), thinking: num('thinking') });
  const out = o.times ? times(text, opts) : delays(text, opts);
  if (o.fps) out.at = frames(text, 0, Number(o.fps), opts).at;
  process.stdout.write(JSON.stringify(out) + '\n');
}
