import { delays, type RhythmOptions } from './rhythm';

export type Rhythm = Omit<RhythmOptions, 'typos'> & {
  /** @deprecated 1.0 option, ignored: the model's word beat (longer after punctuation) replaces it. */
  wordPause?: number;
  /** @deprecated 1.0 option, ignored: the model pauses 300–600 ms before Enter. */
  returnPause?: number;
};

/**
 * The frame each character of `text` is typed on, with the shared human typing model (rhythm.ts): a beat at each
 * word boundary (longer after punctuation), bursts through common bigrams and familiar words, a hesitation before
 * shifted keys, digits and symbols, a stumble across the hands, rare thinking pauses at clauses, a slow first key,
 * slowing near the end of a line and a pause before Enter. Deterministic for a given seed (default 'typing').
 * Feed the result to KeyClicks `at`, and to whatever draws the text, so the picture and the sound share one
 * timeline.
 *
 * `rhythm` is the options (cps default 10) or just a seed string. One frame per character of `text`; for typos
 * (extra keys and Backspaces) call `frames()` from rhythm.ts, which returns the key sequence too.
 */
export function typingFrames(text: string, startFrame: number, fps: number, rhythm: Rhythm | string = {}): number[] {
  const { wordPause: _w, returnPause: _r, ...opts }: Rhythm = typeof rhythm === 'string' ? { seed: rhythm } : rhythm;
  const { gaps } = delays(text, { ...opts, cps: opts.cps ?? 10, seed: opts.seed ?? 'typing', typos: 0 });
  const out: number[] = [];
  let ms = 0;
  gaps.forEach((g, i) => {
    if (i > 0) ms += g;
    out.push(Math.round(startFrame + (ms / 1000) * fps));
  });
  return out;
}
