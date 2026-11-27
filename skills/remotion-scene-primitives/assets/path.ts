/**
 * The shot clock and the curves that run on it: a monotone spline through timed keys, the same per pose field, a
 * steady move that carries its speed across a cut, an exponential approach that never settles, and pure easings and
 * springs for reveals. All of them are pure functions of a time in seconds (no Remotion, no React), so a shot's
 * camera, objects and content can run on one clock, a view() can be audited in node, and a trim inside a shot
 * never jumps it.
 */

/**
 * The shot clock: seconds into the action at `frame`. Frame 0 is `lead` seconds into the action (1 s by default),
 * so a cut lands on a scene already in motion: the camera moving, windows sliding, rows arriving. Author every time
 * in a shot (keys, starts, staggers) on this clock. `lead: 0` is the opt-out for the one thing the viewer must see
 * begin; `useShotTime()` (useShotTime.ts) is the hook.
 */
export function shotTime(frame: number, fps: number, lead = 1): number {
  return frame / fps + lead;
}

/** 0 before `a`, 1 after `b`, linear between: a clamped ramp on the clock (seconds). */
export function ramp(s: number, a: number, b: number): number {
  return b <= a ? (s >= b ? 1 : 0) : Math.min(1, Math.max(0, (s - a) / (b - a)));
}

/**
 * A CSS cubic-bezier easing as a pure function of 0-1 (the same curve as Remotion's Easing.bezier), solved by
 * Newton steps with a bisection fallback.
 */
export function bezier(x1: number, y1: number, x2: number, y2: number): (t: number) => number {
  const cx = 3 * x1, bx = 3 * (x2 - x1) - cx, ax = 1 - cx - bx;
  const cy = 3 * y1, by = 3 * (y2 - y1) - cy, ay = 1 - cy - by;
  const X = (u: number) => ((ax * u + bx) * u + cx) * u;
  const Y = (u: number) => ((ay * u + by) * u + cy) * u;
  const dX = (u: number) => (3 * ax * u + 2 * bx) * u + cx;
  return (t: number) => {
    if (t <= 0) return 0;
    if (t >= 1) return 1;
    let u = t;
    for (let i = 0; i < 8; i++) {
      const e = X(u) - t;
      if (Math.abs(e) < 1e-7) return Y(u);
      const d = dX(u);
      if (Math.abs(d) < 1e-6) break;
      u -= e / d;
    }
    let [lo, hi] = [0, 1];
    u = t;
    for (let i = 0; i < 40; i++) {
      if (X(u) < t) lo = u;
      else hi = u;
      u = (lo + hi) / 2;
    }
    return Y(u);
  };
}

/**
 * A damped spring from 0 to 1, started at `s0` seconds: the closed form Remotion's spring() uses (mass,
 * stiffness, damping; critical for any damping at or past critical), so a pure view() can use it. 0 before `s0`. `damping: 200` arrives with no bounce;
 * `{ damping: 12, stiffness: 180 }` overshoots a little (a glass pop).
 */
export function springAt(s: number, s0: number, cfg: { damping?: number; stiffness?: number; mass?: number } = {}): number {
  const t = s - s0;
  if (t <= 0) return 0;
  const { damping: c = 10, stiffness: k = 100, mass: m = 1 } = cfg;
  const w0 = Math.sqrt(k / m);
  const z = c / (2 * Math.sqrt(k * m));
  if (z < 1) {
    const wd = w0 * Math.sqrt(1 - z * z);
    return 1 - Math.exp(-z * w0 * t) * (Math.cos(wd * t) + ((z * w0) / wd) * Math.sin(wd * t));
  }
  // Remotion (like wobble) treats every damping at or past critical as critical: damping 200 arrives fast, no bounce
  return 1 - Math.exp(-w0 * t) * (1 + w0 * t);
}

/** A seeded random number in [0, 1) from a string, pure and stable (for jitter in a view()). */
export function rand(seed: string | number): number {
  let h = 2166136261;
  for (const ch of String(seed)) h = Math.imul(h ^ ch.charCodeAt(0), 16777619);
  h += h << 13;
  h ^= h >>> 7;
  h += h << 3;
  h ^= h >>> 17;
  h += h << 5;
  return ((h >>> 0) % 1000003) / 1000003;
}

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

