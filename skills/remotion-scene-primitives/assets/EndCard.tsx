import React from 'react';
import { AbsoluteFill, Series, interpolate, useCurrentFrame, useVideoConfig } from 'remotion';
import { EASE, FONT, INK, TYPE, clamp } from './tokens';

export type Beat = {
  /** What the card shows: a line of text, a lockup, a glyph. */
  content: React.ReactNode;
  /** Seconds on screen, fades included. Lines 1.5-2, the final lockup 3-5. */
  hold: number;
  /** Seconds of pure black after the card. */
  gap?: number;
  /** The last card never fades out; the film cuts to black on its final frame. */
  last?: boolean;
};

/** One centred card on black: blur 12 -> 0 and opacity in, no scale bounce; fades out unless it is the last. */
const Card: React.FC<{ beat: Beat }> = ({ beat }) => {
  const frame = useCurrentFrame();
  const { fps, durationInFrames } = useVideoConfig();
  const fadeIn = 0.6 * fps;
  const fadeOut = 0.45 * fps;
  const inP = interpolate(frame, [0, fadeIn], [0, 1], { ...clamp, easing: EASE.out });
  const outP = beat.last ? 1 : interpolate(frame, [durationInFrames - fadeOut, durationInFrames], [1, 0], clamp);
  return (
    <AbsoluteFill style={{ background: INK.black, alignItems: 'center', justifyContent: 'center' }}>
      <div style={{ opacity: inP * outP, filter: `blur(${(1 - inP) * 12}px)` }}>{beat.content}</div>
    </AbsoluteFill>
  );
};

/** The closing run: [feature name] -> [availability line] -> [mark + wordmark], each its own card. */
export const EndCard: React.FC<{ beats: Beat[] }> = ({ beats }) => {
  const { fps } = useVideoConfig();
  return (
    <Series>
      {beats.flatMap((b, i) => {
        const card = (
          <Series.Sequence key={`c${i}`} durationInFrames={Math.round(b.hold * fps)} name={`end card ${i + 1}`}>
            <Card beat={b} />
          </Series.Sequence>
        );
        if (!b.gap) return [card];
        return [
          card,
          <Series.Sequence key={`g${i}`} durationInFrames={Math.round(b.gap * fps)} name="black">
            <AbsoluteFill style={{ background: INK.black }} />
          </Series.Sequence>,
        ];
      })}
    </Series>
  );
};

/** A centred line in the narration voice: medium sans, sentence case, white or grey. */
export const Line: React.FC<{ children: React.ReactNode; tone?: 'text' | 'muted' }> = ({ children, tone = 'text' }) => {
  const { height, width } = useVideoConfig();
  return (
    <div
      style={{
        fontFamily: FONT.sans,
        fontWeight: 500,
        fontSize: Math.min(width, height) * TYPE.title,
        letterSpacing: '-0.015em',
        color: tone === 'text' ? INK.text : INK.muted,
        textAlign: 'center',
        maxWidth: width * 0.8,
      }}
    >
      {children}
    </div>
  );
};

/**
 * Your wordmark, with your mark beside it when the brand needs one (a teaser often ends on the name alone). Pass
 * your own SVG mark; never another company's.
 */
export const Lockup: React.FC<{ mark?: React.ReactNode; name: string }> = ({ mark, name }) => {
  const { height, width } = useVideoConfig();
  const size = Math.min(width, height) * TYPE.wordmark;
  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: size * 0.45 }}>
      {mark ? <div style={{ width: size * 1.1, height: size * 1.1 }}>{mark}</div> : null}
      <div style={{ fontFamily: FONT.sans, fontWeight: 600, fontSize: size, letterSpacing: '-0.02em', color: INK.text }}>
        {name}
      </div>
    </div>
  );
};
