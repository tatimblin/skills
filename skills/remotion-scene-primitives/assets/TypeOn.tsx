import React from 'react';
import { useCurrentFrame, useVideoConfig } from 'remotion';
import { keyFrames, typedCount } from './keys';

export { keyFrames, keyStrokes, typedCount, codeFor, type KeyStroke } from './keys';

type Props = {
  text: string;
  /** Seconds on the shot clock (frame 0 = `lead`) the first character lands. */
  start?: number;
  /** Characters per second: 12-15 for a person in a composer, 10-12 for a terminal title. */
  cps?: number;
  /** 'bar' for a text field, 'block' for a terminal, 'underscore' for a sans title, 'none' to hide it. */
  caret?: 'bar' | 'block' | 'underscore' | 'none';
  /** Hide the caret this many seconds after the last character (omit to keep it blinking). */
  caretOff?: number;
  seed?: string;
  /** Seconds of action before frame 0 (1 by default: the line is already typing at the cut); 0 to see it begin. */
  lead?: number;
  style?: React.CSSProperties;
};

/**
 * Typed text with a caret that is solid while typing and blinks at 1 Hz once idle. The characters on screen are
 * exactly keyFrames()'s (keys.ts), so keyStrokes() with the same arguments puts each key sound on its character.
 */
export const TypeOn: React.FC<Props> = ({ text, start = 0, cps = 14, caret = 'bar', caretOff, seed, lead = 1, style }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const at = keyFrames(text, start, cps, fps, seed, lead);
  const n = typedCount(at, frame);
  const first = Math.round((start - lead) * fps);
  const last = at.length ? at[at.length - 1] : first;
  const typing = n > 0 && n < text.length;
  const idleBlink = Math.floor((frame - last) / (fps / 2)) % 2 === 0;
  const gone = caretOff !== undefined && frame > last + caretOff * fps;
  const showCaret = caret !== 'none' && !gone && frame >= first && (typing || idleBlink);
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
