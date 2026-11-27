/**
 * Push / pull: a face-on 2D camera (scale and position only) gliding through keys on the shot clock, already
 * moving at the cut and never parking on a key. Motion lives in push-pull.view.ts (pure); this file renders it.
 * Needs ../path, ../useShotTime.
 *
 * Invariants to keep if you copy and edit: render from view() only; the camera is centred on the element's own box
 * (left/top 50%), not on the composition's size, so it frames correctly inside any container.
 */
import React from 'react';
import { AbsoluteFill } from 'remotion';
import { useShot } from '../useShotTime';
import { defaults, view, type CamKey, type PushMotion } from './push-pull.view';

export { defaults, view, type CamKey, type PushMotion } from './push-pull.view';

export type Camera2DProps = Partial<PushMotion> & {
  /** Output time in seconds; wins over `lead`. */
  clock?: number;
  background?: string;
  /** The content, laid out at its native size from its top-left (a page, a window on a 1920 x 1080 board). */
  children: React.ReactNode;
};

export const Camera2D: React.FC<Camera2DProps> = ({ clock, background = '#000', children, ...motion }) => {
  const lead = motion.lead ?? defaults.lead;
  const { t, seconds } = useShot(lead, clock);
  const { x, y, zoom } = view(t, { ...motion, lead, seconds: motion.seconds ?? seconds }).pose!;
  return (
    <AbsoluteFill style={{ overflow: 'hidden', background }}>
      <div
        style={{
          position: 'absolute',
          left: '50%',
          top: '50%',
          transformOrigin: '0 0',
          // Order matters (move, then scale about the origin), so this one is a transform string.
          transform: `translate(${-x * zoom}px, ${-y * zoom}px) scale(${zoom})`,
        }}
      >
        {children}
      </div>
    </AbsoluteFill>
  );
};
