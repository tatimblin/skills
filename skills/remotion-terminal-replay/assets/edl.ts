/**
 * Edit decision lists: which stretches of a take play, and how fast. An edit is an ordered list of segments
 * [from, to) in source time, keyed off the take's markers and screens, each played at a speed (1 = real time),
 * squeezed to fit a number of output seconds, or held as a still. Anything between segments is cut. The resolved
 * edit maps every output frame to a source time (sourceTime), which is what the screens replay, and every source
 * time back to an output frame (outputFrame), which is how logged keys become key sounds (keystrokes.ts). rowAt
 * and followRow find a line on a screen, for cameras and focus bands. Pure: no Remotion imports.
 */
import { frameAt, frameText, type Take } from './capture';
import { rowText, screenRows, stripAnsi } from './ansi';

/**
 * Where a segment starts or ends:
 *  - "typed"                 the first marker whose beat is "typed"; "start" and "end" are reserved: the take's
 *                            first and last moment (0 and take.end), never markers (take.mark refuses them)
 *  - "typed+2.5s", "x-800ms" offset from it
 *  - { t: 12000 }            an absolute source time (ms)
 *  - { beat, offset? }       the same as the string form (offset in ms)
 *  - { after, session, text, offset? }   the first frame of `session` at or after anchor `after` where `text` (or
 *                            any of several) shows more often than on the frame before: "when X appears on screen",
 *                            robust to how long a real program took, and to the same text already being there
 *  - { any: [a, b, …] }      the first of several that the take has (a text anchor, then a marker as a fallback)
 */
export type Anchor =
  | string
  | { t: number }
  | { any: Anchor[] }
  | { beat: string; offset?: number }
  | { after: Anchor; session: string; text: string | string[]; offset?: number };

export type Segment = {
  id: string;
  from: Anchor;
  /** not needed with `hold` */
  to?: Anchor;
  /** freeze on `from` for this many output seconds */
  hold?: number;
  /** playback rate; default 1 */
  speed?: number;
  /** squeeze to this many output seconds (never slower than 1×); wins over speed */
  fit?: number;
  /** model time (a program thinking, a build running): SpeedBadge shows over it, and only over it */
  model?: boolean;
  /** caption text; defaults to the caption of the latest marker at `from` */
  caption?: string;
};

export type Edit<S extends Segment = Segment> = { segments: S[] };

export type ResolvedSegment<S extends Segment = Segment> = S & {
  srcStart: number;
  srcEnd: number;
  /** source ms per output ms; 0 for a hold */
  rate: number;
  /** output frame the segment starts on, from the edit's start */
  outStart: number;
  outFrames: number;
  captionText: string;
};

export type ResolvedEdit<S extends Segment = Segment> = { segments: ResolvedSegment<S>[]; frames: number; warnings: string[] };

const OFFSET = /^(.*?)([+-]\d+(?:\.\d+)?)(ms|s)$/;

function occurrences(ansi: string, texts: string[]): number {
  const s = stripAnsi(ansi);
  let n = 0;
  for (const t of texts) for (let i = s.indexOf(t); i >= 0; i = s.indexOf(t, i + t.length)) n++;
  return n;
}

/** An anchor's source time (ms), or null when the take has no such moment. */
export function resolveAnchor(take: Take, a: Anchor): number | null {
  if (typeof a === 'string') {
    const m = OFFSET.exec(a);
    if (m) {
      const base = resolveAnchor(take, m[1]);
      return base == null ? null : base + parseFloat(m[2]) * (m[3] === 's' ? 1000 : 1);
    }
    if (a === 'start') return 0;
    if (a === 'end') return take.end;
    const mk = take.markers.find((k) => k.beat === a);
    return mk ? mk.t : null;
  }
  if ('t' in a) return a.t;
  if ('any' in a) {
    for (const x of a.any) {
      const r = resolveAnchor(take, x);
      if (r != null) return r;
    }
    return null;
  }
  if ('beat' in a) {
    const base = resolveAnchor(take, a.beat);
    return base == null ? null : base + (a.offset || 0);
  }
  const from = resolveAnchor(take, a.after);
  if (from == null) return null;
  const fs = take.frames[a.session] || [];
  const texts = Array.isArray(a.text) ? a.text : [a.text];
  for (let i = 0; i < fs.length; i++) {
    if (fs[i].t < from) continue;
    const before = i > 0 ? occurrences(fs[i - 1].ansi, texts) : 0;
    if (occurrences(fs[i].ansi, texts) > before) return fs[i].t + (a.offset || 0);
  }
  return null;
}

