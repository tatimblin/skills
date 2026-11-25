import { Easing, interpolate, useCurrentFrame, useVideoConfig } from 'remotion';
import { clamp } from '../assets/tokens';

/** Seconds since the Sequence start. */
export const useSeconds = (): number => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  return frame / fps;
};

/** Eased 0-1 progress between two times, in seconds. */
export const useBetween = (a: number, b: number, easing: (t: number) => number = Easing.linear): number => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  return interpolate(frame, [a * fps, b * fps], [0, 1], { ...clamp, easing });
};
