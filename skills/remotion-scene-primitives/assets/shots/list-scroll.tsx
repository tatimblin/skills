/**
 * Type-only list scroll: names with tinted chips scrolling up through edge fades. Motion lives in
 * list-scroll.view.ts (pure); this file only renders it. Needs ../useShotTime.
 *
 * Invariants to keep if you copy and edit: render from view() only; the edge-fade mask sits on this full-frame
 * container (never on a preserve-3d parent); a loop draws the list twice and wraps view()'s y by its height.
 */
import React from 'react';
import { AbsoluteFill } from 'remotion';
import { useShot } from '../useShotTime';
import { defaults, view, type ListMotion } from './list-scroll.view';

export { defaults, view, type ListMotion } from './list-scroll.view';

export type Item = { name: string; color: string } | null; // null = a blank row between groups

export type ListScrollProps = Partial<ListMotion> & {
  items: Item[];
  /** Wrap seamlessly (true) or run off the end. */
  loop?: boolean;
  /** Row type size, px (4% of frame height: 43 at 1080p); rows are 1.6x. */
  size?: number;
  /** The column's left edge (CSS) and its first row's top, px. */
  left?: string | number;
  top?: number;
  /** Draw an item yourself (an avatar, a file icon, a team chip); the default is a tinted chip and a name. */
  renderItem?: (item: NonNullable<Item>, i: number, size: number) => React.ReactNode;
  background?: string;
  /** Output time in seconds; wins over `lead`. */
  clock?: number;
};

export const ListScroll: React.FC<ListScrollProps> = ({ items, loop = true, size = 43, left = '18%', top = 648, renderItem, background = '#000', clock, ...motion }) => {
  const lead = motion.lead ?? defaults.lead;
  const { t, seconds } = useShot(lead, clock);
  const v = view(t, { ...motion, lead, seconds });
  const rowH = size * 1.6;
  const total = items.length * rowH;
  const y = v.layers[0].y;
  const offset = loop && total > 0 ? -(-y % total) : y;
  const mask = 'linear-gradient(to bottom, transparent, black 20%, black 80%, transparent)';
  const list = items.map((it, i) =>
    it ? (
      <div key={i} style={{ height: rowH, display: 'flex', alignItems: 'center', gap: size * 0.5 }}>
        {renderItem ? (
          renderItem(it, i, size)
        ) : (
          <>
            <div style={{ width: size * 1.1, height: size * 1.1, borderRadius: size * 0.28, background: `${it.color}33`, boxShadow: `inset 0 0 0 1.5px ${it.color}` }} />
            <span style={{ fontFamily: "'Inter', sans-serif", fontWeight: 500, fontSize: size, color: '#f2f2f3' }}>{it.name}</span>
          </>
        )}
      </div>
    ) : (
      <div key={i} style={{ height: rowH }} />
    ),
  );
  return (
    <AbsoluteFill style={{ background, maskImage: mask, WebkitMaskImage: mask }}>
      <div style={{ position: 'absolute', left, top, translate: `0px ${offset}px` }}>
        {list}
        {loop ? list.map((row, i) => <React.Fragment key={`b${i}`}>{row}</React.Fragment>) : null}
      </div>
    </AbsoluteFill>
  );
};
