/**
 * The keys a take logged, mapped through an edit to output frames, as `KeyStroke`s: plain data any key-sound
 * renderer can play (keyboard-sounds' `KeyClicks` takes them as `strokes`). Each stroke names the physical key as a
 * W3C KeyboardEvent.code, so the sound is the key that was really pressed, on the frame it was pressed. Pure: no
 * Remotion imports, no imports from other skills.
 *
 *   const { strokes, warnings } = keystrokes(take, 'main', edit, fps);
 *   <KeyClicks strokes={strokes} pack="sfx/keys/topre-purple-hybrid-pbt" />
 *
 * `warnings` lists keys pressed inside the edit whose moment was cut: check it is empty, like resolveEdit's.
 */
import type { Take } from './capture';
import { outputFrame, type ResolvedEdit } from './edl';

// <KeyStroke>
/** One key press. `code` is a W3C KeyboardEvent.code ('KeyA', 'Digit1', 'Space', 'Enter', 'Backspace', 'Tab', 'ArrowUp', 'Escape', 'Home', 'End', 'PageUp', 'PageDown', 'Delete', ...) or 'Unidentified'. `key` is the original name, for debugging. Give `frame` (with an fps) or `t` (seconds). `hold` is how long the key stayed down, press to release, in milliseconds (a held arrow's whole hold); without it the player picks a dwell. */
export type KeyStroke = { frame?: number; t?: number; code: string; key?: string; hold?: number };
// </KeyStroke>

/** Single characters that are not a letter or digit, by the US-layout key that types them (shifted symbols share it). */
const CHAR_CODE: Readonly<Record<string, string>> = {
  ' ': 'Space', '\n': 'Enter', '\r': 'Enter', '\t': 'Tab', '\b': 'Backspace',
  '`': 'Backquote', '~': 'Backquote', '-': 'Minus', '_': 'Minus', '=': 'Equal', '+': 'Equal',
  '[': 'BracketLeft', '{': 'BracketLeft', ']': 'BracketRight', '}': 'BracketRight', '\\': 'Backslash', '|': 'Backslash',
  ';': 'Semicolon', ':': 'Semicolon', "'": 'Quote', '"': 'Quote', ',': 'Comma', '<': 'Comma', '.': 'Period',
  '>': 'Period', '/': 'Slash', '?': 'Slash',
  '!': 'Digit1', '@': 'Digit2', '#': 'Digit3', '$': 'Digit4', '%': 'Digit5', '^': 'Digit6', '&': 'Digit7',
  '*': 'Digit8', '(': 'Digit9', ')': 'Digit0',
};

/** tmux key names (as take.mjs logs them) -> W3C KeyboardEvent.code. A paste is logged as one '⌘V'. */
export const TMUX_CODE: Readonly<Record<string, string>> = {
  Enter: 'Enter', BSpace: 'Backspace', Tab: 'Tab', BTab: 'Tab', Space: 'Space', Escape: 'Escape',
  Up: 'ArrowUp', Down: 'ArrowDown', Left: 'ArrowLeft', Right: 'ArrowRight',
  Home: 'Home', End: 'End', PageUp: 'PageUp', PageDown: 'PageDown', PPage: 'PageUp', NPage: 'PageDown',
  DC: 'Delete', IC: 'Insert', '⌘V': 'KeyV',
  ...Object.fromEntries(Array.from({ length: 12 }, (_, i) => [`F${i + 1}`, `F${i + 1}`])),
};

/**
 * The KeyboardEvent.code of a logged key: a single character by the US layout ('a' and 'A' -> 'KeyA', '7' ->
 * 'Digit7', '?' -> 'Slash'), a tmux name through TMUX_CODE ('BSpace' -> 'Backspace', 'Up' -> 'ArrowUp'), a chord
 * ('C-c', 'M-x', 'C-M-Up') by its last key, and anything else 'Unidentified'.
 */
