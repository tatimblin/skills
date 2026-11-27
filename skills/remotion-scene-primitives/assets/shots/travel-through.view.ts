/**
 * Travel through, the motion: the camera slides past window A, through black, to window B at one speed, and each
 * window drifts on its own. Pure (no Remotion, no React): travel-through.tsx renders it, scripts/test audits it.
 *
 * Invariants to keep if you copy and edit this file:
 * - One constant camera speed for the whole shot, on the shot clock (seconds, frame 0 = `lead`): no stop between
 *   the windows, no re-angle at the handover.
 * - Both windows are objects with their own drift (different from each other and from the camera), so neither is
 *   parked on the stage while the camera moves, and they never move as one.
 */
import type { View } from '../audit';

export type Drift = { x?: number; y?: number; z?: number; ry?: number };

export type TravelMotion = {
  /** Stage px between the two windows' centres. */
  gap: number;
  /** Camera px per second, constant the whole shot. */
  speed: number;
  /** The camera's stage x at t = 0 (lead seconds before the cut). */
  start: number;
  /** Each window's own motion per second (px, px, px, deg), and B's depth. */
  aDrift: Drift;
  bDrift: Drift;
  depth: number;
  /** The camera's angles and zoom, held for the shot. */
  angles: { tilt: number; turn: number; yaw: number; zoom: number };
  seconds: number;
  lead: number;
};

export const defaults: TravelMotion = {
  gap: 1700,
  speed: 700,
  start: -950,
  aDrift: { x: -24, y: -8 },
  bDrift: { x: 40, z: -30, ry: -2 },
  depth: -200,
  angles: { tilt: 20, turn: -8, yaw: -10, zoom: 0.8 },
  seconds: 2.5,
  lead: 1,
};

export function view(t: number, props: Partial<TravelMotion> = {}): View {
  const p = { ...defaults, ...props };
  const d = (x: Drift) => ({ x: (x.x ?? 0) * t, y: (x.y ?? 0) * t, z: (x.z ?? 0) * t, ry: (x.ry ?? 0) * t });
  const a = d(p.aDrift);
  const b = d(p.bDrift);
  return {
    pose: { x: p.start + p.speed * t, y: 0, ...p.angles },
    layers: [
      { id: 'a', ...a },
      { id: 'b', ...b, x: p.gap + b.x, z: p.depth + b.z },
    ],
  };
}
