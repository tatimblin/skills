import React, { useMemo } from 'react';
import { random, useCurrentFrame } from 'remotion';
import { THEME, resolved, screenRows, type Cell, type Theme } from './ansi';
import { shape } from './blocks';

/**
 * A terminal screen on a fixed cell grid, in two modes:
 *  - a captured frame (`ansi`, from a take): drawn exactly as recorded, every cell at once, with the recorded
 *    cursor if you pass it. This is what a replay uses: the picture is the capture, nothing re-typed.
 *  - a synthetic screen (`rows`): lines you write, revealed cell by cell (`schedule`), with typed text and a
 *    blinking cursor, for title screens and mock-ups.
 * Block elements and light box lines are drawn as rects (blocks.ts), so neighbouring cells meet without seams.
 *
 * Fonts are yours to load: pass `fontFamily` (default MONO_DEFAULT, system monospace). For a faithful Claude Code
 * screen bundle JetBrains Mono plus Noto Sans Symbols / Symbols 2 subsets (⏺ ⎿ ⏵ ✻ ✢ ✳ ✽ ⧉ …) with
 * @remotion/fonts and load them before the first frame (useTake's `fonts` option).
 */

export const MONO_DEFAULT = "'JetBrains Mono', 'SF Mono', Menlo, Consolas, 'DejaVu Sans Mono', monospace";

/** Cell width and line height in px, and the font size they belong to. */
export type Grid = { cell: number; line: number; fontSize: number };

/** A grid for a font size: JetBrains Mono advances 0.6 em; a terminal's line is about 1.2–1.3 em. */
export const gridFor = (fontSize: number, { cellRatio = 0.6, lineRatio = 1.25 } = {}): Grid => ({
  cell: fontSize * cellRatio,
  line: fontSize * lineRatio,
  fontSize,
});

/** The grid that fits a cols × rows screen into width × height px. */
export function fitGrid(cols: number, rows: number, width: number, height: number, ratios = { cellRatio: 0.6, lineRatio: 1.25 }): Grid {
  const fontSize = Math.min(width / (cols * ratios.cellRatio), height / (rows * ratios.lineRatio));
  return gridFor(fontSize, ratios);
}

/** When each cell appears: a frame per cell, or null for "never" (blank cells need no schedule). */
export type Schedule = (row: number, col: number, cell: Cell) => number | null;

type Common = {
  grid: Grid;
  fontFamily?: string;
  theme?: Theme;
  /** Fill the screen with the theme's background (default true). */
  background?: boolean;
  style?: React.CSSProperties;
};

type FrameProps = Common & {
  /** A captured frame's ANSI text (Frame.ansi). */
  ansi: string;
  /** The screen's size from the take's meta: pads or cuts to this many rows, and sets the box width. */
  size?: { cols: number; rows: number };
  /** Frame.cursor ([col, row]); omitted or null draws none (the app hid it, or it draws its own). */
  cursor?: [number, number] | null;
  /** Blink the cursor at this period in frames (0: steady). */
  blink?: number;
  rows?: never;
};

type SyntheticProps = Common & {
  /** Lines of the screen (ANSI allowed). */
  rows: string[];
  /** When each cell appears (default: all on frame 0). */
  schedule?: Schedule;
  /** Text typed at (row, col), one entry per character with the frame it lands. */
  typed?: { row: number; col: number; text: string; at: number[] };
  /** Hide this row's cells from `fromCol` on, from frame `from` (the placeholder the typed text replaces). */
  hide?: { row: number; from: number; fromCol: number };
  cursor?: { row: number; col: number; from: number };
  /** The scrambled glyph's colour while a cell settles; null (default) fades the real character in. */
  scramble?: string | null;
  ansi?: never;
};

export type TerminalScreenProps = FrameProps | SyntheticProps;

/** Overlap between neighbouring shapes, in px, so anti-aliased edges never leave a seam. */
const BLEED = 0.6;
const SCRAMBLE = '01<>/\\{}[]=+*#%$&@!?';
const SCRAMBLE_FRAMES = 3;

type CellLook = { opacity: number; scrambled: string | null; scrambleColor: string | null };

/** One cell: a span for text, rects for block and box characters (tagged data-ch, so tests can read them back). */
function drawCell(c: Cell, r: number, grid: Grid, theme: Theme, look: CellLook): React.ReactNode {
  const { fg, bg } = resolved(c.style, theme);
  const ch = look.scrambled ?? c.ch;
  const w = c.w * grid.cell;
  const left = c.col * grid.cell;
  const top = r * grid.line;
  const opacity = (c.style.dim ? 0.55 : 1) * look.opacity;
  const rects = look.scrambled ? null : shape(ch, w, grid.line, Math.max(1.5, grid.fontSize / 14));
  if (rects) {
    return (
      <div key={`${r}-${c.col}`} data-ch={ch} style={{ position: 'absolute', left, top, width: w, height: grid.line, opacity }}>
        {bg ? <div style={{ position: 'absolute', inset: -BLEED / 2, background: bg }} /> : null}
        {rects.map(([x, y, rw, rh], i) => (
          <div key={i} style={{ position: 'absolute', left: x - BLEED / 2, top: y - BLEED / 2, width: rw + BLEED, height: rh + BLEED, background: fg }} />
        ))}
      </div>
    );
  }
  return (
    <span
      key={`${r}-${c.col}`}
      style={{
        position: 'absolute',
        left,
        top,
        width: w,
        height: grid.line,
        lineHeight: `${grid.line}px`,
        color: look.scrambleColor ?? fg,
        background: bg ?? undefined,
        fontWeight: c.style.bold ? 700 : 400,
        fontStyle: c.style.italic ? 'italic' : undefined,
        textDecoration: [c.style.underline ? 'underline' : '', c.style.strike ? 'line-through' : ''].join(' ').trim() || undefined,
        opacity,
        textShadow: look.scrambleColor ? `0 0 12px ${look.scrambleColor}` : undefined,
        textAlign: 'center',
      }}
    >
      {ch}
    </span>
  );
}

