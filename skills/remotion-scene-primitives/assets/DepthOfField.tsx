import React from 'react';
import { AbsoluteFill } from 'remotion';

type Props = {
  /** The scene to render twice. It must be a pure function of the frame (no Math.random, no state). */
  children: React.ReactNode;
  /** Centre of the sharp band, % of frame height (or width when `axis` is 'x'). Animate it to rack focus. */
  at?: number;
  /** Fully sharp height of the band, %. */
  band?: number;
  /** The soft ramp on each side of the band, %. */
  feather?: number;
  /** Blur outside the band, px at 1080p. 6-14 reads as a lens; past 16 it reads as an effect. */
  blur?: number;
  /** Brightness of the blurred copy: below 1 sinks the out-of-focus area into the black. */
  dim?: number;
  axis?: 'y' | 'x';
  vignette?: boolean;
};

/**
 * Fake depth of field: a blurred copy of the scene everywhere, the sharp copy only inside a band. Works on a
 * tilted plane (the band is where the plane crosses the focal distance) and face-on (a rack to one row).
 * It renders the scene twice, so it roughly doubles that scene's render time.
 */
export const DepthOfField: React.FC<Props> = ({
  children,
  at = 50,
  band = 16,
  feather = 12,
  blur = 7,
  dim = 0.55,
  axis = 'y',
  vignette = true,
}) => {
  const dir = axis === 'y' ? 'to bottom' : 'to right';
  const a = at - band / 2;
  const b = at + band / 2;
  const mask = `linear-gradient(${dir}, transparent ${a - feather}%, black ${a}%, black ${b}%, transparent ${b + feather}%)`;
  return (
    // Black under both copies: the blurred copy's edges go semi-transparent and would show a rim otherwise.
    <AbsoluteFill style={{ background: '#000' }}>
      <AbsoluteFill style={{ filter: `blur(${blur}px) brightness(${dim})` }}>{children}</AbsoluteFill>
      <AbsoluteFill style={{ maskImage: mask, WebkitMaskImage: mask }}>{children}</AbsoluteFill>
      {vignette ? (
        <AbsoluteFill
          style={{ background: 'radial-gradient(ellipse 70% 55% at 50% 50%, transparent 30%, #000 100%)' }}
        />
      ) : null}
    </AbsoluteFill>
  );
};
