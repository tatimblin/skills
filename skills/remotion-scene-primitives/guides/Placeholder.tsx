import React from 'react';
import { BrowserChrome } from '../assets/BrowserChrome';
import type { Depth } from '../assets/Slab';
import { WindowChrome } from '../assets/WindowChrome';
import { G } from './tokens';

/**
 * The placeholder kit: a generic interface drawn as plain coloured blocks. Nothing here is a real product:
 * windows, rows, cards, bubbles and fields are rectangles, and text is yellow bars.
 */

type Sized = { w: number | string; h: number | string };

/** One line of "type": a rounded bar. */
export const Bar: React.FC<{ w: number; h?: number; color?: string; style?: React.CSSProperties }> = ({ w, h = 26, color = G.yellow, style }) => (
  <div style={{ width: w, height: h, borderRadius: h / 2, background: color, flexShrink: 0, ...style }} />
);

/** A paragraph of bars. */
export const Lines: React.FC<{ widths: number[]; h?: number; gap?: number; color?: string }> = ({ widths, h = 26, gap = 22, color = G.yellow }) => (
  <div style={{ display: 'flex', flexDirection: 'column', gap }}>
    {widths.map((w, i) => (
      <Bar key={i} w={w} h={h} color={color} />
    ))}
  </div>
);

/** A filled block: a card, a panel, a button. `border` draws a thick outline (thin ones vanish at 1/6 scale). */
export const Box: React.FC<
  Sized & { color?: string; r?: number; border?: string; pad?: number; style?: React.CSSProperties; children?: React.ReactNode }
> = ({ w, h, color = G.chrome2, r = 22, border, pad = 0, style, children }) => (
  <div
    style={{
      width: w,
      height: h,
      borderRadius: r,
      background: color,
      boxShadow: border ? `inset 0 0 0 12px ${border}` : undefined,
      padding: pad,
      boxSizing: 'border-box',
      position: 'relative',
      flexShrink: 0,
      ...style,
    }}
  >
    {children}
  </div>
);

/** A list row: an icon square and one or two bars. */
export const Row: React.FC<{ w: number; h?: number; fill?: string; icon?: string; bar?: string; widths?: [number, number?] }> = ({
  w,
  h = 96,
  fill = G.chrome2,
  icon = G.chrome3,
  bar = G.yellow,
  widths = [w * 0.45, w * 0.18],
}) => (
  <div style={{ width: w, height: h, borderRadius: 18, background: fill, display: 'flex', alignItems: 'center', gap: h * 0.3, padding: `0 ${h * 0.3}px`, boxSizing: 'border-box' }}>
    <div style={{ width: h * 0.46, height: h * 0.46, borderRadius: h * 0.12, background: icon, flexShrink: 0 }} />
    <Bar w={widths[0]} h={h * 0.26} color={bar} />
    {widths[1] ? <Bar w={widths[1]} h={h * 0.26} color={bar} style={{ marginLeft: 'auto', opacity: 0.55 }} /> : null}
  </div>
);

/** A chat bubble holding bars. */
export const Bubble: React.FC<{ w: number; widths: number[]; fill?: string; bar?: string; align?: 'left' | 'right' }> = ({
  w,
  widths,
  fill = G.chrome2,
  bar = G.yellow,
  align = 'left',
}) => (
  <div style={{ display: 'flex', justifyContent: align === 'left' ? 'flex-start' : 'flex-end', width: w }}>
    <div style={{ padding: '34px 40px', borderRadius: 34, background: fill }}>
      <Lines widths={widths} color={bar} />
    </div>
  </div>
);

/** A sidebar: a column of short bars on the darker chrome. */
export const Sidebar: React.FC<{ w: number; items?: number }> = ({ w, items = 7 }) => (
  <div style={{ width: w, alignSelf: 'stretch', background: G.chrome2, padding: '48px 36px', boxSizing: 'border-box', display: 'flex', flexDirection: 'column', gap: 34, flexShrink: 0 }}>
    {Array.from({ length: items }, (_, i) => (
      <div key={i} style={{ display: 'flex', alignItems: 'center', gap: 18 }}>
        <div style={{ width: 28, height: 28, borderRadius: 8, background: G.chrome3 }} />
        <Bar w={w * (0.35 + 0.25 * ((i * 37) % 10) / 10)} h={20} style={{ opacity: 0.6 }} />
      </div>
    ))}
  </div>
);

/**
 * An app window built on the kit's own chrome: `mac` is WindowChrome, `browser` is BrowserChrome, both graphite
 * so the only hues are the legend's. `sidebar` adds a sidebar; children fill the main area (position: relative).
 */
export const AppWindow: React.FC<{
  width: number;
  height: number;
  kind?: 'mac' | 'browser';
  sidebar?: boolean;
  shine?: number;
  /** The window's thickness; the kit's default ('md', 8 px) when omitted. */
  depth?: Depth;
  children?: React.ReactNode;
}> = ({
  width,
  height,
  kind = 'mac',
  sidebar = true,
  shine = 0,
  depth,
  children,
}) => {
  const pt = 1.8;
  const bar = kind === 'mac' ? 28 * pt + 12 * pt : 38 * pt;
  const body = (
    <div style={{ display: 'flex', height: height - bar, margin: kind === 'mac' ? `${-6 * pt}px ${-8 * pt}px` : 0 }}>
      {sidebar ? <Sidebar w={width * 0.2} /> : null}
      <div style={{ position: 'relative', flex: 1, padding: 56, boxSizing: 'border-box' }}>{children}</div>
    </div>
  );
  return kind === 'mac' ? (
    <WindowChrome width={width} height={height} title={<Bar w={260} h={22} style={{ opacity: 0.7 }} />} graphite proxyIcon={false} shine={shine} depth={depth}>
      {body}
    </WindowChrome>
  ) : (
    <BrowserChrome width={width} height={height} url={<Bar w={300} h={22} style={{ opacity: 0.7 }} />} graphite shine={shine} depth={depth}>
      {body}
    </BrowserChrome>
  );
};

/** A text field: a grey box, optionally outlined. */
export const Field: React.FC<{ w: number; h: number; border?: string; children?: React.ReactNode }> = ({ w, h, border, children }) => (
  <Box w={w} h={h} color={G.chrome} border={border} r={28} pad={44} style={{ display: 'flex', alignItems: 'center', gap: 16 }}>
    {children}
  </Box>
);

/** A generic mark for end cards: a disc with a notch. Never another company's logo. */
export const Mark: React.FC<{ size: number; color?: string }> = ({ size, color = G.blue }) => (
  <svg width={size} height={size} viewBox="0 0 10 10">
    <circle cx={5} cy={5} r={5} fill={color} />
    <circle cx={6.6} cy={3.4} r={1.6} fill={G.black} />
  </svg>
);

/** Words, for the primitives that are about words: a plain sans in the legend's yellow. */
export const Words: React.FC<{ children: React.ReactNode; size?: number; color?: string; mono?: boolean; style?: React.CSSProperties }> = ({
  children,
  size = 100,
  color = G.yellow,
  mono = false,
  style,
}) => (
  <div
    style={{
      fontFamily: mono ? 'Menlo, ui-monospace, monospace' : 'Helvetica Neue, Helvetica, Arial, sans-serif',
      fontWeight: 500,
      fontSize: size,
      letterSpacing: mono ? '0.12em' : '-0.015em',
      color,
      whiteSpace: 'pre',
      ...style,
    }}
  >
    {children}
  </div>
);
