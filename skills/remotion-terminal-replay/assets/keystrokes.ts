/**
 * The keys a take logged, mapped through an edit to output frames, in the form remotion-keyboard-sounds'
 * KeyClicks takes (`at` and `text`): the sound lands on the frame the real key did. Pure: no Remotion imports.
 *
 *   const { at, text } = keystrokes(take, 'main', edit, fps);
 *   <KeyClicks at={at} text={text} pack="sfx/keys/topre-purple-hybrid-pbt" />
 */
import type { Take } from './capture';
import { outputFrame, type ResolvedEdit } from './edl';

/** tmux key names -> the character KeyClicks picks a key sound by ('\n' return, '\b' backspace). */
export const KEY_CHAR: Record<string, string> = {
  Enter: '\n', BSpace: '\b', Tab: '\t', BTab: '\t', Space: ' ', '⌘V': 'v',
};

export type KeystrokeOptions = {
  /** Keys in segments faster than this play no sound (a sped-up stretch would buzz). Default 2. */
  maxRate?: number;
  /** Keys inside model segments play no sound (default true). */
  skipModel?: boolean;
  /** The character for a named key KeyClicks has no sound for (Escape, arrows): default 'j'. */
  fallback?: string;
};

export type Keystrokes = {
  /** output frame of each key */
  at: number[];
  /** one character per key, for KeyClicks' `text` */
  text: string;
  /** the logged key names, parallel to `at` */
  keys: string[];
};

/** Logged keys of `session` (or every session, with '*') that survive the edit, as output frames. */
export function keystrokes(take: Take, session: string, edit: ResolvedEdit, fps: number, opts: KeystrokeOptions = {}): Keystrokes {
  const { maxRate = 2, skipModel = true, fallback = 'j' } = opts;
  const at: number[] = [];
  const keys: string[] = [];
  let text = '';
  for (const k of take.keys) {
    if (session !== '*' && k.session !== session) continue;
    const o = outputFrame(edit, k.t, fps);
    if (!o || o.rate > maxRate || (skipModel && o.model)) continue;
    const ch = KEY_CHAR[k.key] ?? ([...k.key].length === 1 ? k.key : /^[CM]-.$/.test(k.key) ? k.key.slice(2) : fallback);
    at.push(o.frame);
    keys.push(k.key);
    text += ch;
  }
  return { at, text, keys };
}
