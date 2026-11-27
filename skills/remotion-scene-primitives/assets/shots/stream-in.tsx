/**
 * Stream-in: rows that stream in, already arriving at the cut. Motion lives in stream-in.view.ts (pure); this file
 * renders it. Needs ../path, ../useShotTime.
 *
 * Invariants to keep if you copy and edit: render from view() only (opacity, rise and blur all come from a row's
 * arrival); rows keep their height while they fade, so nothing below them jumps.
 */
import React from 'react';
import { useShot } from '../useShotTime';
import { defaults, view, type StreamMotion } from './stream-in.view';

export { defaults, view, type StreamMotion } from './stream-in.view';

export type StreamListProps = Partial<Omit<StreamMotion, 'count'>> & {
  /** The rows: any UI, one node per row. */
  rows: React.ReactNode[];
  /** Output time in seconds; wins over `lead`. */
  clock?: number;
  gap?: number;
  style?: React.CSSProperties;
};

export const StreamList: React.FC<StreamListProps> = ({ rows, clock, gap = 6, style, ...motion }) => {
  const lead = motion.lead ?? defaults.lead;
  const { t, seconds } = useShot(lead, clock);
  const v = view(t, { ...motion, lead, seconds, count: rows.length });
  const blur = motion.blur ?? defaults.blur;
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap, ...style }}>
      {rows.map((row, i) => {
        const l = v.layers[i];
        const k = l.opacity ?? 1;
        return (
          <div key={i} style={{ opacity: k, filter: k < 1 ? `blur(${(1 - k) * blur}px)` : undefined, translate: `${l.x}px ${l.y}px` }}>
            {row}
          </div>
        );
      })}
    </div>
  );
};
