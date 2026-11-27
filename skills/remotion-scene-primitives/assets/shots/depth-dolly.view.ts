/**
 * Depth dolly, the motion: the camera flies forward through layered fragments while nodes light in turn. Pure (no
 * Remotion, no React): depth-dolly.tsx renders it, scripts/test audits it.
 *
 * Invariants to keep if you copy and edit this file:
 * - Everything runs on the shot clock `t` (seconds, frame 0 = `lead`). The dolly is linear and unclamped,
 *   `travel` px per `seconds + lead` forward and `lateral` px sideways: moving on the first frame and the last,
 *   never the old clamped ramp from rest at frame 0.
 * - The camera is the pose: x is its lateral drift, zoom its dolly (1 + camZ / perspective). Fragments are objects
 *   in their own space, each floating at its own seeded velocity, so none waits for the camera and no two move as
 *   one.
 * - Node lights are reveals, one every `every` seconds from `lightAt`; with the defaults the first is lighting at
 *   the cut.
 */
import type { Layer, View } from '../audit';
import { rand, ramp } from '../path';

export type Frag = { text: string; x: number; y: number; z: number; node?: boolean };

export type DollyMotion = {
  frags: Frag[];
  /** px forward and sideways over the clock span (t = 0 → the last frame). */
  travel: number;
  lateral: number;
  /** The focal plane's z, and the perspective (px) the zoom is read against. */
  focusZ: number;
  perspective: number;
  /** Fragments' float speed, px per second (each its own direction, seeded). */
  float: number;
  /** When the first node lights, between nodes, and each light's length (s). */
  lightAt: number;
  every: number;
  light: number;
  seconds: number;
  lead: number;
};

const SNIPPETS = ['fn resolve()', 'auth.ts:42', 'await db.query', 'if (!token)', 'retry(3)', 'cache.get(key)', 'export type', 'useSession', '#4521', 'handler.go', 'SELECT id', 'onError', 'config.yaml', 'parse(input)'];

export const defaults: DollyMotion = {
  frags: [
    ...Array.from({ length: 34 }, (_, i): Frag => ({
      text: SNIPPETS[i % SNIPPETS.length],
      x: (rand(`fx${i}`) - 0.5) * 2400,
      y: (rand(`fy${i}`) - 0.5) * 1300,
      z: -Math.floor(rand(`fz${i}`) * 4) * 300,
    })),
    { text: 'READ CONTEXT', x: -420, y: -120, z: -300, node: true },
    { text: 'FIND CALLERS', x: 60, y: 140, z: -450, node: true },
    { text: 'PATCH', x: 460, y: -60, z: -600, node: true },
  ],
  travel: 520,
  lateral: -80,
  focusZ: -150,
  perspective: 900,
  float: 10,
  lightAt: 0.9,
  every: 1.1,
  light: 0.3,
  seconds: 5,
  lead: 1,
};

/** The camera's dolly (z, px forward) and lateral drift at `t`. */
export const camAt = (t: number, p: Pick<DollyMotion, 'travel' | 'lateral' | 'seconds' | 'lead'>): { z: number; x: number } => {
  const k = t / (p.seconds + p.lead);
  return { z: p.travel * k, x: p.lateral * k };
};

/** Fragment i's own float velocity, px/s: a seeded direction at `float` speed (60-100% of it). */
export const floatOf = (i: number, float: number): [number, number] => {
  const a = rand(`fa${i}`) * 2 * Math.PI;
  const s = float * (0.6 + 0.4 * rand(`fs${i}`));
  return [Math.cos(a) * s, Math.sin(a) * s * 0.6];
};

export function view(t: number, props: Partial<DollyMotion> = {}): View {
  const p = { ...defaults, ...props };
  const cam = camAt(t, p);
  let n = 0;
  const frags: Layer[] = [];
  const lights: Layer[] = [];
  p.frags.forEach((f, i) => {
    const [vx, vy] = floatOf(i, p.float);
    frags.push({ id: `frag${i}`, x: f.x + vx * t, y: f.y + vy * t, z: f.z });
    if (f.node) {
      const s0 = p.lightAt + n++ * p.every;
      lights.push({ id: `lit${i}`, x: 0, y: 0, opacity: ramp(t, s0, s0 + p.light), kind: 'reveal' });
    }
  });
  return { pose: { x: -cam.x, y: 0, zoom: 1 + cam.z / p.perspective, tilt: 0, turn: 0, yaw: 0 }, focus: p.focusZ, layers: [...frags, ...lights] };
}
