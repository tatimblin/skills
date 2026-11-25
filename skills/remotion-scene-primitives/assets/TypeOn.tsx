import React from 'react';
import { random, useCurrentFrame, useVideoConfig } from 'remotion';

/**
 * The frame each character lands, from `start` (s) at `cps` characters per second, with a small seeded
 * jitter so it reads as a person. Pass the same array to a key-click track so sound and picture agree.
 */
export function keyFrames(text: string, start: number, cps: number, fps: number, seed = 'type'): number[] {
  const out: number[] = [];
  let t = start * fps;
  for (let i = 0; i < text.length; i++) {
    out.push(Math.round(t));
    const pause = text[i] === ' ' ? 1.4 : 1;
    t += (fps / cps) * pause * (0.8 + random(`${seed}-${i}`) * 0.4);
  }
  return out;
}

type Props = {
  text: string;
  /** Seconds from the Sequence start. */
  start?: number;
  /** Characters per second: 12-15 for a person in a composer, 10-12 for a terminal title. */
  cps?: number;
  /** 'bar' for a text field, 'block' for a terminal, 'underscore' for a sans title, 'none' to hide it. */
  caret?: 'bar' | 'block' | 'underscore' | 'none';
  /** Hide the caret this many seconds after the last character (omit to keep it blinking). */
  caretOff?: number;
  seed?: string;
  style?: React.CSSProperties;
};

/** Typed text with a caret that is solid while typing and blinks at 1 Hz once idle. */
export const TypeOn: React.FC<Props> = ({ text, start = 0, cps = 14, caret = 'bar', caretOff, seed, style }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const at = keyFrames(text, start, cps, fps, seed);
  const n = at.filter((f) => f <= frame).length;
  const last = at.length ? at[at.length - 1] : Math.round(start * fps);
  const typing = n > 0 && n < text.length;
  const idleBlink = Math.floor((frame - last) / (fps / 2)) % 2 === 0;
  const gone = caretOff !== undefined && frame > last + caretOff * fps;
  const showCaret = caret !== 'none' && !gone && frame >= start * fps && (typing || idleBlink);
  const caretStyle: React.CSSProperties =
    caret === 'block'
      ? { display: 'inline-block', width: '0.6em', height: '1.05em', verticalAlign: '-0.15em', background: 'currentColor' }
      : caret === 'underscore'
        ? { display: 'inline-block', width: '0.55em', height: '0.08em', background: 'currentColor' }
        : { display: 'inline-block', width: '0.06em', height: '1.1em', verticalAlign: '-0.18em', marginLeft: '0.03em', background: 'currentColor' };
  return (
    <span style={{ whiteSpace: 'pre-wrap', ...style }}>
      {text.slice(0, n)}
      <span style={{ ...caretStyle, opacity: showCaret ? 1 : 0 }} />
    </span>
  );
};
