/**
 * Menu pop: a menu blurs in, the highlight walks to the pick, the menu closes. Motion lives in menu-pop.view.ts
 * (pure); this file renders it. Needs ../path, ../tokens, ../useShotTime.
 *
 * Invariants to keep if you copy and edit: render from view() only; the highlight walks one way and the menu
 * leaves by opacity alone.
 */
import React from 'react';
import { useShot } from '../useShotTime';
import { defaults, view, type MenuMotion } from './menu-pop.view';

export { defaults, view, type MenuMotion } from './menu-pop.view';

export type MenuPickProps = Partial<MenuMotion> & {
  /** The rows: strings or any nodes (icon, label, shortcut). */
  items: React.ReactNode[];
  width?: number;
  /** Output time in seconds; wins over `lead`. */
  clock?: number;
  style?: React.CSSProperties;
};

export const MenuPick: React.FC<MenuPickProps> = ({ items, width = 560, clock, style, ...motion }) => {
  const lead = motion.lead ?? defaults.lead;
  const { t, seconds } = useShot(lead, clock);
  const rowH = motion.rowH ?? defaults.rowH;
  const v = view(t, { ...motion, lead, seconds: motion.seconds ?? seconds });
  const [menu, hl] = v.layers;
  return (
    <div
      style={{
        position: 'relative', width, padding: 6, borderRadius: 12, background: '#1c1d21',
        boxShadow: '0 0 0 1px rgba(255,255,255,0.08), 0 24px 60px rgba(0,0,0,0.5)',
        fontFamily: "'Inter', sans-serif", fontSize: 26, color: '#f2f2f3',
        opacity: menu.opacity, filter: v.open < 1 ? `blur(${(1 - v.open) * 6}px)` : undefined, translate: `0px ${menu.y}px`, scale: menu.scale, ...style,
      }}
    >
      <div style={{ position: 'absolute', left: 6, right: 6, top: 6, height: rowH, borderRadius: 8, background: 'rgba(255,255,255,0.07)', translate: `0px ${hl.y}px` }} />
      {items.map((it, i) => (
        <div key={i} style={{ position: 'relative', height: rowH, display: 'flex', alignItems: 'center', padding: '0 16px' }}>
          {it}
        </div>
      ))}
    </div>
  );
};
