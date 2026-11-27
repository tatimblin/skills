/**
 * Two-app split: the partner's app on a light half, yours on the dark half, the same record in both, syncing.
 * Motion lives in two-app-split.view.ts (pure); this file renders it. Needs ../path, ../tokens, ../useShotTime.
 *
 * Invariants to keep if you copy and edit: render from view() only; a hard seam at the centre, no gradient.
 */
import React from 'react';
import { AbsoluteFill } from 'remotion';
import { useShot } from '../useShotTime';
import { defaults, view, type SplitMotion } from './two-app-split.view';

export { defaults, swingAt, view, type SplitMotion } from './two-app-split.view';

export type TwoAppSplitProps = Partial<SplitMotion> & {
  /** The partner's record card (left, light) and yours (right, dark): any UI. */
  left: React.ReactNode;
  right: React.ReactNode;
  /** Output time in seconds; wins over `lead`. */
  clock?: number;
};

export const TwoAppSplit: React.FC<TwoAppSplitProps> = ({ left, right, clock, ...motion }) => {
  const lead = motion.lead ?? defaults.lead;
  const { t, seconds } = useShot(lead, clock);
  const [l, r] = view(t, { ...motion, lead, seconds: motion.seconds ?? seconds }).layers;
  const half = (bg: string, layer: typeof l, node: React.ReactNode) => (
    <div style={{ flex: 1, background: bg, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
      <div style={{ opacity: layer.opacity, translate: `${layer.x}px ${layer.y}px` }}>{node}</div>
    </div>
  );
  return (
    <AbsoluteFill style={{ flexDirection: 'row' }}>
      {half('#ffffff', l, left)}
      {half('#000000', r, right)}
    </AbsoluteFill>
  );
};
