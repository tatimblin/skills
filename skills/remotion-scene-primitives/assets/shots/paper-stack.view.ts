/**
 * Paper stack (same-size sheets overlapping like paper, each on its own path), the motion. Pure (no Remotion, no
 * React): paper-stack.tsx renders it, scripts/test audits it.
 *
 * Invariants to keep if you copy and edit this file:
 * - The shot clock `t` (seconds, frame 0 = `lead`) drives every sheet and the camera. A sheet is at `at` on clock 0,
 *   drifts linearly (`drift`, per second) and, with `enter`, carries an offset that decays from clock 0 and never
 *   quite settles: at the cut it is a second into its arrival.
 * - Give no two sheets the same drift (no rigid group), and make each drift big enough to read on the last frame.
 * - The camera pushes slowly on its own (`push`), so three things move, each its own way.
 */
import type { View } from '../audit';

type Motion = { x?: number; y?: number; z?: number; rx?: number; ry?: number; rz?: number };

export type SheetMotion = {
  /** Where the sheet is on the shot clock's 0 (px on the stage, degrees). */
  at: Motion;
  /** Its own drift, per second. */
  drift?: Motion;
  /** An offset that decays from clock 0 (time constant `tau`, s): the sheet's arrival. */
  enter?: Motion & { tau: number };
  /** For a sheet beneath: darken (0-1) and soften (px) its content. */
  dim?: number;
  soft?: number;
};

export type PaperMotion = {
  sheets: SheetMotion[];
  /** Sheet size, px (the same crop for all). */
  w: number;
  h: number;
  /** The stage camera: angles (deg), zoom, and its push (zoom per second). */
  tilt: number;
  turn: number;
  zoom: number;
  push: number;
  seconds: number;
  lead: number;
};

export const defaults: PaperMotion = {
  sheets: [
    { at: { x: -70, y: -170 }, drift: { y: -18, z: -30, rz: -0.8 }, dim: 0.35, soft: 1.5 },
    { at: { x: 90, y: 150, z: 30, rz: 3 }, drift: { x: 26, y: 8, rz: 0.9, ry: -2.5 }, enter: { y: -700, z: 500, rz: -8, tau: 0.8 } },
  ],
  w: 720,
  h: 980,
  tilt: 22,
  turn: -8,
  zoom: 0.95,
  push: 0.01,
  seconds: 4,
  lead: 1,
};

const KEYS = ['x', 'y', 'z', 'rx', 'ry', 'rz'] as const;

export function view(t: number, props: Partial<PaperMotion> = {}): View {
  const p = { ...defaults, ...props };
  return {
    pose: { x: 0, y: 0, zoom: p.zoom * (1 + p.push * t), tilt: p.tilt, turn: p.turn, yaw: 0 },
    layers: p.sheets.map((sh, i) => {
      const decay = sh.enter ? Math.exp(-Math.max(0, t) / sh.enter.tau) : 0;
      const v = Object.fromEntries(KEYS.map((k) => [k, (sh.at[k] ?? 0) + (sh.drift?.[k] ?? 0) * t + (sh.enter?.[k] ?? 0) * decay])) as Record<(typeof KEYS)[number], number>;
      return { id: `sheet${i}`, ...v };
    }),
  };
}
