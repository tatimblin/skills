/**
 * The motion audit: "Review your own cut" checks 1-3, 6 and 7 (and the paused-scene bug) as code. Pure: no
 * Remotion, no React, so it runs in node on any shot's view() (assets/shots/*.view.ts) or on a whole
 * composition's frameView().
 *
 *   import { motionReport, formatReport } from './audit';
 *   import { view, defaults } from './shots/arc-in.view';
 *   const r = motionReport((t) => view(t, defaults), { frames: 90, fps: 30, lead: 1 });
 *   if (!r.ok) console.log(formatReport(r));
 *
 * Depends on `path.ts` (the `Pose` type, a type-only import of './path'): keep this file in the same folder as
 * path.ts, as `cp -R assets src/kit` does. Copied anywhere else (a film's own folder), fix that one import.
 *
 * What it samples: `view(t)` at every frame, t on the shot clock (frame / fps + lead). A view is the camera pose,
 * the focus point and one entry per layer, every layer on every frame (opacity 0 while it is not on screen yet).
 * Layers are in the shot's own space (plane px and degrees), not on screen, so the camera's move is not counted
 * as theirs.
 *
 * Three kinds of layer:
 * - `object` (default): a window, card, sheet, panel, phone. It makes exactly one move that never starts, stops or
 *   reverses in view: moving on the first and the last frame (at 5% of its peak speed or more, so neither an ease
 *   from rest nor an approach() that has died out passes), one run of motion, no velocity sign change, never
 *   static while the camera moves, never moving rigidly with another layer. An entry is approach() plus a drift.
 * - `reveal`: a row, word, bubble, chip that arrives into place and may then rest. It may not reverse or make a
 *   second move, and when a shot has reveals, at least one is in flight in the first 0.1 s (content is in progress
 *   at the cut, not waiting for it).
 * - `stepped`: content that changes in discrete steps, not smoothly: a recorded terminal screen (a 30 Hz take
 *   played at 60 fps), a ticking counter, a stop-motion sequence. Encode it as any field that changes on each new
 *   step (say x = the index of the captured screen shown). It is not judged by moves, velocity or rest (each step
 *   is a "move"); instead its longest hold, the longest run of frames on which nothing about it changes (the first
 *   and last runs included), must not exceed `maxHold` ms (the layer's own, else the option's; default 120). It
 *   counts as content for the in-flight-at-the-cut check, like a reveal, and is left out of the rigid check.
 */
import type { Pose } from './path';

export type Layer = {
  id: string;
  x: number;
  y: number;
  z?: number;
  /** rotateX / rotateY / rotateZ, deg. */
  rx?: number;
  ry?: number;
  rz?: number;
  scale?: number;
  opacity?: number;
  /** 'object' (default) must keep moving; 'reveal' arrives and may rest; 'stepped' changes in steps (a screen). */
  kind?: 'object' | 'reveal' | 'stepped';
  /** A `stepped` layer's longest allowed hold, ms. Overrides the option `maxHold`. */
  maxHold?: number;
};

export type View = {
  /** The camera. Omit for a shot with no camera move of its own. */
  pose?: Pose;
  /** The focus point: a plane point, or a band position in % of frame height. */
  focus?: [number, number] | number;
  layers: Layer[];
};

export type ViewFn = (t: number) => View;

export type AuditOptions = {
  /** Frames to sample: the shot's length on screen. */
  frames: number;
  fps: number;
  /** The shot clock's lead, seconds: frame 0 samples view(lead). Default 0, so pass the shot's own. */
  lead?: number;
  /** Below this (units per frame) a field counts as still. Default 1e-4. */
  eps?: number;
  /**
   * A first or last frame slower than this fraction of the track's peak speed counts as at rest: an ease from rest
   * starts at a sliver of its speed, and an approach() with no drift has all but stopped by the end. Default 0.05.
   */
  rest?: number;
  /** Beat times on the shot clock (s): a change in the camera's move within 2 frames of one is check 7's fail. */
  beats?: number[];
  /** The longest a `stepped` layer may hold one step, ms (the `hold` check). Default 120. */
  maxHold?: number;
};

