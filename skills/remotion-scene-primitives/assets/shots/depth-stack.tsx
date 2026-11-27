/**
 * Depth stack: variants fanned diagonally in z, sliding in from the right and back one after another while the rig
 * pushes, each panel on its own drift. Motion lives in depth-stack.view.ts (pure); this file renders it. Needs
 * ../path, ../useShotTime.
 *
 * Invariants to keep if you copy and edit: render from view() only; the rig keeps `preserve-3d` and carries no
 * filter, opacity or overflow (each panel keeps its own, or the stack flattens into one plane).
 */
import React from 'react';
import { AbsoluteFill } from 'remotion';
import { useShot } from '../useShotTime';
import { defaults, view, type StackMotion } from './depth-stack.view';

export { defaults, view, type StackMotion } from './depth-stack.view';

export type DepthStackProps = Partial<Omit<StackMotion, 'count'>> & {
  /** The variants, front first: any UI. */
  panels: React.ReactNode[];
  /** Blur per step back, px (0 for panels with a slab, which a filter would flatten). */
  soften?: number;
  perspective?: number;
  /** Where the front panel sits in the frame, % (left, top). */
  origin?: [number, number];
  /** Output time in seconds; wins over `lead`. */
  clock?: number;
};

export const DepthStack: React.FC<DepthStackProps> = ({ panels, soften = 1.5, perspective = 1400, origin = [35, 55], clock, ...motion }) => {
  const lead = motion.lead ?? defaults.lead;
  const { t, seconds } = useShot(lead, clock);
  const v = view(t, { ...motion, lead, seconds: motion.seconds ?? seconds, count: panels.length });
  const pose = v.pose!;
  return (
    <AbsoluteFill style={{ background: '#000', perspective }}>
      <div
        style={{
          position: 'absolute', left: `${origin[0]}%`, top: `${origin[1]}%`,
          transformStyle: 'preserve-3d',
          transform: `rotateX(${pose.tilt}deg) rotateY(${pose.yaw ?? 0}deg) scale(${pose.zoom})`,
        }}
      >
        {panels.map((panel, i) => {
          const l = v.layers[i];
          return (
            <div
              key={i}
              style={{
                position: 'absolute', left: 0, top: 0, translate: '-50% -50%',
                transform: `translate3d(${l.x}px, ${l.y}px, ${l.z ?? 0}px)`,
                opacity: l.opacity,
                filter: soften && i ? `blur(${i * soften}px)` : undefined,
              }}
            >
              {panel}
            </div>
          );
        })}
      </div>
    </AbsoluteFill>
  );
};
