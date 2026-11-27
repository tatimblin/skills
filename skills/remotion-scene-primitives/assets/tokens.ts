/**
 * Shared tokens for the kit: the palette, the font stacks, the easing vocabulary and a clamp shorthand.
 * Copy this file (and path.ts, which it uses for the curves) with any of the components beside it. Load the fonts
 * yourself (see references/style.md). Pure: no Remotion import, so a view() can use it and node can test it.
 */
import { bezier } from './path';

const expoInOut = (t: number): number =>
  t <= 0 ? 0 : t >= 1 ? 1 : t < 0.5 ? Math.pow(2, 20 * t - 10) / 2 : (2 - Math.pow(2, -20 * t + 10)) / 2;

export const clamp = { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' } as const;

/** Near-black grounds, charcoal surfaces, three greys of text. Colour comes only from the product's own UI. */
export const INK = {
  black: '#000000',
  ground: '#0b0c0d',
  surface: '#141518',
  raised: '#1c1d21',
  hairline: 'rgba(255, 255, 255, 0.10)',
  text: '#f2f2f3',
  muted: '#8a8f98',
  faint: '#5c6068',
} as const;

export const FONT = {
  sans: "'Inter', system-ui, sans-serif",
  mono: "'JetBrains Mono', ui-monospace, monospace",
} as const;

/**
 * The motion vocabulary. `through` is the camera (constant speed; `glide()` in path.ts for a path through keys),
 * `out` every reveal, `inOut` a rack or a pull-back that is the beat, `whip` fast re-angles. `drift` eases from rest
 * to rest: opt in for a film's very last move only, never at the start of a shot.
 */
export const EASE = {
  through: (t: number) => t,
  drift: bezier(0.45, 0, 0.2, 1),
  out: bezier(0.16, 1, 0.3, 1),
  inOut: bezier(0.65, 0, 0.35, 1),
  whip: expoInOut,
} as const;

/** Type sizes as fractions of the frame's short side (1080 in both 16:9 and 9:16). */
export const TYPE = {
  title: 0.052,
  tagline: 0.045,
  wordmark: 0.05,
  label: 0.02,
  caption: 0.012,
} as const;
