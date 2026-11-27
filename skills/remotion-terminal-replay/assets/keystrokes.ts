/**
 * The keys a take logged, mapped through an edit to output frames, in the form remotion-keyboard-sounds'
 * KeyClicks takes (`at` and `text`): the sound lands on the frame the real key did. Pure: no Remotion imports.
 *
 *   const { at, text } = keystrokes(take, 'main', edit, fps);
 *   <KeyClicks at={at} text={text} pack="sfx/keys/topre-purple-hybrid-pbt" />
 *
 * `warnings` lists keys pressed inside the edit whose moment was cut: check it is empty, like resolveEdit's.
 */
import type { Take } from './capture';
import { outputFrame, type ResolvedEdit } from './edl';

/** tmux key names -> the character KeyClicks picks a key sound by ('\n' return, '\b' backspace). */
export const KEY_CHAR: Record<string, string> = {
  Enter: '\n', BSpace: '\b', Tab: '\t', BTab: '\t', Space: ' ', '⌘V': 'v',
  // Named keys get their own recorded key: KeyClicks maps these glyphs to ArrowUp, Escape, Home, ...
  Up: '↑', Down: '↓', Left: '←', Right: '→', Escape: '⎋', Home: '⇱', End: '⇲', PageUp: '⇞', PageDown: '⇟', DC: '⌦',
};

export type KeystrokeOptions = {
  /** Keys in segments faster than this play no sound (a sped-up stretch would buzz). Default 2. */
  maxRate?: number;
  /** Keys inside model segments play no sound (default true). */
  skipModel?: boolean;
  /** The character for a named key KeyClicks has no sound for (function keys, chords): default 'j'. */
  fallback?: string;
  /** Log each warning with console.warn, as resolveEdit does (default true). */
  warn?: boolean;
};

export type Keystrokes = {
  /** output frame of each key */
  at: number[];
  /** one character per key, for KeyClicks' `text` */
  text: string;
  /** the logged key names, parallel to `at` */
  keys: string[];
  /** Keys inside the edit's span whose moment was cut (a gap between segments, or under a hold): no sound */
  dropped: { session: string; key: string; t: number }[];
  /** One line per run of dropped keys. A key the viewer sees pressed (Enter on an approval) should not be here */
  warnings: string[];
};

const sec = (ms: number) => (ms / 1000).toFixed(2);

/**
 * Logged keys of `session` (or every session, with '*') that survive the edit, as output frames. Keys before the
 * edit's first segment or after its last are trimmed silently; a key inside that span whose moment was cut is
 * reported in `dropped` and `warnings`, so a visible key press never loses its sound without a word.
 */
export function keystrokes(take: Take, session: string, edit: ResolvedEdit, fps: number, opts: KeystrokeOptions = {}): Keystrokes {
  const { maxRate = 2, skipModel = true, fallback = 'j', warn = true } = opts;
  const at: number[] = [];
  const keys: string[] = [];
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
  let text = '';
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
    if (o.rate > maxRate || (skipModel && o.model)) continue;
    const ch = KEY_CHAR[k.key] ?? ([...k.key].length === 1 ? k.key : /^[CM]-.$/.test(k.key) ? k.key.slice(2) : fallback);
    at.push(o.frame);
    keys.push(k.key);
    text += ch;
  }
  flush();
  if (warn) for (const w of warnings) console.warn('[keystrokes] ' + w);
  return { at, text, keys, dropped, warnings };
}
