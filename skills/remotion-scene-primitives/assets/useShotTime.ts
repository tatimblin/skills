import { useCurrentFrame, useVideoConfig } from 'remotion';
import { shotTime } from './path';

/**
 * The shot clock as a hook: seconds into the action, `frame / fps + lead`. Frame 0 is 1 s into the action by
 * default, so the camera, every object and the content are already moving at the cut. Pass `clock` (seconds of
 * output time) to run a shot across trims; it wins over `lead`. `lead: 0` only for the one thing the viewer must see
 * begin. Every kit component that moves takes `lead` and `clock` and calls this.
 */
export function useShotTime(lead = 1, clock?: number): number {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  return clock ?? shotTime(frame, fps, lead);
}

/** The shot clock and the Sequence's own length in seconds (on screen), for shots whose moves span the shot. */
export function useShot(lead = 1, clock?: number): { t: number; fps: number; seconds: number } {
  const frame = useCurrentFrame();
  const { fps, durationInFrames } = useVideoConfig();
  return { t: clock ?? shotTime(frame, fps, lead), fps, seconds: durationInFrames / fps };
}
