/**
 * Agent status, the motion: status lines swapping, a dot spinner, an honest timer. Pure (no Remotion, no React):
 * agent-status.tsx renders it, scripts/test audits it.
 *
 * Invariants to keep if you copy and edit this file:
 * - Every time is on the shot clock `t` (seconds, frame 0 = `lead`): step i swaps in at `start + i * every`; with
 *   the defaults a swap is landing at the cut and the timer already reads the lead.
 * - The spinner turns at one speed for the whole shot (it never stops while the agent works).
 * - Steps are reveals: each fades and rises in once; the timer is elapsed time × `rate`, never a made-up number.
 */
import type { View } from '../audit';
import { ramp } from '../path';
import { EASE } from '../tokens';

export type StatusMotion = {
  /** How many status lines (the component uses its steps' length). */
  count: number;
  /** Shot-clock seconds of the first swap, and between swaps. */
  start: number;
  every: number;
  /** Real seconds shown per film second: 1 real time, or real duration over shown duration for a compressed wait. */
  rate: number;
  /** The timer's reading at t = 0. */
  timerFrom: number;
  /** Spinner steps per second (one dot lit at a time, 9 dots). */
  spin: number;
  seconds: number;
  lead: number;
};

export const defaults: StatusMotion = { count: 3, start: 0.9, every: 1.5, rate: 1, timerFrom: 0, spin: 7.5, seconds: 4.5, lead: 1 };

/** The current step, each step as a reveal, the spinner as a turning layer (rz deg; 40° per dot) and the timer. */
export function view(t: number, props: Partial<StatusMotion> = {}): View & { step: number; secs: number; lit: number } {
  const p = { ...defaults, ...props };
  const step = Math.max(0, Math.min(p.count - 1, Math.floor((t - p.start) / p.every)));
  const rz = t * p.spin * 40;
  return {
    step,
    secs: Math.floor(p.timerFrom + t * p.rate),
    lit: Math.floor(rz / 40) % 9,
    layers: [
      { id: 'spinner', x: 0, y: 0, rz },
      ...Array.from({ length: p.count }, (_, i) => {
        const k = EASE.out(ramp(t, p.start + i * p.every, p.start + i * p.every + 0.25));
        const shown = i === step ? k : 0;
        return { id: `step${i}`, x: 0, y: (1 - k) * 6, opacity: shown, kind: 'reveal' as const };
      }),
    ],
  };
}
