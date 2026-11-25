import React from 'react';
import { Thick, type Depth } from './Slab';
import { FONT } from './tokens';
import { GRAPHITE, LIGHTS } from './WindowChrome';

type Props = {
  width: number;
  height: number;
  /** The address: your site's real URL, or any node (a placeholder bar). */
  url: React.ReactNode;
  /** Points to px, as in WindowChrome: one factor for every part. */
  pt?: number;
  theme?: 'dark' | 'light';
  graphite?: boolean;
  /** 0 -> 1 sweeps a glass highlight across the window once. */
  shine?: number;
  /** Thickness behind the window (see Slab.tsx): 'sm' | 'md' (default, 8 px) | 'lg', or px; 0 = flat. */
  depth?: Depth;
  children?: React.ReactNode;
};

const THEMES = {
  dark: { bar: '#2d2d2f', field: '#1c1c1e', content: '#1c1c1e', icon: 'rgba(255,255,255,0.45)', text: 'rgba(255,255,255,0.78)', edge: 'rgba(255,255,255,0.16)' },
  light: { bar: '#ececec', field: '#ffffff', content: '#ffffff', icon: 'rgba(0,0,0,0.45)', text: 'rgba(0,0,0,0.72)', edge: 'rgba(0,0,0,0.12)' },
} as const;

/** A back or forward chevron, drawn as a stroke so it stays crisp at macro. */
const Chevron: React.FC<{ size: number; color: string; flip?: boolean }> = ({ size, color, flip }) => (
  <svg width={size} height={size} viewBox="0 0 10 10" style={{ scale: flip ? '-1 1' : undefined }}>
    <path d="M6.5 1.5 L3 5 L6.5 8.5" fill="none" stroke={color} strokeWidth={1.3} strokeLinecap="round" strokeLinejoin="round" />
  </svg>
);

/**
 * A generic browser window, no brand: a 38 pt toolbar with traffic lights, back and forward, and a centred
 * address field, over the page. Use it when the product is a website or web app and the viewer should see that.
 * Like WindowChrome, every part is a real point size times `pt`, so it survives a macro close-up.
 */
export const BrowserChrome: React.FC<Props> = ({ width, height, url, pt = 1.8, theme = 'dark', graphite = false, shine = 0, depth = 'md', children }) => {
  const c = THEMES[theme];
  const bar = 38 * pt;
  const light = 12 * pt;
  const s = shine * 160;
  return (
    <Thick width={width} height={height} radius={10 * pt} depth={depth}>
      <div
        style={{
          width,
          height,
          position: 'relative',
          overflow: 'hidden',
          background: c.content,
          borderRadius: 10 * pt,
          boxShadow: `0 0 0 ${0.5 * pt}px rgba(0,0,0,0.7), inset 0 0 0 ${0.5 * pt}px ${c.edge}`,
        }}
      >
        <div style={{ height: bar, background: c.bar, display: 'flex', alignItems: 'center', gap: 14 * pt, padding: `0 ${12 * pt}px` }}>
          <div style={{ display: 'flex', gap: 8 * pt }}>
            {(graphite ? GRAPHITE : LIGHTS).map(([fill, rim], i) => (
              <div key={i} style={{ width: light, height: light, borderRadius: light, background: fill, boxShadow: `inset 0 0 0 ${0.5 * pt}px ${rim}` }} />
            ))}
          </div>
          <div style={{ display: 'flex', gap: 6 * pt }}>
            <Chevron size={14 * pt} color={c.icon} />
            <Chevron size={14 * pt} color={c.icon} flip />
          </div>
          <div
            style={{
              flex: 1,
              maxWidth: width * 0.5,
              margin: '0 auto',
              height: 24 * pt,
              borderRadius: 7 * pt,
              background: c.field,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              fontFamily: FONT.sans,
              fontSize: 12 * pt,
              color: c.text,
            }}
          >
            {url}
          </div>
          {/* Balances the lights so the field sits at the true centre. */}
          <div style={{ width: 3 * light + 16 * pt + 34 * pt }} />
        </div>
        <div style={{ position: 'relative', height: height - bar }}>{children}</div>
        {shine > 0 && shine < 1 ? (
          <div
            style={{
              position: 'absolute',
              inset: 0,
              pointerEvents: 'none',
              background: `linear-gradient(115deg, transparent ${s - 40}%, rgba(255,255,255,0.13) ${s - 25}%, transparent ${s - 10}%)`,
            }}
          />
        ) : null}
      </div>
    </Thick>
  );
};
