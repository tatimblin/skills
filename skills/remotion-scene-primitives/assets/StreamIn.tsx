import React from 'react';
import { useVideoConfig } from 'remotion';
import { springAt } from './path';
import { useShotTime } from './useShotTime';

type Props = {
  /** Position in the stream; item i starts at `start + i * stagger`. */
  index: number;
  /** Seconds on the shot clock (frame 0 = `lead`) to the first item. */
  start?: number;
  /** Seconds between items: 0.12-0.25 for list rows, 0.7-1.5 for meaningful events, ~3 for chat replies. */
  stagger?: number;
  /** Blur at the start of an item's entry, px. 6 for rows, 12 for a chat reply's ghost. */
  blur?: number;
  /** Rise in px. */
  rise?: number;
  /** Opacity an item starts from: 0 for rows, 0.3 for the chat "ghost" look. */
  ghost?: number;
  /** Seconds of action before frame 0 (1 by default: the stream is already arriving at the cut); 0 to see it begin. */
  lead?: number;
  /** The shot clock in seconds, if the shot passes its own (output time across trims); wins over `lead`. */
  clock?: number;
  children: React.ReactNode;
};

/** The 0-1 arrival of stream item `index` at shot-clock `t`: a no-bounce spring (damping 200), pure. */
export const streamAt = (t: number, index: number, start = 0, stagger = 0.18): number => springAt(t, start + index * stagger, { damping: 200 });

/** One item of a stream: it arrives blurred, low and transparent, and settles sharp with no bounce. */
export const StreamIn: React.FC<Props> = ({ index, start = 0, stagger = 0.18, blur = 6, rise = 8, ghost = 0, lead = 1, clock, children }) => {
  const t = useShotTime(lead, clock);
  const { fps } = useVideoConfig();
  // whole frames, as before: an item starts on a frame boundary
  const p = streamAt(Math.round(t * fps) / fps, index, Math.round(start * fps) / fps, stagger);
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
