/**
 * Lift to tagline: the hero tilts back and lifts out of frame under a tagline. Motion lives in
 * lift-to-tagline.view.ts (pure); this file renders it. Needs ../path, ../tokens, ../useShotTime.
 *
 * Invariants to keep if you copy and edit: render from view() only; the hero never eases to a stop.
 */
import React from 'react';
import { AbsoluteFill } from 'remotion';
import { FONT, INK } from '../tokens';
import { useShot } from '../useShotTime';
import { defaults, view, type LiftMotion } from './lift-to-tagline.view';

export { defaults, view, type LiftMotion } from './lift-to-tagline.view';

export type LiftToTaglineProps = Partial<LiftMotion> & {
  /** The last product object: any UI. */
  hero: React.ReactNode;
  /** One node per tagline line (strings are set in the house type). */
  tagline: React.ReactNode[];
  /** Tagline size in px. */
  size?: number;
  /** Output time in seconds; wins over `lead`. */
  clock?: number;
};

export const LiftToTagline: React.FC<LiftToTaglineProps> = ({ hero, tagline, size = 64, clock, ...motion }) => {
  const lead = motion.lead ?? defaults.lead;
  const { t, seconds } = useShot(lead, clock);
  const lines = motion.lines ?? tagline.map((_, i) => (defaults.lines[i] ?? defaults.lines[defaults.lines.length - 1] + 0.3 * i));
  const v = view(t, { ...motion, lines, lead, seconds: motion.seconds ?? seconds });
  const h = v.layers[0];
  return (
    <AbsoluteFill style={{ background: '#000', perspective: 1400 }}>
      <AbsoluteFill style={{ alignItems: 'center', justifyContent: 'center', opacity: h.opacity, transform: `translateY(${h.y}px) rotateX(${h.rx}deg)` }}>{hero}</AbsoluteFill>
      <AbsoluteFill style={{ alignItems: 'center', justifyContent: 'center', paddingTop: size * 2 }}>
        <div style={{ textAlign: 'center', fontFamily: FONT.sans, fontWeight: 500, fontSize: size, lineHeight: 1.2, letterSpacing: '-0.015em', color: INK.text }}>
          {tagline.map((line, i) => {
            const l = v.layers[i + 1];
            return (
              <div key={i} style={{ opacity: l?.opacity ?? 1, translate: `0px ${l?.y ?? 0}px` }}>
                {line}
              </div>
            );
          })}
        </div>
      </AbsoluteFill>
    </AbsoluteFill>
  );
};
