/**
 * Tilted plane drift: a UI sheet lying in 3D, the camera drifting across it, already moving on frame 0.
 * Motion lives in tilted-plane.view.ts (pure); this file only renders it. Needs ../TiltedPlane, ../DepthOfField,
 * ../Slab, ../path, ../useShotTime.
 *
 * Invariants to keep if you copy and edit: render from view() and nothing else that moves; never put a filter,
 * mask, opacity < 1 or overflow: hidden between the plane and the panels (it flattens their slabs; depth of field
 * wraps the whole perspective container instead).
 */
import React from 'react';
import { useVideoConfig } from 'remotion';
import { DepthOfField } from '../DepthOfField';
import { bandAlong } from '../path';
import type { Depth } from '../Slab';
import { TiltedPlane } from '../TiltedPlane';
import { useShot } from '../useShotTime';
import { defaults, view, type TiltedPlaneMotion } from './tilted-plane.view';

export { defaults, view, type TiltedPlaneMotion } from './tilted-plane.view';

export type TiltedShotProps = Partial<TiltedPlaneMotion> & {
  /** The sheet's size in px: the plane the content lies on. */
  width: number;
  height: number;
  /** Output time in seconds, to run the camera across trims; wins over `lead`. */
  clock?: number;
  perspective?: number;
  /** Thickness for a bare sheet; windows bring their own slab. */
  depth?: Depth;
  /** The focus band's height and blur (with `focus`). */
  band?: number;
  blur?: number;
  /** The frame the band's percentages refer to; the composition's by default. */
  frame?: { width: number; height: number };
  /** The sheet: any UI (a window, a terminal screen, a page). */
  children: React.ReactNode;
};

export const TiltedShot: React.FC<TiltedShotProps> = ({ width, height, clock, perspective = 1600, depth = 0, band = 18, blur = 10, frame, children, ...motion }) => {
  const lead = motion.lead ?? defaults.lead;
  const { t, seconds } = useShot(lead, clock);
  const cfg = useVideoConfig();
  const v = view(t, { ...motion, lead, seconds: motion.seconds ?? seconds });
  const plane = (
    <TiltedPlane width={width} height={height} from={v.pose} perspective={perspective} depth={depth}>
      {children}
    </TiltedPlane>
  );
  if (!Array.isArray(v.focus) || !v.pose) return plane;
  const size = frame ?? { width: cfg.width, height: cfg.height };
  return (
    <DepthOfField {...bandAlong(v.pose, v.focus, size, perspective)} band={band} blur={blur} size={size} vignette={false}>
      {plane}
    </DepthOfField>
  );
};