export type Check = 'start-at-rest' | 'end-at-rest' | 'reversal' | 'moves' | 'static' | 'rigid' | 'content-paused' | 'camera-on-beat' | 'hold';

export type Finding = { check: Check; id: string; detail: string };

export type Track = {
  id: string;
  kind: 'pose' | 'object' | 'reveal' | 'stepped';
  /** Speed (units per frame, all spatial fields together) on the first and the last frame, and its peak. */
  start: number;
  end: number;
  peak: number;
  /** Velocity sign changes, per field, with the frame each happened on. */
  reversals: { field: string; frame: number }[];
  /** Runs of motion separated by stillness: a slide, a stop, a pan = 2. */
  moves: number;
  /** Nothing about it (position, angles, scale, opacity) changes in the whole shot. */
  still: boolean;
  /** Stepped layers only: the number of steps (frames on which it changed) and its longest hold, ms, with the frame that hold starts on. */
  steps?: number;
  hold?: number;
  holdAt?: number;
};

export type Report = {
  ok: boolean;
  findings: Finding[];
  pose: Track | null;
  layers: Track[];
  /** Pairs of layers whose per-frame deltas are equal on every frame. */
  rigid: [string, string][];
  /** Focus racks (runs of focus motion) and how far it travelled (plane px or %). */
  focus: { racks: number; travel: number };
  /** Frames where the camera's acceleration peaks: where its move visibly changes. */
  kinks: number[];
};

const POSE: (keyof Pose)[] = ['x', 'y', 'zoom', 'tilt', 'turn', 'yaw'];
const SPATIAL = ['x', 'y', 'z', 'rx', 'ry', 'rz', 'scale'] as const;
const DEFAULTS: Record<string, number> = { z: 0, rx: 0, ry: 0, rz: 0, scale: 1, opacity: 1, yaw: 0 };

type Series = Record<string, number[]>;

function track(id: string, kind: Track['kind'], s: Series, fields: readonly string[], eps: number, extra: string[] = []): Track {
  const n = s[fields[0]].length;
  const vel = (f: string) => s[f].slice(1).map((v, i) => v - s[f][i]);
  const v = Object.fromEntries(fields.map((f) => [f, vel(f)]));
  const speed = (i: number) => Math.sqrt(fields.reduce((a, f) => a + v[f][i] ** 2, 0));
  const reversals: Track['reversals'] = [];
  for (const f of fields) {
    let sign = 0;
    v[f].forEach((d, i) => {
      if (Math.abs(d) < eps) return;
      const sg = Math.sign(d);
      if (sign !== 0 && sg !== sign) reversals.push({ field: f, frame: i });
      sign = sg;
    });
  }
  let moves = 0;
  let moving = false;
  let stillRun = 0;
  for (let i = 0; i < n - 1; i++) {
    if (speed(i) >= eps) {
      if (!moving && (moves === 0 || stillRun >= 2)) moves++;
      moving = true;
      stillRun = 0;
    } else {
      stillRun++;
      if (stillRun >= 2) moving = false;
    }
  }
  const still = [...fields, ...extra].every((f) => s[f].every((x) => Math.abs(x - s[f][0]) < eps));
  const peak = Math.max(0, ...Array.from({ length: n - 1 }, (_, i) => speed(i)));
  return { id, kind, start: n > 1 ? speed(0) : 0, end: n > 1 ? speed(n - 2) : 0, peak, reversals, moves, still };
}

