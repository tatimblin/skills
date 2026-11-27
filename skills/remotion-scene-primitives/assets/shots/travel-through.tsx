/**
 * Travel through: the camera keeps moving past one window to the next at one speed. Motion lives in
 * travel-through.view.ts (pure); this file renders it. Needs ../useShotTime.
 *
 * Invariants to keep if you copy and edit: render from view() only; keep preserve-3d from each window up to the
 * stage (no filter, mask, opacity < 1 or overflow: hidden in between); unmount a window once it is out of frame if
 * the stage gets long (Chrome drops a plane that crosses the camera).
 */
import React from 'react';
import { AbsoluteFill } from 'remotion';
import { useShot } from '../useShotTime';
import { defaults, view, type TravelMotion } from './travel-through.view';

export { defaults, view, type Drift, type TravelMotion } from './travel-through.view';

export type TravelThroughProps = Partial<TravelMotion> & {
  /** The window the camera leaves, and the one it finds: any UI. */
  a: React.ReactNode;
  b: React.ReactNode;
  /** Output time in seconds; wins over `lead`. */
  clock?: number;
  perspective?: number;
};

export const TravelThrough: React.FC<TravelThroughProps> = ({ a, b, clock, perspective = 1600, ...motion }) => {
  const lead = motion.lead ?? defaults.lead;
  const { t, seconds } = useShot(lead, clock);
  const v = view(t, { ...motion, lead, seconds: motion.seconds ?? seconds });
  const cam = v.pose!;
  const centred: React.CSSProperties = { position: 'absolute', left: 0, top: 0, translate: '-50% -50%', transformStyle: 'preserve-3d' };
  return (
    <AbsoluteFill style={{ background: '#000', perspective }}>
      <div
        style={{
          position: 'absolute', left: '50%', top: '50%', transformStyle: 'preserve-3d',
          transform: `scale(${cam.zoom}) rotateX(${cam.tilt}deg) rotateY(${cam.yaw ?? 0}deg) rotateZ(${cam.turn}deg) translateX(${-cam.x}px)`,
        }}
      >
        {v.layers.map((l, i) => (
          <div key={l.id} style={{ position: 'absolute', left: 0, top: 0, transformStyle: 'preserve-3d', transform: `translate3d(${l.x}px, ${l.y}px, ${l.z ?? 0}px) rotateY(${l.ry ?? 0}deg)` }}>
            <div style={centred}>{i === 0 ? a : b}</div>
          </div>
        ))}
      </div>
    </AbsoluteFill>
  );
};
