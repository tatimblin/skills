/**
 * Chat on black, the motion: replies arrive as blurred ghosts and sharpen while the stack glides up to keep the
 * newest message near the anchor. Pure (no Remotion, no React): chat-stream.tsx renders it, scripts/test audits it.
 *
 * Invariants to keep if you copy and edit this file:
 * - Every time is on the shot clock `t` (seconds, frame 0 = `lead`): with the defaults the first reply is mid-entry
 *   at the cut.
 * - The stack is one object making one move: a monotone spline through the arrivals' scroll targets (carry ends)
 *   plus a slow `drift`, so it never eases from rest, never stops between replies and never reverses.
 * - Messages are reveals: each arrives once (opacity 0.3 -> 1, blur 12 -> 0, ease-out) and stays where it is in
 *   the stack; only the stack moves.
 */
import type { View } from '../audit';
import { ramp, spline, type Key } from '../path';
import { EASE } from '../tokens';

/** A message's arrival time (shot clock, s) and its height in px. */
export type MsgTiming = { at: number; height: number };

export type ChatMotion = {
  messages: MsgTiming[];
  /** Where the newest message's top settles, px from the frame's top. */
  anchor: number;
  /** The column's top edge in the frame, px, and the gap between messages. */
  top: number;
  gap: number;
  /** Seconds a reply takes to sharpen, and the stack's push after each arrival. */
  entry: number;
  push: number;
  /** The stack's own slow climb, px/s, so it is never parked between replies. */
  drift: number;
  seconds: number;
  lead: number;
};

export const defaults: ChatMotion = {
  messages: [
    { at: 0, height: 160 },
    { at: 0.8, height: 210 },
    { at: 3.8, height: 210 },
    { at: 6.8, height: 210 },
  ],
  anchor: 460,
  top: 120,
  gap: 28,
  entry: 0.7,
  push: 0.6,
  drift: 8,
  seconds: 8,
  lead: 1,
};

/** Each message's top inside the stack, px. */
export const stackTops = (p: Pick<ChatMotion, 'messages' | 'gap'>): number[] =>
  p.messages.map((_, i) => p.messages.slice(0, i).reduce((s, m) => s + m.height + p.gap, 0));

/** A message's arrival (0-1) at `t`, -1 before it has arrived. */
export const arrival = (t: number, at: number, entry: number): number => (t < at ? -1 : EASE.out(ramp(t, at, at + entry)));

export function view(t: number, props: Partial<ChatMotion> = {}): View {
  const p = { ...defaults, ...props };
  const tops = stackTops(p);
  // the scroll that puts message i's top at the anchor, reached `push` seconds after it arrives
  const keys: Key<number>[] = [[(p.messages[0]?.at ?? 0) - p.push, 0]];
  p.messages.forEach((m, i) => {
    const v = Math.max(0, p.top + tops[i] - p.anchor);
    const k = m.at + p.push;
    if (k > keys[keys.length - 1][0] + 0.05 && v > keys[keys.length - 1][1]) keys.push([k, v]);
  });
  const scroll = (keys.length > 1 ? spline(t, keys, 'carry') : 0) + p.drift * t;
  return {
    layers: [
      { id: 'stack', x: 0, y: -scroll },
      ...p.messages.map((m, i) => {
        const a = arrival(t, m.at, p.entry);
        return { id: `msg${i}`, x: 0, y: tops[i], opacity: a < 0 ? 0 : 0.3 + 0.7 * a, kind: 'reveal' as const };
      }),
    ],
  };
}
