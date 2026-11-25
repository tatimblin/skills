import React from 'react';

/**
 * Block elements (U+2580-259F) and light box-drawing lines as rectangles in a unit cell ([x, y, w, h], 0-1).
 * Terminals draw these as shapes, not font glyphs, so neighbouring cells meet exactly. Drawn as glyphs on a
 * fractional cell grid (13.2 px cells, a scaled plane) they leave hairline seams between cells.
 */
export type Rect = [number, number, number, number];

const UL: Rect = [0, 0, 0.5, 0.5];
const UR: Rect = [0.5, 0, 0.5, 0.5];
const LL: Rect = [0, 0.5, 0.5, 0.5];
const LR: Rect = [0.5, 0.5, 0.5, 0.5];

const BLOCKS: Record<string, Rect[]> = {
  '▀': [[0, 0, 1, 0.5]],
  '▄': [[0, 0.5, 1, 0.5]],
  '█': [[0, 0, 1, 1]],
  '▌': [[0, 0, 0.5, 1]],
  '▐': [[0.5, 0, 0.5, 1]],
  '▔': [[0, 0, 1, 0.125]],
  '▕': [[0.875, 0, 0.125, 1]],
  '▖': [LL],
  '▗': [LR],
  '▘': [UL],
  '▝': [UR],
  '▙': [UL, LL, LR],
  '▚': [UL, LR],
  '▛': [UL, UR, LL],
  '▜': [UL, UR, LR],
  '▞': [UR, LL],
  '▟': [UR, LL, LR],
};
// Lower eighths ▁-▇ and left eighths ▉-▏.
for (let i = 1; i <= 7; i++) {
  BLOCKS[String.fromCodePoint(0x2580 + i)] = [[0, 1 - i / 8, 1, i / 8]];
  BLOCKS[String.fromCodePoint(0x2590 - i)] = [[0, 0, i / 8, 1]];
}

/** Light lines: `h` spans the cell's middle row, `v` its middle column. */
const LINES: Record<string, { h?: [number, number]; v?: [number, number] }> = {
  '─': { h: [0, 1] },
  '│': { v: [0, 1] },
  '┌': { h: [0.5, 1], v: [0.5, 1] },
  '┐': { h: [0, 0.5], v: [0.5, 1] },
  '└': { h: [0.5, 1], v: [0, 0.5] },
  '┘': { h: [0, 0.5], v: [0, 0.5] },
  '├': { h: [0.5, 1], v: [0, 1] },
  '┤': { h: [0, 0.5], v: [0, 1] },
  '┬': { h: [0, 1], v: [0.5, 1] },
  '┴': { h: [0, 1], v: [0, 0.5] },
  '┼': { h: [0, 1], v: [0, 1] },
};

/** The rects to draw for `ch` in a w x h px cell, or null when it is ordinary text (render it as a glyph). */
export function shape(ch: string, w: number, h: number, stroke: number): Rect[] | null {
  const b = BLOCKS[ch];
  if (b) return b.map(([x, y, rw, rh]) => [x * w, y * h, rw * w, rh * h]);
  const l = LINES[ch];
  if (!l) return null;
  const out: Rect[] = [];
  if (l.h) out.push([l.h[0] * w, h / 2 - stroke / 2, (l.h[1] - l.h[0]) * w, stroke]);
  if (l.v) out.push([w / 2 - stroke / 2, l.v[0] * h, stroke, (l.v[1] - l.v[0]) * h]);
  return out;
}

/** Overlap between neighbouring rects, px, so anti-aliased edges never leave a seam. */
const BLEED = 0.6;

type Props = { ch: string; left: number; top: number; w: number; h: number; color: string; stroke?: number };

/** One cell of block art, drawn as rects with a small bleed. Returns null for non-block characters. */
export const BlockGlyph: React.FC<Props> = ({ ch, left, top, w, h, color, stroke = 1.5 }) => {
  const rects = shape(ch, w, h, stroke);
  if (!rects) return null;
  return (
    <div style={{ position: 'absolute', left, top, width: w, height: h }}>
      {rects.map(([x, y, rw, rh], i) => (
        <div
          key={i}
          style={{ position: 'absolute', left: x - BLEED / 2, top: y - BLEED / 2, width: rw + BLEED, height: rh + BLEED, background: color }}
        />
      ))}
    </div>
  );
};
