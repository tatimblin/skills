/**
 * Cursor click: the arrow glides to a button, clicks with a small dip, and the button's state changes. Motion
 * lives in cursor-click.view.ts (pure); this file renders it. Needs ../path, ../tokens, ../useShotTime.
 *
 * Invariants to keep if you copy and edit: render from view() only; the cursor and the button share `press`, so
 * the dip and the state change land on the same frame.
 */
import React from 'react';
import { AbsoluteFill } from 'remotion';
import { useShot } from '../useShotTime';
import { defaults, view, type ClickMotion } from './cursor-click.view';

export { defaults, view, type ClickMotion } from './cursor-click.view';

export type ClickStepProps = Partial<ClickMotion> & {
  /** The button's label before and after the click (simple case). */
  label?: [React.ReactNode, React.ReactNode];
  /** Or the whole target: gets `done` and `press` (0-1), centred on `to`. Wins over `label`. */
  target?: (s: { done: boolean; press: number }) => React.ReactNode;
  /** Anything under the cursor (the rest of the UI). */
  children?: React.ReactNode;
  size?: number;
  fill?: string;
  stroke?: string;
  background?: string;
  /** Output time in seconds; wins over `lead`. */
  clock?: number;
};

export const ClickStep: React.FC<ClickStepProps> = ({ label = ['Save', 'Saved'], target, children, size = 28, fill = '#000', stroke = '#fff', background = '#0b0c0d', clock, ...motion }) => {
  const lead = motion.lead ?? defaults.lead;
  const { t, seconds } = useShot(lead, clock);
  const p = { ...defaults, ...motion };
  const v = view(t, { ...motion, lead, seconds: motion.seconds ?? seconds });
  const c = v.layers[0];
  return (
    <AbsoluteFill style={{ background }}>
      {children}
      <div style={{ position: 'absolute', left: p.to[0], top: p.to[1], translate: '-50% -50%' }}>
        {target ? (
          target({ done: v.done, press: v.press })
        ) : (
          <div
            style={{
              scale: 1 - 0.06 * v.press, padding: '14px 26px', borderRadius: 10, fontFamily: "'Inter', sans-serif", fontSize: 28, fontWeight: 500,
              background: v.done ? '#1e2a22' : '#1c1d21', color: v.done ? '#7ee2a8' : '#f2f2f3', boxShadow: 'inset 0 0 0 1px rgba(255,255,255,0.1)',
            }}
          >
            {v.done ? label[1] : label[0]}
          </div>
        )}
      </div>
      <svg
        width={size} height={size * 1.4} viewBox="0 0 20 28"
        style={{ position: 'absolute', left: c.x, top: c.y, scale: 1 - 0.12 * v.press, transformOrigin: '0 0', filter: 'drop-shadow(0 2px 3px rgba(0,0,0,0.45))' }}
      >
        <path d="M1 1 L1 22 L6.5 17 L10 26 L13.5 24.5 L10 16 L17.5 16 Z" fill={fill} stroke={stroke} strokeWidth={1.6} strokeLinejoin="round" />
      </svg>
    </AbsoluteFill>
  );
};
