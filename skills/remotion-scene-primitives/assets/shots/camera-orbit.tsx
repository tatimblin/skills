/**
 * Camera orbit: the camera circles a window in 3D, always aimed at it, every angle sweeping one way. Motion lives
 * in camera-orbit.view.ts (pure); this file renders it on the kit's TiltedPlane. Needs ../TiltedPlane,
 * ../DepthOfField, ../Slab, ../path, ../useShotTime.
 *
 * Invariants to keep if you copy and edit: render from view() only; no filter, mask, opacity < 1 or overflow:
 * hidden between the plane and the window (it flattens the slab).
 */
import React from 'react';
import { useVideoConfig } from 'remotion';
import { DepthOfField } from '../DepthOfField';
import { bandAlong } from '../path';
import { TiltedPlane } from '../TiltedPlane';
import { useShot } from '../useShotTime';
import { defaults, view, type OrbitMotion } from './camera-orbit.view';

export { defaults, view, type OrbitMotion } from './camera-orbit.view';

export type OrbitShotProps = Partial<OrbitMotion> & {
  width: number;
  height: number;
  /** Output time in seconds, to run the orbit across trims; wins over `lead`. */
  clock?: number;
  perspective?: number;
  band?: number;
  blur?: number;
  frame?: { width: number; height: number };
  /** The window being circled: any UI. */
  children: React.ReactNode;
};

export const OrbitShot: React.FC<OrbitShotProps> = ({ width, height, clock, perspective = 1600, band = 18, blur = 10, frame, children, ...motion }) => {
  const lead = motion.lead ?? defaults.lead;
  const { t, seconds } = useShot(lead, clock);
  const cfg = useVideoConfig();
  const v = view(t, { ...motion, lead, seconds: motion.seconds ?? seconds });
  const plane = (
    <TiltedPlane width={width} height={height} from={v.pose} perspective={perspective}>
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
