import React from 'react';
import { Thick, slabDepth } from './Slab';
import { FONT } from './tokens';

type Props = {
  width: number;
  height: number;
  /** The window title: an app's document name, or whatever the terminal's program sets (Claude Code: "✳ Claude Code"). */
  title: React.ReactNode;
  /** Points to px. See `look` for the point sizes each macOS draws. */
  pt?: number;
  /**
   * 'tahoe' (macOS 26+, Liquid Glass; the default): the title bar is part of the window (one surface, no divider),
   * the title sits left just after the lights, 32 pt bar, 13 pt glossy lights 21 pt apart centre to centre, 14 pt
   * corners (title-bar-only windows; toolbar windows are rounder). 'sequoia' (macOS 14-15): a separate grey 28 pt
   * bar with a hairline, a centred title, 12 pt flat lights, 10 pt corners.
   */
  look?: 'tahoe' | 'sequoia';
  theme?: 'dark' | 'light';
  /** Terminal.app shows a folder proxy icon before the title; most other apps do not. */
  proxyIcon?: boolean;
  /** Graphite traffic lights (all grey), as macOS draws them with the Graphite accent colour. */
  graphite?: boolean;
  /** 0 -> 1 sweeps a glass highlight across the window once. Drive it from the frame; 0 hides it. */
  shine?: number;
  /** Thickness in px, drawn behind the window so its edge shows when tilted (see Slab.tsx). Default 3% of width; 0 = flat. */
  depth?: number;
  children?: React.ReactNode;
};

const THEMES = {
  dark: {
    surface: '#2a2c31',
    bar: '#2d2d2f',
    content: '#1c1c1e',
    separator: 'rgba(0, 0, 0, 0.55)',
    title: 'rgba(255, 255, 255, 0.78)',
    edgeInner: 'rgba(255, 255, 255, 0.16)',
    edgeOuter: 'rgba(0, 0, 0, 0.7)',
  },
  light: {
    surface: '#f6f6f7',
    bar: '#ececec',
    content: '#ffffff',
    separator: 'rgba(0, 0, 0, 0.12)',
    title: 'rgba(0, 0, 0, 0.72)',
    edgeInner: 'rgba(255, 255, 255, 0.6)',
    edgeOuter: 'rgba(0, 0, 0, 0.22)',
  },
} as const;

/** The traffic lights: each fill, and the slightly darker rim it has. */
export const LIGHTS = [
  ['#ff5f57', '#e0443e'],
  ['#febc2e', '#dea123'],
  ['#28c840', '#1aab29'],
] as const;
export const GRAPHITE = [
  ['#6b6b70', '#58585c'],
  ['#6b6b70', '#58585c'],
  ['#6b6b70', '#58585c'],
] as const;

const Folder: React.FC<{ size: number }> = ({ size }) => (
  <svg width={size} height={size * 0.8} viewBox="0 0 20 16" style={{ marginRight: size * 0.35 }}>
    <path d="M1 3.2C1 2.5 1.5 2 2.2 2h5l1.8 1.8h8.8c.7 0 1.2.5 1.2 1.2V5H1z" fill="#3a8ee6" />
    <rect x="1" y="4.6" width="18" height="10.4" rx="1.3" fill="#62adf7" />
  </svg>
);

/**
 * macOS window chrome built from the real point sizes, so it survives a macro close-up, in the current look
 * (Liquid Glass, measured from a live macOS 26+ Terminal window) or Sequoia's. Both keep the lights' darker rims and
 * the double hairline (light inside, dark outside) that separates a dark window from a dark ground.
 */
export const WindowChrome: React.FC<Props> = ({ width, height, title, pt = 1.8, look = 'tahoe', theme = 'dark', proxyIcon = true, graphite = false, shine = 0, depth = slabDepth(width), children }) => {
  const c = THEMES[theme];
  const tahoe = look === 'tahoe';
  const bar = (tahoe ? 32 : 28) * pt;
  const light = (tahoe ? 13 : 12) * pt;
  const radius = (tahoe ? 14 : 10) * pt;
  const s = shine * 160;
  return (
    <Thick width={width} height={height} radius={radius} depth={depth}>
      <div
        style={{
          width,
          height,
          position: 'relative',
          background: tahoe ? c.surface : c.content,
          borderRadius: radius,
          boxShadow: `0 0 0 ${0.5 * pt}px ${c.edgeOuter}, inset 0 0 0 ${0.5 * pt}px ${c.edgeInner}`,
          overflow: 'hidden',
        }}
      >
        <div
          style={{
            height: bar,
            background: tahoe ? 'transparent' : c.bar,
            boxShadow: tahoe ? undefined : `inset 0 -${0.5 * pt}px 0 ${c.separator}`,
            position: 'relative',
            display: 'flex',
            alignItems: 'center',
          }}
        >
          <div style={{ display: 'flex', gap: 8 * pt, marginLeft: (tahoe ? 9.5 : 9) * pt, flexShrink: 0 }}>
            {(graphite ? GRAPHITE : LIGHTS).map(([fill, rim], i) => (
              <div
                key={i}
                style={{
                  width: light,
                  height: light,
                  borderRadius: light,
                  // Liquid Glass lights carry a soft highlight near the top; both looks keep the darker rim.
                  background: tahoe ? `radial-gradient(circle at 50% 28%, rgba(255,255,255,0.32), rgba(255,255,255,0) 55%), ${fill}` : fill,
                  boxShadow: `inset 0 0 0 ${0.5 * pt}px ${rim}`,
                }}
              />
            ))}
          </div>
          <div
            style={{
              position: tahoe ? 'relative' : 'absolute',
              inset: tahoe ? undefined : 0,
              marginLeft: tahoe ? 19 * pt : undefined,
              display: 'flex',
              alignItems: 'center',
              justifyContent: tahoe ? 'flex-start' : 'center',
              fontFamily: FONT.sans,
              fontSize: 13 * pt,
              fontWeight: tahoe ? 600 : 500,
              letterSpacing: '-0.005em',
              color: c.title,
            }}
          >
            {proxyIcon ? <Folder size={14 * pt} /> : null}
            {title}
          </div>
        </div>
        <div style={{ padding: `${6 * pt}px ${8 * pt}px` }}>{children}</div>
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
