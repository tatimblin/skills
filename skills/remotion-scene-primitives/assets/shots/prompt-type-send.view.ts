/**
 * Prompt type and send, the motion. Pure (no Remotion, no React): prompt-type-send.tsx renders it, scripts/test
 * audits it, and keyStrokes() (../keys) with the same arguments gives the key sounds.
 *
 * Invariants to keep if you copy and edit this file:
 * - Every time is on the shot clock `t` (seconds, frame 0 = `lead`). Characters land on keyFrames(text, start,
 *   cps, fps, seed, lead) and nowhere else, so keyStrokes() with the same arguments is exactly what is on screen.
 * - With the defaults the request is already typing at the cut (lead 1, start 0.45: a key lands on frame 1).
 * - The composer makes one slow push (`push`, linear), so the field is never parked while the type runs.
 * - Characters are reveals: each lands once; at `sendAt` the field clears and the posted bubble arrives.
 */
import type { View } from '../audit';
import { keyFrames, typedCount } from '../keys';
import { approach, lerp } from '../path';

export type PromptMotion = {
  /** The whole request, the concatenation of the composer's runs. */
  text: string;
  /** Shot-clock seconds of the first key, and characters per second (12-15 for a person). */
  start: number;
  cps: number;
  seed: string;
  /** Shot-clock seconds the request is sent; null to never send. */
  sendAt: number | null;
  /** The composer's scale at t = 0 and on the last frame: one slow linear push. */
  push: [number, number];
  fps: number;
  seconds: number;
  lead: number;
};

export const defaults: PromptMotion = {
  text: 'Draft the release notes',
  start: 0.45,
  // ≈6.5 chars/s effective once spaces pause: keyboard-sounds' `fluent`. Above ≈10 is not human; to shorten the
  // beat, cut the middle of the line or speed the whole shot up under a speed badge.
  cps: 7,
  seed: 'type',
  sendAt: 4.6,
  push: [1, 1.04],
  fps: 30,
  seconds: 4.2,
  lead: 1,
};

/** The composer, one reveal per character, and the posted bubble. `typed` is how many characters show. */
export function view(t: number, props: Partial<PromptMotion> = {}): View & { typed: number; sent: boolean; frames: number[] } {
  const p = { ...defaults, ...props };
  const frames = keyFrames(p.text, p.start, p.cps, p.fps, p.seed, p.lead);
  const frame = Math.round((t - p.lead) * p.fps);
  const sent = p.sendAt !== null && t >= p.sendAt;
  const typed = typedCount(frames, frame);
  const posted = p.sendAt === null ? 0 : approach(t, p.sendAt, 0.15);
  return {
    typed,
    sent,
    frames,
    layers: [
      { id: 'composer', x: 0, y: 0, scale: lerp(t / (p.seconds + p.lead), p.push[0], p.push[1]) },
      ...[...p.text].map((_, i) => ({ id: `c${i}`, x: 0, y: 0, opacity: !sent && i < typed ? 1 : 0, kind: 'reveal' as const })),
      { id: 'posted', x: 0, y: (1 - posted) * 20, opacity: posted, kind: 'reveal' as const },
    ],
  };
}
