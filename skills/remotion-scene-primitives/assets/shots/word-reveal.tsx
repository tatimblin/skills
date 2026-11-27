/**
 * Word reveal: words brighten in place ('dim') or rise out of a blur ('rise'), one by one. Motion lives in
 * word-reveal.view.ts (pure); this file renders it. Needs ../path, ../tokens, ../useShotTime.
 *
 * Invariants to keep if you copy and edit: render from view() only; one arrival per word, no dip after landing.
 */
import React from 'react';
import { useShot } from '../useShotTime';
import { defaults, view, type WordMotion } from './word-reveal.view';

export { defaults, view, type WordMotion } from './word-reveal.view';

export type WordRevealProps = Partial<Omit<WordMotion, 'count'>> & {
  text: string;
  size?: number;
  /** Style one word (a colour for the payoff word, say): gets the word, its index and its arrival (0-1). */
  word?: (w: string, i: number, p: number) => React.CSSProperties | undefined;
  clock?: number;
  style?: React.CSSProperties;
};

export const WordReveal: React.FC<WordRevealProps> = ({ text, size = 56, word, clock, style, ...motion }) => {
  const lead = motion.lead ?? defaults.lead;
  const { t, seconds } = useShot(lead, clock);
  const words = text.split(' ');
  const variant = motion.variant ?? defaults.variant;
  const v = view(t, { ...motion, lead, seconds: motion.seconds ?? seconds, count: words.length });
  return (
    <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'center', gap: `0 ${size * 0.26}px`, fontFamily: "'Inter', sans-serif", fontWeight: 500, fontSize: size, letterSpacing: '-0.015em', color: '#f2f2f3', ...style }}>
      {words.map((w, i) => {
        const l = v.layers[i];
        const p = variant === 'dim' ? ((l.opacity ?? 1) - 0.25) / 0.75 : (l.opacity ?? 1);
        const base: React.CSSProperties =
          variant === 'dim' ? { opacity: l.opacity } : { opacity: l.opacity, translate: `0px ${l.y}px`, scale: l.scale, filter: `blur(${(1 - p) * 10}px)` };
        return (
          <span key={`${w}-${i}`} style={{ ...base, ...word?.(w, i, p) }}>
            {w}
          </span>
        );
      })}
    </div>
  );
};
