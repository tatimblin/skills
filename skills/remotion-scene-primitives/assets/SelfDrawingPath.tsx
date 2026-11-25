import React from 'react';
import { interpolate, useCurrentFrame, useVideoConfig } from 'remotion';
import { EASE, clamp } from './tokens';

type DrawProps = {
  /** SVG path data, in the coordinates of the enclosing <svg>. */
  d: string;
  /** Seconds from the Sequence start, and how long the draw takes. */
  start?: number;
  duration?: number;
  stroke?: string;
  width?: number;
};

/**
 * A hairline that draws itself. `pathLength={1}` normalises the path, so the dash maths needs no
 * getTotalLength() measurement and works for any shape: connectors, trees, strands, outlines.
 */
export const SelfDrawingPath: React.FC<DrawProps> = ({ d, start = 0, duration = 0.8, stroke = 'rgba(255,255,255,0.6)', width = 1.5 }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const p = interpolate(frame, [start * fps, (start + duration) * fps], [0, 1], { ...clamp, easing: EASE.inOut });
  return (
    <path
      d={d}
      pathLength={1}
      fill="none"
      stroke={stroke}
      strokeWidth={width}
      strokeLinecap="round"
      strokeDasharray="1 1"
      strokeDashoffset={1 - p}
    />
  );
};

type CometProps = {
  d: string;
  /** Where the head is along the path (0-1). Drive it from the frame; values past 1 wrap on a closed path. */
  head: number;
  /** Tail length as a fraction of the path: 0.12-0.25. */
  tail?: number;
  /** Segments the tail is built from; more is smoother. */
  steps?: number;
  width?: number;
  /** The head's colour; white is the house light. */
  color?: string;
};

/**
 * A bright head with a fading tail running along a path: a signal travelling round a loop or down a
 * pipeline. SVG strokes cannot fade along their length, so the tail is stacked segments, each shorter and
 * more opaque towards the head.
 */
export const Comet: React.FC<CometProps> = ({ d, head, tail = 0.2, steps = 8, width = 2, color = '#fff' }) => (
  <g style={{ filter: `drop-shadow(0 0 6px ${color})` }}>
    {Array.from({ length: steps }, (_, i) => {
      const len = (tail * (steps - i)) / steps;
      return (
        <path
          key={i}
          d={d}
          pathLength={1}
          fill="none"
          stroke={color}
          strokeOpacity={(i + 1) / steps}
          strokeWidth={width}
          strokeLinecap="round"
          strokeDasharray={`${len} ${1 - len}`}
          strokeDashoffset={-((head - len) % 1)}
        />
      );
    })}
  </g>
);