/** Samples `view` over a shot and reports every computable motion check. `ok` is true when nothing failed. */
export function motionReport(view: ViewFn, opts: AuditOptions): Report {
  const { frames, fps, lead = 0, eps = 1e-4, rest = 0.05, beats = [], maxHold = 120 } = opts;
  const n = Math.max(3, Math.round(frames));
  const views = Array.from({ length: n }, (_, f) => view(f / fps + lead));
  const findings: Finding[] = [];

  // the camera
  let pose: Track | null = null;
  let kinks: number[] = [];
  if (views.every((v) => v.pose)) {
    const s: Series = Object.fromEntries(POSE.map((k) => [k, views.map((v) => (v.pose![k] as number | undefined) ?? DEFAULTS[k] ?? 0)]));
    pose = track('camera', 'pose', s, POSE, eps);
    const acc = (i: number) => Math.sqrt(POSE.reduce((a, k) => a + (s[k][i + 2] - 2 * s[k][i + 1] + s[k][i]) ** 2, 0));
    const a = Array.from({ length: n - 2 }, (_, i) => acc(i));
    const med = [...a].sort((p, q) => p - q)[Math.floor(a.length / 2)] ?? 0;
    kinks = a.flatMap((x, i) => (x > Math.max(eps, med * 4) && x >= (a[i - 1] ?? 0) && x >= (a[i + 1] ?? 0) ? [i + 1] : []));
    for (const b of beats) {
      const fb = (b - lead) * fps;
      const k = kinks.find((f) => Math.abs(f - fb) <= 2);
      if (k !== undefined) findings.push({ check: 'camera-on-beat', id: 'camera', detail: `the camera's move changes at frame ${k}, on the beat at ${b}s` });
    }
  }
  const poseMoves = pose !== null && !pose.still;

  // the layers, by id, in first-seen order
  const ids = [...new Set(views.flatMap((v) => v.layers.map((l) => l.id)))];
  const layers: Track[] = [];
  const series: Record<string, Series> = {};
  const holdLimit: Record<string, number> = {};
  for (const id of ids) {
    let last: Layer | undefined;
    const rows = views.map((v) => (last = v.layers.find((l) => l.id === id) ?? last));
    const first = rows.find(Boolean)!;
    const filled = rows.map((r) => r ?? first);
    const s: Series = Object.fromEntries(
      [...SPATIAL, 'opacity'].map((k) => [k, filled.map((l) => ((l as Record<string, unknown>)[k] as number | undefined) ?? DEFAULTS[k] ?? 0)]),
    );
    series[id] = s;
    const t = track(id, first.kind ?? 'object', s, SPATIAL, eps, ['opacity']);
    if (t.kind === 'stepped') {
      // a hold: a run of frames on which no field changes; k equal frames are on screen for k frame durations
      const fields = [...SPATIAL, 'opacity'];
      const changed = (f: number) => fields.some((k) => Math.abs(s[k][f] - s[k][f - 1]) >= eps);
      let [steps, run, longest, longestAt, runAt] = [0, 1, 1, 0, 0];
      for (let f = 1; f < n; f++) {
        if (changed(f)) {
          steps++;
          run = 1;
          runAt = f;
        } else run++;
        if (run > longest) [longest, longestAt] = [run, runAt];
      }
      Object.assign(t, { steps, hold: (1000 * longest) / fps, holdAt: longestAt });
      holdLimit[id] = first.maxHold ?? maxHold;
    }
    layers.push(t);
  }

  const name = (t: Track) => (t.kind === 'pose' ? 'the camera' : `${t.kind} "${t.id}"`);
  for (const t of [pose, ...layers]) {
    if (!t) continue;
    if (t.kind === 'stepped') {
      if (t.hold! > holdLimit[t.id])
        findings.push({ check: 'hold', id: t.id, detail: `${name(t)} holds for ${t.hold!.toFixed(0)} ms from frame ${t.holdAt} (limit ${holdLimit[t.id]} ms)` });
      continue;
    }
    if (t.kind === 'reveal') {
      if (t.reversals.length) findings.push({ check: 'reversal', id: t.id, detail: `${name(t)} reverses (${t.reversals.map((r) => `${r.field}@${r.frame}`).join(', ')})` });
      if (t.moves > 1) findings.push({ check: 'moves', id: t.id, detail: `${name(t)} makes ${t.moves} moves` });
      continue;
    }
    if (t.kind === 'object' && t.still) {
      if (poseMoves) findings.push({ check: 'static', id: t.id, detail: `${name(t)} is static while the camera moves` });
      else findings.push({ check: 'static', id: t.id, detail: `${name(t)} never moves` });
      continue;
    }
    if (t.kind === 'pose' && t.still) continue; // a locked-off camera is allowed; its layers carry the motion
    const slow = Math.max(eps, rest * t.peak);
    const pct = (v: number) => `${((100 * v) / (t.peak || 1)).toFixed(1)}% of its peak speed`;
    if (t.start < slow) findings.push({ check: 'start-at-rest', id: t.id, detail: `${name(t)} starts from rest (${pct(t.start)} on the first frame)` });
    if (t.end < slow) findings.push({ check: 'end-at-rest', id: t.id, detail: `${name(t)} has come to rest (${pct(t.end)} on the last frame): add a drift` });
    if (t.reversals.length) findings.push({ check: 'reversal', id: t.id, detail: `${name(t)} reverses or redirects (${t.reversals.map((r) => `${r.field}@${r.frame}`).join(', ')})` });
    if (t.moves > 1) findings.push({ check: 'moves', id: t.id, detail: `${name(t)} makes ${t.moves} moves` });
  }

  // content in progress at the cut
  const reveals = layers.filter((t) => t.kind === 'reveal' || t.kind === 'stepped');
  if (reveals.length) {
    const inFlight = reveals.some((t) => {
      const s = series[t.id];
      // within the first 0.1 s: typing lands a key every few frames, not on every one
      const w = Math.min(n - 1, Math.max(1, Math.round(0.1 * fps)));
      return [...SPATIAL, 'opacity'].some((k) => Math.abs(s[k][w] - s[k][0]) >= eps);
    });
    if (!inFlight) findings.push({ check: 'content-paused', id: 'content', detail: 'no reveal or stepped layer is in flight in the first 0.1 s: the content waits for the cut' });
  }

  // rigid groups
  const rigid: [string, string][] = [];
  const stepped = new Set(layers.filter((t) => t.kind === 'stepped').map((t) => t.id));
  for (let i = 0; i < ids.length; i++)
    for (let j = i + 1; j < ids.length; j++) {
      if (stepped.has(ids[i]) || stepped.has(ids[j])) continue;
      const [a, b] = [series[ids[i]], series[ids[j]]];
      let moved = false;
      let same = true;
      for (let f = 1; f < n && same; f++)
        for (const k of SPATIAL) {
          const [da, db] = [a[k][f] - a[k][f - 1], b[k][f] - b[k][f - 1]];
          if (Math.abs(da - db) >= eps) {
            same = false;
            break;
          }
          if (Math.abs(da) >= eps) moved = true;
        }
      if (same && moved) {
        rigid.push([ids[i], ids[j]]);
        findings.push({ check: 'rigid', id: `${ids[i]}+${ids[j]}`, detail: `"${ids[i]}" and "${ids[j]}" move as one: give each its own path` });
      }
    }

  // focus
  let racks = 0;
  let travel = 0;
  const fp = views.map((v) => v.focus);
  if (fp.every((x) => x !== undefined)) {
    const xy = fp.map((x) => (typeof x === 'number' ? [0, x] : x) as [number, number]);
    let moving = false;
    for (let i = 1; i < n; i++) {
      const d = Math.hypot(xy[i][0] - xy[i - 1][0], xy[i][1] - xy[i - 1][1]);
      travel += d;
      if (d >= eps && !moving) racks++;
      moving = d >= eps;
    }
  }

  return { ok: findings.length === 0, findings, pose, layers, rigid, focus: { racks, travel }, kinks };
}

/** The report as lines of text: one per finding, then a line per track. */
export function formatReport(r: Report): string {
  const f = (x: number) => x.toFixed(4);
  const lines = r.findings.map((x) => `FAIL ${x.check}: ${x.detail}`);
  for (const t of [r.pose, ...r.layers]) if (t) lines.push(`  ${t.kind} ${t.id}: start ${f(t.start)}, end ${f(t.end)}, peak ${f(t.peak)}, moves ${t.moves}, reversals ${t.reversals.length}${t.still ? ', still' : ''}${t.hold !== undefined ? `, ${t.steps} steps, longest hold ${t.hold.toFixed(0)} ms` : ''}`);
  lines.push(`  focus: ${r.focus.racks} racks, ${r.focus.travel.toFixed(0)} travel; camera kinks at frames [${r.kinks.join(', ')}]`);
  return lines.join('\n');
}