const describe = (a: Anchor) => (typeof a === 'string' ? a : JSON.stringify(a));

/** Resolve every segment against the take. A segment whose anchors are missing is skipped with a warning. */
export function resolveEdit<S extends Segment>(take: Take, edit: Edit<S>, fps: number): ResolvedEdit<S> {
  const warnings: string[] = [];
  const segments: ResolvedSegment<S>[] = [];
  let out = 0;
  const captionAt = (t: number) => [...take.markers].reverse().find((k) => k.t <= t + 1)?.caption ?? '';
  for (const seg of edit.segments) {
    const a = resolveAnchor(take, seg.from);
    if (seg.hold) {
      if (a == null) {
        warnings.push(`segment ${seg.id}: no anchor ${describe(seg.from)} in take ${take.name}; skipped`);
        continue;
      }
      const outFrames = Math.max(1, Math.round(seg.hold * fps));
      segments.push({ ...seg, srcStart: a, srcEnd: a, rate: 0, outStart: out, outFrames, captionText: seg.caption ?? captionAt(a) });
      out += outFrames;
      continue;
    }
    const b = seg.to == null ? null : resolveAnchor(take, seg.to);
    if (a == null || b == null) {
      warnings.push(`segment ${seg.id}: no anchor ${a == null ? describe(seg.from) : describe(seg.to ?? '(none)')} in take ${take.name}; skipped`);
      continue;
    }
    if (b <= a) {
      warnings.push(`segment ${seg.id}: ends (${b} ms) before it starts (${a} ms); skipped`);
      continue;
    }
    const len = b - a;
    const rate = seg.fit ? Math.max(1, len / (seg.fit * 1000)) : seg.speed || 1;
    const outFrames = Math.max(1, Math.round((len / rate / 1000) * fps));
    segments.push({ ...seg, srcStart: a, srcEnd: b, rate, outStart: out, outFrames, captionText: seg.caption ?? captionAt(a) });
    out += outFrames;
  }
  for (const w of warnings) console.warn('[edl] ' + w);
  return { segments, frames: Math.max(1, out), warnings };
}

/** The segment playing at output frame f (clamped to the first/last). */
export function segmentAt<S extends Segment>(edit: ResolvedEdit<S>, f: number): { seg: ResolvedSegment<S>; index: number } {
  const segs = edit.segments;
  if (!segs.length) throw new Error('empty edit: no segment resolved against this take');
  let i = 0;
  while (i < segs.length - 1 && f >= segs[i + 1].outStart) i++;
  return { seg: segs[i], index: i };
}

/** Source time (ms) shown at output frame f. */
export function sourceTime(edit: ResolvedEdit, f: number, fps: number): number {
  const { seg } = segmentAt(edit, f);
  if (seg.rate === 0) return seg.srcStart;
  const local = Math.max(0, Math.min(seg.outFrames, f - seg.outStart));
  return Math.min(seg.srcEnd, seg.srcStart + (local / fps) * 1000 * seg.rate);
}

/** The output frame at which source time t plays, and that segment's rate; null if t was cut (or only held). */
export function outputFrame(edit: ResolvedEdit, t: number, fps: number): { frame: number; rate: number; model: boolean } | null {
  for (const s of edit.segments) {
    if (s.rate === 0) continue;
    if (t >= s.srcStart && t < s.srcEnd) {
      // + 1e-6: a source time sourceTime() produced maps back to its own frame despite float error
      return { frame: s.outStart + Math.floor(((t - s.srcStart) / s.rate / 1000) * fps + 1e-6), rate: s.rate, model: !!s.model };
    }
  }
  return null;
}

const warned = new Set<string>();

/**
 * The output frame at which anchor `a` plays, for keying a camera or a card to a beat. Null, with a warning, when
 * the take has no such moment or the edit cut it: never fall back to 0 or a shot's start in silence. A hold's anchor
 * maps to the hold's first frame; a segment's `to` maps to the frame after its last. Each warning goes into
 * `warnings` when given, and to console.warn once per message.
 */
