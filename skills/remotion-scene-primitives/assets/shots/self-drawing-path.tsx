/**
 * Self-drawing tree: a flat list turns into a hierarchy; children indent, a stem draws down from the parent's icon
 * and a rounded elbow draws out to each child. Motion lives in self-drawing-path.view.ts (pure); this file only
 * renders it. Needs ../path, ../tokens, ../useShotTime. For a single path of your own, use
 * `<SelfDrawingPath d start duration />` (assets/SelfDrawingPath.tsx), on the same clock.
 *
 * Invariants to keep if you copy and edit: render from view() only; paths use pathLength={1}, so the dash maths
 * draws any shape without measuring it.
 */
import React from 'react';
import { useShot } from '../useShotTime';
import { defaults, view, type TreeMotion } from './self-drawing-path.view';

export { defaults, view, type TreeMotion } from './self-drawing-path.view';

export type TreeBuildProps = Partial<Omit<TreeMotion, 'count'>> & {
  /** The parent row's content, and each child's: any nodes. */
  parent: React.ReactNode;
  items: React.ReactNode[];
  /** The line's colour and width; the parent icon's centre x and the elbows' radius and reach (px). */
  stroke?: string;
  width?: number;
  x?: number;
  r?: number;
  reach?: number;
  /** Where row content starts, px from the left. */
  inset?: number;
  clock?: number;
  style?: React.CSSProperties;
};

export const TreeBuild: React.FC<TreeBuildProps> = ({ parent, items, stroke = 'rgba(138,138,138,0.7)', width = 1.5, x = 22, r = 10, reach = 40, inset = 52, clock, style, ...motion }) => {
  const lead = motion.lead ?? defaults.lead;
  const { t, seconds } = useShot(lead, clock);
  const p = { ...defaults, ...motion, lead, seconds: motion.seconds ?? seconds, count: items.length };
  const v = view(t, p);
  const at = (id: string) => v.layers.find((l) => l.id === id)!;
  const { rowH } = p;
  const lastY = items.length * rowH + rowH / 2;
  const line = { fill: 'none', stroke, strokeWidth: width, strokeDasharray: '1 1', pathLength: 1 } as const;
  return (
    <div style={{ position: 'relative', fontFamily: "'Inter', sans-serif", fontSize: 30, fontWeight: 500, color: '#f2f2f3', ...style }}>
      <svg width={x + reach + r + 20} height={lastY + rowH} style={{ position: 'absolute', left: 0, top: 0, overflow: 'visible' }}>
        <path d={`M ${x} ${rowH * 0.8} V ${lastY - r}`} {...line} strokeDashoffset={1 - (at('stem').opacity ?? 0)} />
        {items.map((_, i) => {
          const y = (i + 1) * rowH + rowH / 2;
          return <path key={i} d={`M ${x} ${y - r} Q ${x} ${y} ${x + r} ${y} H ${x + reach}`} {...line} strokeDashoffset={1 - (at(`elbow${i}`).opacity ?? 0)} />;
        })}
      </svg>
      <div style={{ height: rowH, display: 'flex', alignItems: 'center', paddingLeft: inset }}>{parent}</div>
      {items.map((c, i) => (
        <div key={i} style={{ height: rowH, display: 'flex', alignItems: 'center', paddingLeft: inset, translate: `${at(`row${i}`).x}px 0px` }}>
          {c}
        </div>
      ))}
    </div>
  );
};