export function codeForKey(key: string): string {
  if (Object.prototype.hasOwnProperty.call(TMUX_CODE, key)) return TMUX_CODE[key];
  if ([...key].length === 1) {
    if (/^[a-z]$/i.test(key)) return `Key${key.toUpperCase()}`;
    if (/^[0-9]$/.test(key)) return `Digit${key}`;
    return CHAR_CODE[key] ?? 'Unidentified';
  }
  const chord = /^(?:[CMS]-)+(.+)$/.exec(key);
  return chord ? codeForKey(chord[1]) : 'Unidentified';
}

export type KeystrokeOptions = {
  /** Keys in segments faster than this play no sound (a sped-up stretch would buzz). Default 2. */
  maxRate?: number;
  /** Keys inside model segments play no sound (default true). */
  skipModel?: boolean;
  /** Log each warning with console.warn, as resolveEdit does (default true). */
  warn?: boolean;
};

export type Keystrokes = {
  /** One per key that plays, in order: `frame` is its output frame, `code` its KeyboardEvent.code, `key` the tmux name, `hold` the press→release ms a take.nav() hold logged (its OS repeats play nothing). */
  strokes: KeyStroke[];
  /** Keys inside the edit's span whose moment was cut (a gap between segments, or under a hold): no sound */
  dropped: { session: string; key: string; t: number }[];
  /** One line per run of dropped keys. A key the viewer sees pressed (Enter on an approval) should not be here */
  warnings: string[];
};

const sec = (ms: number) => (ms / 1000).toFixed(2);

/**
 * Logged keys of `session` (or every session, with '*') that survive the edit, as KeyStrokes on output frames. Keys
 * before the edit's first segment or after its last are trimmed silently; a key inside that span whose moment was
 * cut is reported in `dropped` and `warnings`, so a visible key press never loses its sound without a word.
 */
export function keystrokes(take: Take, session: string, edit: ResolvedEdit, fps: number, opts: KeystrokeOptions = {}): Keystrokes {
  const { maxRate = 2, skipModel = true, warn = true } = opts;
  const strokes: KeyStroke[] = [];
  const dropped: Keystrokes['dropped'] = [];
  const warnings: string[] = [];
  const span = edit.segments.length
    ? [Math.min(...edit.segments.map((s) => s.srcStart)), Math.max(...edit.segments.map((s) => s.srcEnd))]
    : [0, -1];
  let run: Keystrokes['dropped'] = [];
  const flush = () => {
    if (!run.length) return;
    const a = run[0].t, b = run[run.length - 1].t;
    const who = [...new Set(run.map((k) => k.session))].join(', ');
    warnings.push(`${run.length} key${run.length > 1 ? 's' : ''} of ${who} at ${sec(a)}${b > a ? '–' + sec(b) : ''} s ` +
      `(${run.map((k) => k.key).join(' ')}) ${run.length > 1 ? 'fall' : 'falls'} in cut time: no sound; move a segment edge to keep ${run.length > 1 ? 'them' : 'it'}`);
    run = [];
  };
  for (const k of take.keys) {
    if (session !== '*' && k.session !== session) continue;
    const o = outputFrame(edit, k.t, fps);
    if (!o) {
      if (k.t >= span[0] && k.t < span[1]) {
        const d = { session: k.session, key: k.key, t: k.t };
        dropped.push(d);
        run.push(d);
      }
      continue;
    }
    flush();
    if (o.rate > maxRate || (skipModel && o.model) || k.repeat) continue;
    const stroke: KeyStroke = { frame: o.frame, code: codeForKey(k.key), key: k.key };
    if (typeof k.hold === 'number') stroke.hold = Math.round(k.hold / o.rate);
    strokes.push(stroke);
  }
  flush();
  if (warn) for (const w of warnings) console.warn('[keystrokes] ' + w);
  return { strokes, dropped, warnings };
}
