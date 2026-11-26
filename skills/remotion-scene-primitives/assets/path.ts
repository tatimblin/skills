/**
 * Camera curves that never start from rest: a monotone spline through timed keys, the same per pose field, a
 * steady move that carries its speed across a cut, and an exponential approach that never settles. All of them are
 * pure functions of a time in seconds, so a shot's camera can run on output time (seconds into the shot or the
 * film), not on the edit's segments, and a trim inside a shot never jumps it.
 */

/** Where the camera looks: a point on the plane (px from its top-left), how close, and the plane's angles. */
export type Pose = {
  /** The point on the plane that sits at frame centre. */
  x: number;
  y: number;
  /** Scale of the plane; 1 = native px. */
  zoom: number;
  /** rotateX in deg: 0 face-on, 15-35 a UI sheet, 50-60 lying flat, 60-70 a floor or dial. */
  tilt: number;
  /** rotateZ in deg: the roll, usually -3 to -30. */
  turn: number;
  /** rotateY in deg: which side recedes, usually -20 to +20. */
  yaw?: number;
};

/** A timed key: [seconds, value]. Times must increase; `ordered()` fixes ties. */
export type Key<T> = [number, T];

/**
 * What a path does at its first and last key. `carry` (the default) leaves and enters them at the speed of the
 * neighbouring segment and keeps going past them at that speed, so a shot is already moving on its first frame
 * and still moving on its last. `ease` starts and ends at rest: only for a film's very last move.
 */
export type Ends = 'carry' | 'ease';

export const lerp = (k: number, a: number, b: number): number => a + (b - a) * k;

/**
 * A smooth path through timed keys (a monotone cubic Hermite, Fritsch-Carlson): no overshoot between keys, and the
 * speed is continuous through every key, so the camera never stops on one. Between two keys of equal value it
 * holds that value (a key is a place it passes, not a stop, unless you repeat it).
 */
export function spline(s: number, keys: Key<number>[], ends: Ends = 'carry'): number {
  const n = keys.length;
  if (n === 0) return 0;
  if (n === 1) return keys[0][1];
  const d = keys.slice(1).map(([t, v], i) => (v - keys[i][1]) / (t - keys[i][0]));
  const m = keys.map((_, i) => {
    if (i === 0) return ends === 'carry' ? d[0] : 0;
    if (i === n - 1) return ends === 'carry' ? d[n - 2] : 0;
    const [a, b] = [d[i - 1], d[i]];
    return a * b <= 0 ? 0 : (2 * a * b) / (a + b);
  });
  if (s <= keys[0][0]) return ends === 'carry' ? keys[0][1] + m[0] * (s - keys[0][0]) : keys[0][1];
  if (s >= keys[n - 1][0]) return ends === 'carry' ? keys[n - 1][1] + m[n - 1] * (s - keys[n - 1][0]) : keys[n - 1][1];
  let i = 0;
  while (s > keys[i + 1][0]) i++;
  const [t0, v0] = keys[i];
  const [t1, v1] = keys[i + 1];
  const h = t1 - t0;
  const u = (s - t0) / h;
  const h00 = 2 * u ** 3 - 3 * u ** 2 + 1;
  const h10 = u ** 3 - 2 * u ** 2 + u;
  const h01 = -2 * u ** 3 + 3 * u ** 2;
  const h11 = u ** 3 - u ** 2;
  return h00 * v0 + h10 * h * m[i] + h01 * v1 + h11 * h * m[i + 1];
}

/** A pose gliding through timed keys, each field on its own spline. */
export function glide(s: number, keys: Key<Pose>[], ends: Ends = 'carry'): Pose {
  const f = (k: keyof Pose) => spline(s, keys.map(([t, p]): Key<number> => [t, p[k] ?? 0]), ends);
  return { x: f('x'), y: f('y'), zoom: f('zoom'), tilt: f('tilt'), turn: f('turn'), yaw: f('yaw') };
}

/** A plane point gliding through timed keys (a look point, a focus point). */
export function glidePt(s: number, keys: Key<[number, number]>[], ends: Ends = 'carry'): [number, number] {
  return [spline(s, keys.map(([t, p]): Key<number> => [t, p[0]]), ends), spline(s, keys.map(([t, p]): Key<number> => [t, p[1]]), ends)];
}

/** Keys sorted by time, with any that would tie nudged 0.05 s apart, so keys placed on events can't break a path. */
export function ordered<T>(keys: Key<T>[]): Key<T>[] {
  const out: Key<T>[] = [];
  for (const [t, v] of [...keys].sort((a, b) => a[0] - b[0])) out.push([out.length ? Math.max(t, out[out.length - 1][0] + 0.05) : t, v]);
  return out;
}

/** Two poses mixed field by field (k may run past 0-1: the move carries on at the same speed). */
export function mixPose(a: Pose, b: Pose, k: number): Pose {
  return { x: lerp(k, a.x, b.x), y: lerp(k, a.y, b.y), zoom: lerp(k, a.zoom, b.zoom), tilt: lerp(k, a.tilt, b.tilt), turn: lerp(k, a.turn, b.turn), yaw: lerp(k, a.yaw ?? 0, b.yaw ?? 0) };
}

/**
 * One constant-speed move that crosses a cut: at `s` seconds it is `a` at 0 and `b` at `len`, and it keeps going
 * past `len` at the same speed. The next shot calls `steady(len + s, a, b, len)` and opens at exactly the speed the
 * last one left with: a fly on the wall, not a new move.
 */
export function steady(s: number, a: Pose, b: Pose, len: number): Pose {
  return mixPose(a, b, s / Math.max(0.1, len));
}

/**
 * An entry that never settles: 0 before `s0`, then 1 - exp(-(s - s0) / tau). Fast in and still creeping at the
 * shot's end (at 3 tau it is 95% of the way). Use it for a window sliding or swinging in, instead of an ease-out
 * that stops dead.
 */
export function approach(s: number, s0: number, tau: number): number {
  return s < s0 ? 0 : 1 - Math.exp(-(s - s0) / Math.max(0.01, tau));
}
