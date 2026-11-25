import React from 'react';
import { spring, useCurrentFrame, useVideoConfig } from 'remotion';

type Props = {
  /** Position in the stream; item i starts at `start + i * stagger`. */
  index: number;
  /** Seconds from the Sequence start to the first item. */
  start?: number;
  /** Seconds between items: 0.12-0.25 for list rows, 0.7-1.5 for meaningful events, ~3 for chat replies. */
  stagger?: number;
  /** Blur at the start of an item's entry, px. 6 for rows, 12 for a chat reply's ghost. */
  blur?: number;
  /** Rise in px. */
  rise?: number;
  /** Opacity an item starts from: 0 for rows, 0.3 for the chat "ghost" look. */
  ghost?: number;
  children: React.ReactNode;
};

/** One item of a stream: it arrives blurred, low and transparent, and settles sharp with no bounce. */
export const StreamIn: React.FC<Props> = ({ index, start = 0, stagger = 0.18, blur = 6, rise = 8, ghost = 0, children }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const p = spring({ frame: frame - Math.round((start + index * stagger) * fps), fps, config: { damping: 200 } });
  return (
    <div
      style={{
        // Not yet started: invisible, even in the ghost look.
        opacity: p === 0 ? 0 : ghost + (1 - ghost) * p,
        filter: `blur(${(1 - p) * blur}px)`,
        translate: `0px ${(1 - p) * rise}px`,
      }}
    >
      {children}
    </div>
  );
};
