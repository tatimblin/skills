/**
 * Rolling word: a fixed prefix, the last word cycling. Motion lives in rolling-word.view.ts (pure); this file
 * renders it. Needs ../path, ../tokens, ../useShotTime.
 *
 * Invariants to keep if you copy and edit: render from view() only; each word moves one way (up) for its whole
 * life; the slot's width eases between the two words' widths with the entering word.
 */
import React from 'react';
import { AbsoluteFill } from 'remotion';
import { useShot } from '../useShotTime';
import { defaults, view, type RollingMotion } from './rolling-word.view';

export { defaults, view, type RollingMotion } from './rolling-word.view';

export type RollingWordProps = Partial<Omit<RollingMotion, 'count'>> & {
  prefix: React.ReactNode;
  words: string[];
  /**
   * Each word's rendered width in em; pass measured values (measureText from @remotion/layout-utils) for exact
   * re-centring, or let the 0.56 em-per-character estimate do.
   */
  widths?: number[];
  /** Font size in px (6% of a 1080 frame by default). */
  size?: number;
  clock?: number;
};

export const RollingWord: React.FC<RollingWordProps> = ({ prefix, words, widths, size = 65, clock, ...motion }) => {
  const lead = motion.lead ?? defaults.lead;
  const { t, seconds } = useShot(lead, clock);
  const v = view(t, { ...motion, lead, seconds: motion.seconds ?? seconds, count: words.length });
  const w = (k: number) => (widths?.[k] ?? words[k].length * 0.56) * size;
  const i = v.current;
  const width = i === 0 ? w(0) : w(i - 1) + (w(i) - w(i - 1)) * v.p;
  return (
    <AbsoluteFill style={{ background: '#000', alignItems: 'center', justifyContent: 'center' }}>
      <div style={{ display: 'flex', gap: size * 0.28, fontFamily: "'Inter', sans-serif", fontWeight: 500, fontSize: size, letterSpacing: '-0.015em' }}>
        <span style={{ color: '#8a8f98' }}>{prefix}</span>
        <span style={{ position: 'relative', display: 'inline-block', width, height: size * 1.2, color: '#f2f2f3' }}>
          {v.layers.map((l, k) =>
            (l.opacity ?? 0) > 0 ? (
              <span key={k} style={{ position: 'absolute', left: 0, whiteSpace: 'nowrap', opacity: l.opacity, filter: `blur(${(1 - (l.opacity ?? 1)) * 4}px)`, translate: `0px ${l.y}px` }}>
                {words[k]}
              </span>
            ) : null,
          )}
        </span>
      </div>
    </AbsoluteFill>
  );
};
