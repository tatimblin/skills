import { random } from 'remotion';

export type Rhythm = {
  /** Mean characters per second (a fluent typist is about 8–12). */
  cps?: number;
  /** How uneven the gaps are, 0–1. */
  jitter?: number;
  /** Extra pause after a space or punctuation, in seconds. */
  wordPause?: number;
  /** Pause before a return ('\n'), in seconds. */
  returnPause?: number;
  seed?: string;
};

/**
 * The frame each character of `text` is typed on, with a human rhythm: uneven gaps, a beat after each word and
 * a pause before return. Deterministic for a given seed. Feed the result to KeyClicks `at`, and to whatever draws
 * the text, so the picture and the sound share one timeline.
 */
export function typingFrames(text: string, startFrame: number, fps: number, rhythm: Rhythm = {}): number[] {
  const { cps = 10, jitter = 0.5, wordPause = 0.06, returnPause = 0.35, seed = 'typing' } = rhythm;
  const out: number[] = [];
  let t = startFrame;
  [...text].forEach((ch, i) => {
    out.push(Math.round(t));
    const next = text[i + 1];
    let gap = (1 / cps) * (1 - jitter / 2 + random(`${seed}-${i}`) * jitter);
    if (ch === ' ' || /[.,;:!?]/.test(ch)) gap += wordPause;
    if (next === '\n') gap += returnPause;
    t += gap * fps;
  });
  return out;
}