/** How the camera moves: a fixed or computed pose, a two-pose move, or a glide through timed keys. */
export type CameraPath = {
  /**
   * Alone, a fixed pose: pass a pose you compute per frame (an orbit, `steady()`, `glide()`) for any move of your
   * own. With `to`, the camera moves from one to the other over `duration`.
   */
  from?: Pose;
  to?: Pose;
  /**
   * Seconds on the shot clock for `from` → `to`: `from` is the pose at clock 0 (`lead` seconds before the cut) and
   * `to` the pose at `duration`. Defaults to the Sequence's length plus `lead`, so `to` lands on the last frame.
   */
  duration?: number;
  /**
   * The curve for `from` → `to`. None (the default) is linear and unclamped: the shot is moving on its first frame
   * and keeps the same speed past `duration`, so a longer Sequence never parks it. With an easing the move is
   * clamped to `duration`; `EASE.drift` (rest to rest) only for a film's very last move.
   */
  ease?: (t: number) => number;
  /** Timed poses, [seconds, Pose][]: the camera glides through them (`glide()`) on `clock`. */
  keys?: Key<Pose>[];
  /** For `keys`: `carry` (default) keeps the speed at the first and last key; `ease` starts and stops at rest. */
  ends?: Ends;
};

const REST: Pose = { x: 0, y: 0, zoom: 1, tilt: 0, turn: 0, yaw: 0 };

/**
 * The pose a camera path gives at `clock` seconds: what TiltedPlane draws. Pure, so a focus band (`bandAlong`) or a
 * per-frame audit can use it. `sequenceSeconds` stands in for a missing `duration`.
 */
export function poseAt(p: CameraPath, clock: number, fps: number, sequenceSeconds: number): Pose {
  if (p.keys && p.keys.length) return glide(clock, p.keys, p.ends);
  const from = p.from ?? REST;
  if (!p.to) return from;
  // whole frames, as the Sequence counts them
  const len = Math.max(1, Math.round((p.duration ?? sequenceSeconds) * fps)) / fps;
  const raw = clock / len;
  return mixPose(from, p.to, p.ease ? p.ease(Math.min(1, Math.max(0, raw))) : raw);
}

const rad = (d: number) => (d * Math.PI) / 180;

/**
 * Where a plane point (px, py on the sheet, and pz off it, toward the camera) lands in the frame under `pose`,
 * exactly as TiltedPlane draws it (translate, then rotateZ, rotateY, rotateX, scale, then the perspective): x as a
 * % of frame width, y as a % of frame height.
 */
export function project(pose: Pose, px: number, py: number, frame: { width: number; height: number }, perspective = 1600, pz = 0): { x: number; y: number } {
  let x = px - pose.x;
  let y = py - pose.y;
  let z = pz;
  const [cz, sz] = [Math.cos(rad(pose.turn)), Math.sin(rad(pose.turn))];
  [x, y] = [x * cz - y * sz, x * sz + y * cz];
  const yaw = rad(pose.yaw ?? 0);
  [x, z] = [x * Math.cos(yaw) + z * Math.sin(yaw), -x * Math.sin(yaw) + z * Math.cos(yaw)];
  const t = rad(pose.tilt);
  [y, z] = [y * Math.cos(t) - z * Math.sin(t), y * Math.sin(t) + z * Math.cos(t)];
  // TiltedPlane's `scale(zoom)` is 2D (scale(s, s, 1)): it leaves depth alone, so z is not scaled here either.
  x *= pose.zoom;
  y *= pose.zoom;
  const k = perspective / (perspective - z);
  return { x: ((frame.width / 2 + x * k) / frame.width) * 100, y: ((frame.height / 2 + y * k) / frame.height) * 100 };
}

/**
 * A focus band lying along a plane row: through the plane point `pt` (px on the sheet), angled the way that row runs
 * on screen. Spread it into DepthOfField: `<DepthOfField {...bandAlong(pose, pt, { width, height })} band={16}>`.
 */
export function bandAlong(pose: Pose, pt: [number, number], frame: { width: number; height: number }, perspective = 1600): { at: number; cx: number; angle: number } {
  const p0 = project(pose, pt[0], pt[1], frame, perspective);
  const p1 = project(pose, pt[0] + 200, pt[1], frame, perspective);
  const angle = (Math.atan2(((p1.y - p0.y) * frame.height) / 100, ((p1.x - p0.x) * frame.width) / 100) * 180) / Math.PI;
  return { at: p0.y, cx: p0.x, angle };
}
