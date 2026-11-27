/**
 * Partner lockup: partner × you, the partner's mark sliding in beside yours. Motion lives in
 * partner-lockup.view.ts (pure); this file renders it. Needs ../path, ../tokens, ../useShotTime.
 *
 * Invariants to keep if you copy and edit: render from view() only; use the partner's mark only with permission and
 * per their guidelines.
 */
import React from 'react';
import { AbsoluteFill } from 'remotion';
import { FONT, INK } from '../tokens';
import { useShot } from '../useShotTime';
import { defaults, view, type PartnerMotion } from './partner-lockup.view';

export { defaults, view, type PartnerMotion } from './partner-lockup.view';

export type PartnerLockupProps = Partial<PartnerMotion> & {
  /** The two marks, each drawn `size` px square. */
  ours: React.ReactNode;
  theirs: React.ReactNode;
  /** The names line; strings are set as "Theirs × Ours", or pass any node as `names`. */
  ourName?: string;
  theirName?: string;
  names?: React.ReactNode;
  /** Output time in seconds; wins over `lead`. */
  clock?: number;
};

export const PartnerLockup: React.FC<PartnerLockupProps> = ({ ours, theirs, ourName, theirName, names, clock, ...motion }) => {
  const lead = motion.lead ?? defaults.lead;
  const size = motion.size ?? defaults.size;
  const { t, seconds } = useShot(lead, clock);
  const [th, ou, nm] = view(t, { ...motion, lead, seconds: motion.seconds ?? seconds }).layers;
  return (
    <AbsoluteFill style={{ background: '#000', alignItems: 'center', justifyContent: 'center' }}>
      <div style={{ position: 'relative', width: size, height: size }}>
        <div style={{ position: 'absolute', inset: 0, opacity: th.opacity, translate: `${th.x}px 0px` }}>{theirs}</div>
        <div style={{ position: 'absolute', inset: 0, translate: `${ou.x}px 0px` }}>{ours}</div>
      </div>
      <div style={{ marginTop: size * 0.45, opacity: nm.opacity, translate: `${nm.x}px 0px`, fontFamily: FONT.sans, fontWeight: 500, fontSize: size * 0.4, color: INK.text }}>
        {names ?? (
          <>
            {theirName} <span style={{ opacity: 0.5 }}>×</span> {ourName}
          </>
        )}
      </div>
    </AbsoluteFill>
  );
};
