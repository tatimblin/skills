/**
 * Title card: one centred line resolving out of blur; `sub` is an optional grey second line. Fills its Sequence.
 * Motion lives in title-card.view.ts (pure). EXEMPT from the cut-into-motion rule: a card's start is the beat, so
 * `lead` defaults to 0. Needs ../path, ../tokens, ../useShotTime.
 *
 * Invariants to keep if you copy and edit: render from view() only; no movement, no scale, one fade each way.
 */
import React from 'react';
import { AbsoluteFill, useVideoConfig } from 'remotion';
import { useShot } from '../useShotTime';
import { defaults, view, type TitleMotion } from './title-card.view';

export { defaults, view, type TitleMotion } from './title-card.view';

export type TitleCardProps = Partial<TitleMotion> & {
  text: React.ReactNode;
  sub?: React.ReactNode;
  mono?: boolean;
  /** Replace the type entirely: any node, faded and blurred by the card. */
  children?: React.ReactNode;
  clock?: number;
};

export const TitleCard: React.FC<TitleCardProps> = ({ text, sub, mono = false, children, clock, ...motion }) => {
  const lead = motion.lead ?? defaults.lead;
  const { t, seconds } = useShot(lead, clock);
  const { width, height } = useVideoConfig();
  const v = view(t, { ...motion, lead, seconds: motion.seconds ?? seconds });
  const size = Math.min(width, height) * (mono ? 0.04 : 0.052);
  return (
    <AbsoluteFill style={{ background: '#000', alignItems: 'center', justifyContent: mono ? 'flex-start' : 'center', paddingTop: mono ? '22%' : 0 }}>
      <div style={{ opacity: v.layers[0].opacity, filter: `blur(${v.blur}px)`, textAlign: 'center', maxWidth: '80%' }}>
        {children ?? (
          <>
            <div
              style={{
                fontFamily: mono ? "'JetBrains Mono', monospace" : "'Inter', sans-serif", fontWeight: 500, fontSize: size, color: '#f2f2f3',
                letterSpacing: mono ? '0.15em' : '-0.015em', textTransform: mono ? 'uppercase' : 'none',
              }}
            >
              {text}
            </div>
            {sub ? <div style={{ marginTop: size * 0.35, fontFamily: "'Inter', sans-serif", fontWeight: 500, fontSize: size, color: '#8a8f98' }}>{sub}</div> : null}
          </>
        )}
      </div>
    </AbsoluteFill>
  );
};
