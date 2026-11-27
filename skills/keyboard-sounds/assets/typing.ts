import { codeForChar, type KeyStroke } from './keycodes';
import { delays, navDelays, times, PRESETS, type NavOptions, type Preset, type RhythmOptions } from './rhythm';

/** Typing options: rhythm.ts's options without typos (for typos, use times() or frames() from rhythm.ts). */
export type Rhythm = Omit<RhythmOptions, 'typos'>;

/** A preset name ('considered', 'fluent', 'fast'), any other string as the seed, or options. */
export type RhythmArg = Rhythm | Preset | string;

function options(rhythm: RhythmArg): RhythmOptions {
  const o: Rhythm = typeof rhythm === 'string'
    ? (Object.prototype.hasOwnProperty.call(PRESETS, rhythm) ? { preset: rhythm as Preset } : { seed: rhythm })
    : rhythm;
  return { ...o, seed: o.seed ?? 'typing', typos: 0 };
}

/**
 * The frame each character of `text` is typed on, with the shared human typing model (rhythm.ts): ex-Gaussian
 * gaps around the preset's median m, faster through familiar words and common bigrams and across the hands, slower
 * on a same-finger pair, at each word start (more after punctuation), before capitals and at digit and symbol
 * boundaries, a tempo that drifts line to line, composition pauses at clauses, a lead-in before the first key and a
 * pause before Enter. Deterministic for a given seed (default 'typing'). The first character lands a lead-in
 * (max(300 ms, 2.5m), or `lead`) after startFrame.
 *
 * `rhythm` is a preset name (default 'fluent'), the options, or a seed string. One frame per character of `text`.
 */
export function typingFrames(text: string, startFrame: number, fps: number, rhythm: RhythmArg = {}): number[] {
  const { gaps } = delays(text, options(rhythm));
  const out: number[] = [];
  let ms = 0;
  for (const g of gaps) {
    ms += g;
    out.push(Math.round(startFrame + (ms / 1000) * fps));
  }
  return out;
}

/**
 * The key strokes for typing `text`: typingFrames()'s frames, plus `t` (seconds, to the millisecond, so sound can
 * be placed at ms precision) and `hold` (the research dwell: ~100 ms for letters, 75 Backspace, 115 Enter), with
 * each character's code (codeForChar, or 'Unidentified' for a character no key types). Same arguments, same
 * frames, so the picture and the sound share one timeline.
 */
export function typedStrokes(text: string, startFrame: number, fps: number, rhythm: RhythmArg = {}): KeyStroke[] {
  const r = times(text, options(rhythm));
  const t0 = startFrame / fps;
  return r.keys.map((key, i) => ({
    frame: Math.round(startFrame + (r.t[i] / 1000) * fps),
    t: Math.round((t0 + r.t[i] / 1000) * 1000) / 1000,
    code: codeForChar(key) ?? 'Unidentified',
    key,
    hold: r.dwell[i],
  }));
}

/** tmux and short key names -> KeyboardEvent.code, for navStrokes(). */
const NAV_CODES: Readonly<Record<string, string>> = {
  Up: 'ArrowUp', Down: 'ArrowDown', Left: 'ArrowLeft', Right: 'ArrowRight', Enter: 'Enter', Return: 'Enter',
  Escape: 'Escape', Esc: 'Escape', Tab: 'Tab', BTab: 'Tab', Space: 'Space', BSpace: 'Backspace',
  Backspace: 'Backspace', Home: 'Home', End: 'End', PageUp: 'PageUp', PageDown: 'PageDown', DC: 'Delete',
  Delete: 'Delete', IC: 'Insert',
};

function navCode(k: string): string {
  if (Object.prototype.hasOwnProperty.call(NAV_CODES, k)) return NAV_CODES[k];
  if ([...k].length === 1) return codeForChar(k) ?? 'Unidentified';
  const chord = /^(?:[CMS]-)+(.+)$/.exec(k);
  if (chord) return navCode(chord[1]);
  return /^[A-Z][A-Za-z0-9]+$/.test(k) ? k : 'Unidentified';
}

/**
 * Key strokes for navigating a TUI ('Down' or 'ArrowDown', 'Enter', 'Escape', 'C-c', …) with rhythm.ts's
 * navDelays(): one stroke per real press, the first a lead-in after startFrame. A held arrow is one stroke whose
 * `hold` spans the whole hold (its OS repeats are silent); the screen moves on every event of
 * navDelays(keys, opts).keys, repeats included.
 */
export function navStrokes(keys: string[], startFrame: number, fps: number, opts: NavOptions = {}): KeyStroke[] {
  const d = navDelays(keys, opts);
  const t0 = startFrame / fps;
  const out: KeyStroke[] = [];
  let ms = 0;
  d.keys.forEach((key, i) => {
    ms += d.gaps[i];
    if (d.held[i]) return;
    out.push({
      frame: Math.round(startFrame + (ms / 1000) * fps),
      t: Math.round((t0 + ms / 1000) * 1000) / 1000,
      code: navCode(key),
      key,
      hold: d.dwell[i],
    });
  });
  return out;
}