export function anchorFrame(take: Take, edit: ResolvedEdit, a: Anchor, fps: number, warnings?: string[]): number | null {
  const say = (w: string): null => {
    warnings?.push(w);
    if (!warned.has(w)) {
      warned.add(w);
      console.warn('[edl] ' + w);
    }
    return null;
  };
  const src = resolveAnchor(take, a);
  if (src == null) return say(`anchor ${describe(a)}: not in take ${take.name}`);
  const o = outputFrame(edit, src, fps);
  if (o) return o.frame;
  const held = edit.segments.find((s) => s.rate === 0 && s.srcStart === src);
  if (held) return held.outStart;
  const ends = edit.segments.find((s) => s.rate > 0 && s.srcEnd === src);
  if (ends) return ends.outStart + ends.outFrames;
  return say(`anchor ${describe(a)} at ${(src / 1000).toFixed(2)} s falls in cut time; it has no output frame`);
}

/** The row (0-based) of `session`'s screen holding `text` near the end of a segment, or null: for cameras. */
export function findRow(take: Take, session: string, seg: { srcStart: number; srcEnd: number }, text: string | string[], times?: number[]): number | null {
  const rows = take.meta.sessions[session]?.rows;
  for (const want of Array.isArray(text) ? text : [text]) {
    for (const t of times ?? [seg.srcEnd - 1, (seg.srcStart + seg.srcEnd) / 2, seg.srcStart]) {
      const f = frameAt(take, session, t);
      if (!f) continue;
      const r = screenRows(f.ansi, rows);
      for (let i = r.length - 1; i >= 0; i--) if (rowText(r[i]).includes(want)) return i;
    }
  }
  return null;
}

/** What a row helper looks for: a regex tested on a row's plain text, a substring, or a predicate. */
export type RowMatch = RegExp | string | ((text: string, row: number) => boolean);

const rowTest = (m: RowMatch): ((text: string, row: number) => boolean) =>
  typeof m === 'string' ? (s) => s.includes(m) : m instanceof RegExp ? (s) => new RegExp(m.source, m.flags.replace(/[gy]/g, '')).test(s) : m;

/**
 * The row (0-based) of `session`'s screen at source time `t` whose plain text matches, or null. The first match from
 * the top, or the last with `{ last: true }` (the newest line of a scrolling log, a prompt at the bottom).
 */
export function rowAt(take: Take, session: string, t: number, match: RowMatch, opts: { last?: boolean } = {}): number | null {
  const f = frameAt(take, session, t);
  if (!f) return null;
  const rows = frameText(take, f);
  const ok = rowTest(match);
  if (opts.last) {
    for (let i = rows.length - 1; i >= 0; i--) if (ok(rows[i], i)) return i;
    return null;
  }
  const i = rows.findIndex((s, n) => ok(s, n));
  return i < 0 ? null : i;
}

export type FollowRowOptions = {
  /** Source ms to start following from (the shot's first segment's srcStart). Default 0. */
  from?: number;
  /** ms each move to a new row takes. Default 200. */
  ease?: number;
  /** Easing over a move, 0..1 -> 0..1. Default ease-in-out cubic. */
  easing?: (p: number) => number;
  /** Follow the last matching row instead of the first. */
  last?: boolean;
};

const easeInOutCubic = (p: number) => (p < 0.5 ? 4 * p * p * p : 1 - Math.pow(-2 * p + 2, 3) / 2);

/**
 * A row position (fractional) that follows the row matching `match` at source time `t`, for a camera or a focus
 * band that tracks a line as it scrolls. Whenever the matched row changes on a captured frame, it eases from where it
 * was at that moment to the new row over `ease` ms, so a second move mid-ease never jumps. It starts on the row
 * matched at `from` (or snaps to the first row matched after it), and is null while nothing has matched yet. Pure
 * on (t, from): the same source time always gives the same row, so trims never jump it.
 */
export function followRow(take: Take, session: string, t: number, match: RowMatch, opts: FollowRowOptions = {}): number | null {
  const { from = 0, ease = 200, easing = easeInOutCubic, last = false } = opts;
  const o = { last };
  const progress = (dt: number) => (ease <= 0 ? 1 : easing(Math.max(0, Math.min(1, dt / ease))));
  let cur = rowAt(take, session, from, match, o);
  let prev = cur;
  let since = from;
  for (const f of take.frames[session] ?? []) {
    if (f.t <= from) continue;
    if (f.t > t) break;
    const r = rowAt(take, session, f.t, match, o);
    if (r == null || r === cur) continue;
    if (cur == null || prev == null) {
      prev = cur = r;
    } else {
      prev = prev + (cur - prev) * progress(f.t - since);
      cur = r;
    }
    since = f.t;
  }
  if (cur == null || prev == null) return null;
  return prev + (cur - prev) * progress(t - since);
}
