/**
 * Tilted plane drift, the motion. Pure (no Remotion, no React): the component in tilted-plane.tsx renders it,
 * scripts/test audits it, and you can render it any other way.
 *
 * Invariants to keep if you copy and edit this file:
 * - Everything runs on the shot clock `t` (seconds, frame 0 = `lead`): `from` is the pose at t = 0, `lead` seconds
 *   before the cut, and `to` the pose on the last frame (t = seconds + lead), so the first frame is mid-move.
 * - The camera is linear and unclamped, or glide() through `keys` with carry ends: moving on the first and the last
 *   frame, never an ease from rest, never a stop on a key.
 * - One move: no field reverses inside the shot.
 */
import type { View } from '../audit';
import { glide, mixPose, type Key, type Pose } from '../path';

export type TiltedPlaneMotion = {
  /** The pose at t = 0 (lead seconds before the cut) and on the last frame. */
  from: Pose;
  to: Pose;
  /** Timed poses on the shot clock instead of from/to: glided through on a monotone spline, carry ends. */
  keys?: Key<Pose>[];
  /** The shot's length on screen, seconds. The component defaults it to the Sequence's. */
  seconds: number;
  /** Seconds of action before frame 0. */
  lead: number;
  /** A plane point (px) to keep in the focus band, or null for no depth of field. */
  focus: [number, number] | null;
};

export const defaults: TiltedPlaneMotion = {
  from: { x: 520, y: 380, zoom: 0.72, tilt: 32, turn: -12, yaw: -16 },
  to: { x: 1060, y: 600, zoom: 0.86, tilt: 26, turn: -8, yaw: -10 },
  seconds: 3,
  lead: 1,
  focus: null,
};

/** The camera at shot-clock `t`; the sheet itself is the plane, so the only layers are your content's. */
export function view(t: number, props: Partial<TiltedPlaneMotion> = {}): View {
  const p = { ...defaults, ...props };
  const pose = p.keys?.length ? glide(t, p.keys, 'carry') : mixPose(p.from, p.to, t / (p.seconds + p.lead));
  return { pose, focus: p.focus ?? undefined, layers: [] };
}
