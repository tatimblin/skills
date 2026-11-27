/**
 * Terminal reveal: a text screen (a CLI, a captured tmux pane) drawing itself cell by cell, block and box characters
 * drawn as rects so a fractional grid never shows seams. Motion lives in terminal-reveal.view.ts (pure); this file
 * only renders it. Needs ../BlockGlyph, ../path, ../useShotTime.
 *
 * Invariants to keep if you copy and edit: render from view() only (each cell's opacity; its scramble from
 * cellState()); block cells are rects with 0.6 px bleed; ligatures off; the scramble glyph is seeded, never
 * Math.random().
 */
import React from 'react';
import { useVideoConfig } from 'remotion';
import { shape } from '../BlockGlyph';
import { rand } from '../path';
import { useShot } from '../useShotTime';
import { cellState, defaults, view, type RevealMotion } from './terminal-reveal.view';

export { cellState, defaults, view, type RevealMotion, type Schedule } from './terminal-reveal.view';

const GLYPHS = '01<>/\\{}[]=+*#%$&@!?';

/** What a cell draw gets: where it is, its character and its state. Return any node, absolutely positioned. */
export type CellProps = { ch: string; row: number; col: number; left: number; top: number; cell: number; line: number; opacity: number; scrambling: boolean; age: number };

export type TerminalRevealProps = Partial<RevealMotion> & {
  /** Cell width and line height, px, and the font size. */
  cell?: number;
  line?: number;
  fontSize?: number;
  /** Colour of settled text, and of a scrambling cell. */
  color?: string;
  scrambleColor?: string;
  /** Draw a cell yourself (real ANSI colours, a placeholder bar); the default draws the glyph or its rects. */
  renderCell?: (c: CellProps) => React.ReactNode;
  /** Output time in seconds; wins over `lead`. */
  clock?: number;
};

export const TerminalReveal: React.FC<TerminalRevealProps> = ({
  cell = 13.2, line = 34, fontSize = 22, color = '#e7e9ee', scrambleColor = '#ff9e7a', renderCell, clock, ...motion
}) => {
  const lead = motion.lead ?? defaults.lead;
  const { t, seconds } = useShot(lead, clock);
  const { fps } = useVideoConfig();
  const m = { ...defaults, ...motion, lead, seconds };
  const v = view(t, m);
  return (
    <div style={{ position: 'relative', height: m.rows.length * line, fontFamily: "'JetBrains Mono', monospace", fontSize, fontVariantLigatures: 'none' }}>
      {v.layers.map((l) => {
        if (!l.opacity) return null;
        const [r, c] = [l.y, l.x];
        const ch = [...m.rows[r]][c];
        const s = cellState(t, m.schedule(r, c), m);
        const [left, top] = [c * cell, r * line];
        if (renderCell) return <React.Fragment key={l.id}>{renderCell({ ch, row: r, col: c, left, top, cell, line, opacity: l.opacity, scrambling: s.scrambling, age: s.age })}</React.Fragment>;
        const blocks = shape(ch, cell, line, 1.5);
        if (blocks) {
          // 0.6 px of bleed so anti-aliased edges of neighbouring cells overlap instead of leaving a seam.
          return blocks.map(([x, y, w, h], i) => (
            <div key={`${l.id}-${i}`} style={{ position: 'absolute', left: left + x - 0.3, top: top + y - 0.3, width: w + 0.6, height: h + 0.6, background: s.scrambling ? scrambleColor : color, opacity: l.opacity }} />
          ));
        }
        const shown = s.scrambling ? GLYPHS[Math.floor(rand(`${l.id}-${Math.floor(s.age * fps)}`) * GLYPHS.length)] : ch;
        return (
          <span
            key={l.id}
            style={{
              position: 'absolute', left, top, width: cell, lineHeight: `${line}px`, textAlign: 'center',
              color: s.scrambling ? scrambleColor : color, opacity: l.opacity,
              textShadow: s.scrambling ? '0 0 12px rgba(255,140,100,0.9)' : undefined,
            }}
          >
            {shown}
          </span>
        );
      })}
    </div>
  );
};