const STEADY: CellLook = { opacity: 1, scrambled: null, scrambleColor: null };

function Box({ grid, rows, cols, fontFamily, theme, background, style, children }: Common & { rows: number; cols?: number; children: React.ReactNode }) {
  return (
    <div
      style={{
        position: 'relative',
        fontFamily: fontFamily ?? MONO_DEFAULT,
        fontSize: grid.fontSize,
        whiteSpace: 'pre',
        fontVariantLigatures: 'none',
        fontFeatureSettings: '"liga" 0, "calt" 0',
        height: rows * grid.line,
        width: cols != null ? cols * grid.cell : undefined,
        background: background === false ? undefined : (theme ?? THEME).bg,
        ...style,
      }}
    >
      {children}
    </div>
  );
}

const Blink: React.FC<{ period: number; children: React.ReactNode }> = ({ period, children }) => {
  const frame = useCurrentFrame();
  return Math.floor(frame / period) % 2 === 0 ? <>{children}</> : null;
};

/** A captured frame, drawn as recorded. Uses no Remotion hooks unless the cursor blinks. */
function FrameScreen({ ansi, size, cursor, blink = 0, ...common }: FrameProps) {
  const theme = common.theme ?? THEME;
  const cells = useMemo(() => screenRows(ansi, size?.rows, theme), [ansi, size?.rows, theme]);
  const rows = size?.rows ?? cells.length;
  const block = cursor ? (
    <span
      style={{
        position: 'absolute',
        left: cursor[0] * common.grid.cell,
        top: cursor[1] * common.grid.line,
        width: common.grid.cell,
        height: common.grid.line,
        background: theme.fg,
        opacity: 0.85,
      }}
    />
  ) : null;
  return (
    <Box {...common} rows={rows} cols={size?.cols}>
      {cells.map((row, r) => row.map((c) => (c.ch === ' ' && !resolved(c.style, theme).bg && !c.style.underline ? null : drawCell(c, r, common.grid, theme, STEADY))))}
      {block && blink > 0 ? <Blink period={blink}>{block}</Blink> : block}
    </Box>
  );
}

/** A synthetic screen: each cell waits for its frame, then settles (optionally through a scrambled glyph). */
function SyntheticScreen({ rows, schedule = () => 0, typed, hide, cursor, scramble = null, ...common }: SyntheticProps) {
  const frame = useCurrentFrame();
  const theme = common.theme ?? THEME;
  const cells = useMemo(() => screenRows(rows.join('\n'), rows.length, theme), [rows, theme]);
  const typedCount = typed ? typed.at.filter((f) => f <= frame).length : 0;
  const grid = common.grid;
  return (
    <Box {...common} rows={rows.length}>
      {cells.map((row, r) =>
        row.map((c) => {
          if (c.ch === ' ' && !c.style.bg) return null;
          const at = schedule(r, c.col, c);
          if (at === null || frame < at) return null;
          if (hide && r === hide.row && c.col >= hide.fromCol && frame >= hide.from) return null;
          const age = frame - at;
          const scrambling = scramble !== null && age < SCRAMBLE_FRAMES && c.ch.trim() !== '' && !shape(c.ch, 1, 1, 1);
          return drawCell(c, r, grid, theme, {
            opacity: scramble === null ? Math.min(1, (age + 1) / 4) : 1,
            scrambled: scrambling ? SCRAMBLE[Math.floor(random(`${r}-${c.col}-${age}`) * SCRAMBLE.length)] : null,
            scrambleColor: scrambling ? scramble : null,
          });
        }),
      )}
      {typed
        ? [...typed.text.slice(0, typedCount)].map((ch, i) => (
            <span
              key={`t${i}`}
              style={{ position: 'absolute', left: (typed.col + i) * grid.cell, top: typed.row * grid.line, width: grid.cell, lineHeight: `${grid.line}px`, color: theme.fg, textAlign: 'center' }}
            >
              {ch}
            </span>
          ))
        : null}
      {cursor && frame >= cursor.from && Math.floor((frame - cursor.from) / 15) % 2 === 0 ? (
        <span
          style={{
            position: 'absolute',
            left: (cursor.col + typedCount) * grid.cell,
            top: cursor.row * grid.line + grid.line * 0.15,
            width: grid.cell,
            height: grid.line * 0.7,
            background: theme.fg,
          }}
        />
      ) : null}
    </Box>
  );
}

/** A terminal screen: a captured frame (`ansi`) or a synthetic one (`rows`); see the header. */
export const TerminalScreen: React.FC<TerminalScreenProps> = (props) =>
  props.ansi !== undefined ? <FrameScreen {...props} /> : <SyntheticScreen {...props} />;
