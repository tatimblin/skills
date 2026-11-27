/**
 * Whip: a fast blurred swing from one view of an object to another, on a stage that never stops turning. Motion
 * lives in whip.view.ts (pure); this file renders it. Needs ../path, ../tokens, ../useShotTime.
 *
 * Invariants to keep if you copy and edit: render from view() and whipAt() only; the rotating plane is a zero-size
 * anchor at frame centre, as big as its content (a frame-sized plane tilted 70° and scaled 1.8× crosses the camera
 * and Chrome drops it); the black ground sits outside the blur.
 */
import React from 'react';
import { AbsoluteFill } from 'remotion';
import { useShot } from '../useShotTime';
import { defaults, view, whipAt, type WhipMotion } from './whip.view';

export { defaults, view, whipAt, type WhipMotion } from './whip.view';

export type WhipProps = Partial<WhipMotion> & {
  /** The object the camera whips around: centred on the stage plane. */
  children: React.ReactNode;
  /** Output time in seconds; wins over `lead`. */
  clock?: number;
  perspective?: number;
};

export const WhipReangle: React.FC<WhipProps> = ({ children, clock, perspective = 900, ...motion }) => {
  const lead = motion.lead ?? defaults.lead;
  const { t, seconds } = useShot(lead, clock);
  const o = { ...motion, lead, seconds: motion.seconds ?? seconds };
  const pose = view(t, o).pose!;
  const { smear } = whipAt(t, o);
  const blur = o.blur ?? defaults.blur;
  const stage = (offset: number) => (
    <div style={{ position: 'absolute', left: '50%', top: '50%', transform: `rotateX(${pose.tilt}deg) rotateZ(${pose.turn + offset}deg) scale(${pose.zoom})` }}>
      <div style={{ translate: '-50% -50%', width: 'max-content' }}>{children}</div>
    </div>
  );
  return (
    <AbsoluteFill style={{ background: '#000' }}>
      <AbsoluteFill style={{ perspective, filter: smear > 0.001 ? `blur(${smear * blur}px) brightness(${1 + smear * 0.6})` : undefined }}>
        {stage(0)}
        {/* Fake directional blur: faint copies trailing along the swing, only while it moves. */}
        {smear > 0.05 ? [1, 2, 3].map((k) => <AbsoluteFill key={k} style={{ opacity: 0.25 / k, perspective }}>{stage(k * 3 * smear)}</AbsoluteFill>) : null}
      </AbsoluteFill>
    </AbsoluteFill>
  );
};
