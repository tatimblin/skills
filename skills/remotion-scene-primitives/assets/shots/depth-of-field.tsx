/**
 * Depth of field: renders the scene twice, blurred everywhere and sharp inside a level band that holds, then racks
 * once. Motion lives in depth-of-field.view.ts (pure); this file renders it. Needs ../path, ../tokens,
 * ../useShotTime. For a band angled along a tilted plane's rows use ../DepthOfField with bandAlong() (or the
 * `focus` prop of TiltedShot / OrbitShot).
 *
 * Invariants to keep if you copy and edit: the band's filter and mask sit above the scene's perspective container
 * (never below it, or the panels' slabs flatten); `children` must be a pure function of the frame, since both
 * copies have to match pixel for pixel.
 */
import React from 'react';
import { AbsoluteFill } from 'remotion';
import { useShot } from '../useShotTime';
import { defaults, view, type FocusMotion } from './depth-of-field.view';

export { defaults, view, type FocusMotion } from './depth-of-field.view';

export type FocusBandProps = Partial<FocusMotion> & {
  /** Half the sharp band and the feather on each side, % of frame height. */
  band?: number;
  feather?: number;
  /** Blur outside the band (px at 1080p) and the brightness of the blurred copy. */
  blur?: number;
  dim?: number;
  /** Output time in seconds; wins over `lead`. */
  clock?: number;
  /** The scene: anything, typically a whole tilted shot. */
  children: React.ReactNode;
};

export const FocusBand: React.FC<FocusBandProps> = ({ band = 8, feather = 12, blur = 7, dim = 0.55, clock, children, ...motion }) => {
  const lead = motion.lead ?? defaults.lead;
  const { t, seconds } = useShot(lead, clock);
  const at = view(t, { ...motion, lead, seconds: motion.seconds ?? seconds }).focus as number;
  const mask = `linear-gradient(to bottom, transparent ${at - band - feather}%, black ${at - band}%, black ${at + band}%, transparent ${at + band + feather}%)`;
  return (
    <AbsoluteFill style={{ background: '#000' }}>
      <AbsoluteFill style={{ filter: `blur(${blur}px) brightness(${dim})` }}>{children}</AbsoluteFill>
      <AbsoluteFill style={{ maskImage: mask, WebkitMaskImage: mask }}>{children}</AbsoluteFill>
      <AbsoluteFill style={{ background: 'radial-gradient(ellipse 70% 55% at 50% 50%, transparent 30%, #000 100%)' }} />
    </AbsoluteFill>
  );
};
