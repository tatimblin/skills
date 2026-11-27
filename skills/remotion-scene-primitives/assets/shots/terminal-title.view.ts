/**
 * Terminal title, the motion: mono caps typed line by line with a block cursor, each held, then cleared. Pure (no
 * Remotion, no React): terminal-title.tsx renders it, and keyStrokes() (../keys) per line gives the key sounds.
 *
 * Invariants to keep if you copy and edit this file:
 * - Every time is on the shot clock `t` (seconds, frame 0 = `lead`). Line i's characters land on
 *   keyFrames(line, lineStart(i), cps, fps, `${seed}-${i}`, lead) and nowhere else (`schedule()` gives them), so
 *   keyStrokes() with the same arguments is exactly what is on screen.
 * - With the defaults the first line is already typing at the cut.
 * - A line clears instantly when the next begins; the type itself is a slow linear push (`push`).
 */
import type { View } from '../audit';
import { keyFrames, typedCount } from '../keys';
import { lerp } from '../path';

export type TerminalTitleMotion = {
  lines: string[];
  cps: number;
  /** Seconds each line holds once typed. */
  hold: number;
  /** Shot-clock seconds of the first key. */
  start: number;
  seed: string;
  /** The type's scale at t = 0 and on the last frame. */
  push: [number, number];
  fps: number;
  seconds: number;
  lead: number;
};

export const defaults: TerminalTitleMotion = {
  lines: ['FEATURE', 'AVAILABLE NOW'],
  cps: 11,
  hold: 1,
  start: 0.65,
  seed: 'title',
  push: [1, 1.03],
  fps: 30,
  seconds: 3.2,
  lead: 1,
};

/** Each line's start (shot-clock seconds) and key frames: the one schedule picture and sound share. */
export function schedule(props: Partial<TerminalTitleMotion> = {}): { start: number; frames: number[] }[] {
  const p = { ...defaults, ...props };
  const out: { start: number; frames: number[] }[] = [];
  let s = p.start;
  p.lines.forEach((line, i) => {
    const frames = keyFrames(line, s, p.cps, p.fps, `${p.seed}-${i}`, p.lead);
    out.push({ start: s, frames });
    const last = frames.length ? frames[frames.length - 1] / p.fps + p.lead : s;
    s = last + 1 / p.cps + p.hold;
  });
  return out;
}

export function view(t: number, props: Partial<TerminalTitleMotion> = {}): View & { line: number; typed: number; local: number } {
  const p = { ...defaults, ...props };
  const sched = schedule(p);
  const frame = Math.round((t - p.lead) * p.fps);
  let line = 0;
  while (line < sched.length - 1 && t >= sched[line + 1].start) line++;
  const typed = typedCount(sched[line].frames, frame);
  return {
    line,
    typed,
    local: t - sched[line].start,
    layers: [
      { id: 'type', x: 0, y: 0, scale: lerp(t / (p.seconds + p.lead), p.push[0], p.push[1]) },
      ...p.lines.flatMap((l, i) => [...l].map((_, j) => ({ id: `l${i}c${j}`, x: 0, y: 0, opacity: i === line && j < typed ? 1 : 0, kind: 'reveal' as const }))),
    ],
  };
}
