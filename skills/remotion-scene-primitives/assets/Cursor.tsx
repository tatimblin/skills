import React from 'react';
import { interpolate } from 'remotion';
import { EASE, clamp } from './tokens';
import { useShotTime } from './useShotTime';

export type CursorKey = {
  /** Seconds on the shot clock (frame 0 = the cursor's `lead`). */
  t: number;
  x: number;
  y: number;
  /** Click on arrival. */
  click?: boolean;
};

/** Seconds from a click to the dip's recovery (6 frames at 30 fps). */
const CLICK = 0.2;

/** The cursor's press (0-1) at shot-clock `t` seconds, for driving the target's own pressed state in sync. */
export function pressAt(keys: CursorKey[], t: number): number {
  let p = 0;
  for (const k of keys) {
    if (!k.click) continue;
    const d = t - k.t;
    if (d >= 0 && d <= CLICK) p = Math.max(p, 1 - Math.abs(d - CLICK / 2) / (CLICK / 2));
  }
  return p;
}

/** Where the cursor is at shot-clock `t`: it glides between keys on an ease-in-out, 0.6-0.8 s per move. */
export function cursorAt(keys: CursorKey[], t: number): { x: number; y: number } {
  if (keys.length < 2) return { x: keys[0]?.x ?? 0, y: keys[0]?.y ?? 0 };
  const times = keys.map((k) => k.t);
  return {
    x: interpolate(t, times, keys.map((k) => k.x), { ...clamp, easing: EASE.inOut }),
    y: interpolate(t, times, keys.map((k) => k.y), { ...clamp, easing: EASE.inOut }),
  };
}

/**
 * A macOS arrow cursor gliding between keyframes on an ease-in-out curve (0.6-0.8 s per move), with a small
 * scale dip on each click and no ripple. `fill` and `stroke` default to the macOS black arrow with a white rim. One
 * action per beat; hold ~0.5 s after the click before cutting. Keys are on the shot clock: with the default `lead`
 * (1 s) a key at t: 0 is a second before the cut, so the cursor is already on its way at frame 0.
 */
export const Cursor: React.FC<{ keys: CursorKey[]; size?: number; fill?: string; stroke?: string; lead?: number; clock?: number }> = ({
  keys,
  size = 28,
  fill = '#000',
  stroke = '#fff',
  lead = 1,
  clock,
}) => {
  const t = useShotTime(lead, clock);
  const { x, y } = cursorAt(keys, t);
  const dip = pressAt(keys, t);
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
