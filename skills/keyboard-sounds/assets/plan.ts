/**
 * The core of keyboard-sounds: turn key strokes into a list of clips to play, with no framework. Each stroke plays
 * its key's press clip at its time and the key's release clip after its dwell: the stroke's own `hold` when it has
 * one, else a seeded draw from the measured dwell (median 100 ms for letters, 75 Backspace, 115 Enter, 180 Shift,
 * × exp(0.25·N), clamped to 45–250 ms). Releases may land after the next press, as real ones do. Every adapter
 * (KeyClicks for Remotion, scripts/mix-keys.mjs for any video) renders this list and adds nothing of its own.
 *
 * Pure and deterministic: the same strokes, pack and options always give the same clips. Erasable TypeScript only,
 * so node 22.18+ can import it directly.
 */
import type { KeyStroke } from './keycodes';

export type PlanOptions = {
  /** Frames per second, needed when a stroke gives `frame` rather than `t`. */
  fps?: number;
  /** Mix level of the presses, 0–1 (default 0.7). Releases play at 80% of their press. */
  volume?: number;
  /** How much each press's loudness varies: levels fall in [1 − spread, 1] of `volume` (default 0.2). Space and Enter always play at full `volume`. */
  spread?: number;
  /** Press-to-release ms, [min, max] uniform, for strokes without their own `hold` (default: the dwell model). */
  hold?: [number, number];
  /** Any string; the same seed gives the same levels and holds (default 'keys'). */
  seed?: string;
  /** The code played when the pack has no clip for a stroke's code, or the code is 'Unidentified' (default 'KeyJ'). */
  fallback?: string;
};

/** One clip to play: `file` is relative to the pack folder, `t` is seconds from the strokes' zero. */
export type Click = { t: number; file: string; gain: number; code: string; edge: 'down' | 'up' };

/**
 * What a pack has: its keys.json (or any object with its `codes` and `silent`), its `codes` list, or null when
 * unknown (every code is assumed to exist). `silent` names clips cut-pack.mjs found silent, as "<Code>-down" or
 * "<Code>-up".
 */
export type PackCodes = { codes?: string[] | null; silent?: string[] } | string[] | null;

const FULL = new Set(['Space', 'Enter']);

/** Median dwell (press to release) in ms by code, from the 136M-keystrokes study; others use 100. */
export const DWELL: Readonly<Record<string, number>> = { Backspace: 75, Enter: 115, ShiftLeft: 180, ShiftRight: 180 };

function hash(s: string): number {
  let h = 0x811c9dc5;
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 0x01000193) >>> 0;
  }
  return h >>> 0;
}

/** A number in [0, 1) from a string, the same every time (one mulberry32 step on its FNV-1a hash). */
export function random01(key: string): number {
  let t = (hash(key) + 0x6d2b79f5) >>> 0;
  t = Math.imul(t ^ (t >>> 15), t | 1);
  t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}

/**
 * A seeded dwell in ms for `code`: its DWELL median (100 by default) × exp(σ·N), σ 0.25 (0.18 for Space),
 * clamped to 45–250. `key` seeds it (two random01 draws).
 */
export function dwellFor(code: string, key: string): number {
  const n = Math.sqrt(-2 * Math.log(1 - random01(`${key}-a`))) * Math.cos(2 * Math.PI * random01(`${key}-b`));
  const v = (DWELL[code] ?? 100) * Math.exp((code === 'Space' ? 0.18 : 0.25) * n);
  return Math.min(250, Math.max(45, v));
}

/** The time of a stroke in seconds: `t` if given, else `frame / fps`. Throws when it has neither, or a frame without an fps. */
export function strokeTime(s: KeyStroke, fps?: number): number {
  if (typeof s.t === 'number') return s.t;
  if (typeof s.frame === 'number') {
    if (!fps) throw new Error(`a stroke at frame ${s.frame} needs opts.fps`);
    return s.frame / fps;
  }
  throw new Error(`a stroke (${s.code}) has neither t nor frame`);
}

/**
 * Plan the press and release clips for `strokes`, two per stroke (one when the release is silent), in stroke order.
 * The release lands the stroke's `hold` after the press, else a draw from `opts.hold`, else the dwell model (dwellFor).
 * A code the pack lacks (or 'Unidentified') plays `fallback` instead; `Click.code` is the code actually played.
 * Silent clips (the pack's `silent`): a code whose press is silent counts as missing and plays `fallback`; a silent
 * release is skipped, so that stroke has a press only. Nothing is substituted for it: a borrowed release would be
 * another key's sound.
 */
export function planClicks(strokes: KeyStroke[], pack: PackCodes, opts: PlanOptions = {}): Click[] {
  const { fps, volume = 0.7, spread = 0.2, hold, seed = 'keys', fallback = 'KeyJ' } = opts;
  const list = pack === null ? null : Array.isArray(pack) ? pack : (pack.codes ?? null);
  const quiet = new Set(pack !== null && !Array.isArray(pack) ? (pack.silent ?? []) : []);
  const have = list ? new Set(list) : null;
  const missing = (c: string): boolean => c === 'Unidentified' || (have !== null && !have.has(c)) || quiet.has(`${c}-down`);
  const out: Click[] = [];
  strokes.forEach((s, i) => {
    const t = strokeTime(s, fps);
    const code = missing(s.code) ? fallback : s.code;
    const r = (k: string): number => random01(`${seed}-${i}-${k}`);
    const gain = volume * (FULL.has(code) ? 1 : 1 - spread * r('level'));
    const ms = typeof s.hold === 'number' ? s.hold
      : hold ? hold[0] + r('hold') * (hold[1] - hold[0])
        : dwellFor(s.code, `${seed}-${i}-hold`);
    const held = ms / 1000;
    out.push({ t, file: `${code}-down.wav`, gain, code, edge: 'down' });
    if (!quiet.has(`${code}-up`)) out.push({ t: t + held, file: `${code}-up.wav`, gain: gain * 0.8, code, edge: 'up' });
  });
  return out;
}
