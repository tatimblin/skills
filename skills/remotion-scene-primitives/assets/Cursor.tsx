import React from 'react';
import { interpolate, useCurrentFrame, useVideoConfig } from 'remotion';
import { EASE, clamp } from './tokens';

export type CursorKey = {
  /** Seconds from the Sequence start. */
  t: number;
  x: number;
  y: number;
  /** Click on arrival. */
  click?: boolean;
};

/** Frames from a click to the dip's recovery. */
const CLICK = 6;

/** The cursor's press (0-1) at `frame`, for driving the target's own pressed state in sync. */
export function pressAt(keys: CursorKey[], frame: number, fps: number): number {
  let p = 0;
  for (const k of keys) {
    if (!k.click) continue;
    const d = frame - Math.round(k.t * fps);
    if (d >= 0 && d <= CLICK) p = Math.max(p, 1 - Math.abs(d - CLICK / 2) / (CLICK / 2));
  }
  return p;
}

/**
 * A macOS arrow cursor gliding between keyframes on an ease-in-out curve (0.6-0.8 s per move), with a small
 * scale dip on each click and no ripple. `fill` and `stroke` default to the macOS black arrow with a white rim. One action per beat; hold ~0.5 s after the click before cutting.
 */
export const Cursor: React.FC<{ keys: CursorKey[]; size?: number; fill?: string; stroke?: string }> = ({
  keys,
  size = 28,
  fill = '#000',
  stroke = '#fff',
}) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const times = keys.map((k) => Math.round(k.t * fps));
  const x = keys.length > 1 ? interpolate(frame, times, keys.map((k) => k.x), { ...clamp, easing: EASE.inOut }) : (keys[0]?.x ?? 0);
  const y = keys.length > 1 ? interpolate(frame, times, keys.map((k) => k.y), { ...clamp, easing: EASE.inOut }) : (keys[0]?.y ?? 0);
  const dip = pressAt(keys, frame, fps);
  return (
    <svg
      width={size}
      height={size * 1.4}
      viewBox="0 0 20 28"
      style={{ position: 'absolute', left: x, top: y, scale: 1 - 0.12 * dip, transformOrigin: '0 0', filter: 'drop-shadow(0 2px 3px rgba(0,0,0,0.45))' }}
    >
      <path d="M1 1 L1 22 L6.5 17 L10 26 L13.5 24.5 L10 16 L17.5 16 Z" fill={fill} stroke={stroke} strokeWidth={1.6} strokeLinejoin="round" />
    </svg>
  );
};
