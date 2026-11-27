/**
 * Terminal title: mono caps typed line by line with a block cursor, each held, then cleared. Motion lives in
 * terminal-title.view.ts (pure); this file renders it. Needs ../keys, ../path, ../useShotTime.
 *
 * Invariants to keep if you copy and edit: the characters shown are view().typed of view().line and nothing else,
 * so `schedule()` / keyStrokes() give the key sounds frame-exact; the box is fixed-width so the text grows from a
 * fixed left edge.
 */
import React from 'react';
import { AbsoluteFill } from 'remotion';
import { useShot } from '../useShotTime';
import { defaults, view, type TerminalTitleMotion } from './terminal-title.view';

export { defaults, schedule, view, type TerminalTitleMotion } from './terminal-title.view';

export type TerminalTitleProps = Partial<Omit<TerminalTitleMotion, 'fps'>> & {
  /** Font size in px (4.5% of a 1080 frame by default). */
  size?: number;
  color?: string;
  background?: string;
  clock?: number;
};

export const TerminalTitle: React.FC<TerminalTitleProps> = ({ size = 48, color = '#f2f2f3', background = '#000', clock, ...motion }) => {
  const lead = motion.lead ?? defaults.lead;
  const { t, fps, seconds } = useShot(lead, clock);
  const v = view(t, { ...motion, lead, seconds: motion.seconds ?? seconds, fps });
  const lines = motion.lines ?? defaults.lines;
  const text = lines[v.line];
  const typing = v.typed > 0 && v.typed < text.length;
  const cursorOn = v.local >= 0 && (typing || Math.floor(v.local * 4) % 2 === 0);
  const cols = Math.max(...lines.map((l) => l.length)) + 1;
  return (
    <AbsoluteFill style={{ background, alignItems: 'center', justifyContent: 'center' }}>
      <div style={{ scale: v.layers[0].scale, width: `${cols * 0.72}em`, fontFamily: "'JetBrains Mono', monospace", fontSize: size, letterSpacing: '0.12em', color, whiteSpace: 'pre' }}>
        {text.slice(0, v.typed)}
        <span style={{ display: 'inline-block', width: '0.6em', height: '1em', verticalAlign: '-0.12em', background: color, opacity: cursorOn ? 1 : 0 }} />
      </div>
    </AbsoluteFill>
  );
};
