/**
 * Focus follow: the newest row of a growing feed is always the sharp one. Motion lives in focus-follow.view.ts
 * (pure); this file only renders it. Needs ../useShotTime.
 *
 * Invariants to keep if you copy and edit: render from view() only (the feed's y, each row's y and opacity; the
 * blur follows each row's age from rowState()); the feed glides at one speed.
 */
import React from 'react';
import { AbsoluteFill } from 'remotion';
import { useShot } from '../useShotTime';
import { defaults, rowState, view, type FeedMotion } from './focus-follow.view';

export { defaults, rowState, settle, view, type FeedMotion } from './focus-follow.view';

export type FocusFeedProps = Partial<Omit<FeedMotion, 'count'>> & {
  /** The rows: any UI, one node per row (order steps, pipeline stages, agent actions). */
  rows: React.ReactNode[];
  /** The frame height the anchor refers to, px (1080 for 16:9, 1920 for 9:16). */
  frameHeight?: number;
  /** Left and right insets of the feed, px. */
  inset?: number;
  background?: string;
  /** Output time in seconds; wins over `lead`. */
  clock?: number;
};

export const FocusFeed: React.FC<FocusFeedProps> = ({ rows, frameHeight = 1080, inset = 240, background = '#0b0c0d', clock, ...motion }) => {
  const lead = motion.lead ?? defaults.lead;
  const { t, seconds } = useShot(lead, clock);
  const m = { ...motion, lead, seconds, count: rows.length };
  const v = view(t, m);
  const [feed, ...ls] = v.layers;
  const rowHeight = motion.rowHeight ?? defaults.rowHeight;
  return (
    <AbsoluteFill style={{ background }}>
      <div style={{ position: 'absolute', left: inset, right: inset, top: frameHeight * (motion.anchor ?? defaults.anchor), translate: `${feed.x}px ${feed.y}px` }}>
        {rows.map((row, i) => {
          const { p, age } = rowState(t, i, m);
          return (
            <div key={i} style={{ position: 'absolute', left: 0, right: 0, top: ls[i].y, height: rowHeight, opacity: ls[i].opacity, filter: `blur(${age * 2 + (1 - p) * 4}px)` }}>
              {row}
            </div>
          );
        })}
      </div>
    </AbsoluteFill>
  );
};
