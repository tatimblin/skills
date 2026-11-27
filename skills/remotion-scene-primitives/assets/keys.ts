/**
 * Typing on the shot clock, pure (no Remotion): the frame each character lands, how many are on screen at a frame,
 * and the same schedule as key strokes for a key-sound track. TypeOn draws from these, so picture and sound share
 * one timeline by construction.
 *
 * Times are on the shot clock (seconds, frame 0 = `lead`, 1 s by default): with `start: 0` and the default lead the
 * line is already a second into typing at the cut. Pass `lead: 0` when the viewer must see the first key.
 */
import { rand } from './path';

/** One key press, as the keyboard-sounds skill's KeyClicks takes it: a W3C KeyboardEvent.code on a frame. */
export type KeyStroke = { frame: number; code: string; key?: string };

/** Characters that are not a letter or digit, by the US-layout key they are typed on. */
const CODES: Readonly<Record<string, string>> = {
  ' ': 'Space', '\n': 'Enter', '\t': 'Tab', '`': 'Backquote', '~': 'Backquote', '-': 'Minus', '_': 'Minus',
  '=': 'Equal', '+': 'Equal', '[': 'BracketLeft', '{': 'BracketLeft', ']': 'BracketRight', '}': 'BracketRight',
  '\\': 'Backslash', '|': 'Backslash', ';': 'Semicolon', ':': 'Semicolon', "'": 'Quote', '"': 'Quote',
  ',': 'Comma', '<': 'Comma', '.': 'Period', '>': 'Period', '/': 'Slash', '?': 'Slash', '!': 'Digit1',
  '@': 'Digit2', '#': 'Digit3', '$': 'Digit4', '%': 'Digit5', '^': 'Digit6', '&': 'Digit7', '*': 'Digit8',
  '(': 'Digit9', ')': 'Digit0',
};

/** The KeyboardEvent.code a character is typed with on a US keyboard, or 'Unidentified'. */
export function codeFor(ch: string): string {
  if (/^[a-z]$/i.test(ch)) return `Key${ch.toUpperCase()}`;
  if (/^[0-9]$/.test(ch)) return `Digit${ch}`;
  return CODES[ch] ?? 'Unidentified';
}

/**
 * The frame (of the Sequence) each character lands, from `start` seconds on the shot clock at `cps` characters per
 * second, with a small seeded jitter so it reads as a person. Frames before 0 were typed before the cut.
 */
export function keyFrames(text: string, start: number, cps: number, fps: number, seed = 'type', lead = 1): number[] {
  const out: number[] = [];
  let t = (start - lead) * fps;
  for (let i = 0; i < text.length; i++) {
    out.push(Math.round(t));
    const pause = text[i] === ' ' ? 1.4 : 1;
    t += (fps / cps) * pause * (0.8 + rand(`${seed}-${i}`) * 0.4);
  }
  return out;
}

/** How many characters of `text` are on screen at `frame`: the ones whose key frame has come. */
export function typedCount(frames: number[], frame: number): number {
  let n = 0;
  while (n < frames.length && frames[n] <= frame) n++;
  return n;
}

/**
 * keyFrames() as key strokes, `{ frame, code, key }`, for the keyboard-sounds skill's
 * `<KeyClicks strokes={...} pack={...} />`: same arguments, same frames, so each click lands on its character.
 * Strokes before frame 0 (typed before the cut) are left out: they have no sound on screen.
 */
export function keyStrokes(text: string, start: number, cps: number, fps: number, seed = 'type', lead = 1): KeyStroke[] {
  return keyFrames(text, start, cps, fps, seed, lead).flatMap((frame, i) => (frame >= 0 ? [{ frame, code: codeFor(text[i]), key: text[i] }] : []));
}
