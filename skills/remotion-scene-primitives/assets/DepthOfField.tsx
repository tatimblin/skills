import React from 'react';
import { AbsoluteFill, useVideoConfig } from 'remotion';

type Props = {
  /** The scene to render twice. It must be a pure function of the frame (no Math.random, no state). */
  children: React.ReactNode;
  /** Centre of the sharp band, % of frame height (or width when `axis` is 'x'). Animate it to rack focus. */
  at?: number;
  /** Fully sharp height of the band, % of frame height. */
  band?: number;
  /** The soft ramp on each side of the band, %. */
  feather?: number;
  /** Blur outside the band, px at 1080p. 6-14 reads as a lens; past 16 it reads as an effect. */
  blur?: number;
  /** Brightness of the blurred copy: below 1 sinks the out-of-focus area into the black. */
  dim?: number;
  /** 'y' a horizontal band, 'x' a vertical one. Ignored when `angle` is set. */
  axis?: 'y' | 'x';
  /**
   * The band's direction on screen, degrees (0 horizontal, positive turning clockwise), so it lies along a tilted
   * plane's rows instead of across the frame. The band passes through (`cx`, `at`). `bandAlong()` in
   * TiltedPlane.tsx gives all three for a plane row.
   */
  angle?: number;
  /** With `angle`: the x of a point on the band's centre line, % of frame width. */
  cx?: number;
  /** The frame the percentages refer to; the composition's by default. */
  size?: { width: number; height: number };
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
  angle,
  cx = 50,
  size,
  vignette = true,
}) => {
  const config = useVideoConfig();
  const { width, height } = size ?? config;
  let mask: string;
  if (angle === undefined) {
    const dir = axis === 'y' ? 'to bottom' : 'to right';
    const a = at - band / 2;
    const b = at + band / 2;
    mask = `linear-gradient(${dir}, transparent ${a - feather}%, black ${a}%, black ${b}%, transparent ${b + feather}%)`;
  } else {
    // The gradient runs along the band's normal, and its line is |w sin| + |h cos| long: convert the band's centre
    // and its height-based sizes into % of that line. At angle 0 this is exactly the 'y' band.
    const th = ((180 + angle) * Math.PI) / 180;
    const [nx, ny] = [Math.sin(th), -Math.cos(th)];
    const len = Math.abs(width * Math.sin(th)) + Math.abs(height * Math.cos(th));
    const mid = 50 + (((cx / 100 - 0.5) * width * nx + (at / 100 - 0.5) * height * ny) / len) * 100;
    const half = ((band / 2) * height) / len;
    const fe = (feather * height) / len;
    mask = `linear-gradient(${180 + angle}deg, transparent ${mid - half - fe}%, black ${mid - half}%, black ${mid + half}%, transparent ${mid + half + fe}%)`;
  }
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
