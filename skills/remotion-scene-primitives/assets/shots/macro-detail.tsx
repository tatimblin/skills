/**
 * Macro detail: one segmented control at 3-4x, pushing and drifting the whole shot, its indicator sliding to the
 * new option once (the beat). Motion lives in macro-detail.view.ts (pure); this file renders it. Needs ../path,
 * ../tokens, ../useShotTime.
 *
 * Invariants to keep if you copy and edit: render from view() only (the control's scale and drift, the indicator's
 * index); the switch is the one thing that begins on screen.
 */
import React from 'react';
import { AbsoluteFill } from 'remotion';
import { useShot } from '../useShotTime';
import { defaults, view, type MacroMotion } from './macro-detail.view';

export { defaults, view, type MacroMotion } from './macro-detail.view';

export type SegmentedMacroProps = Partial<MacroMotion> & {
  /** The options: strings, or any nodes (an icon, a label). */
  options: React.ReactNode[];
  /** Each option's width (and height, or its label's own) and the control's padding at 1x, px. */
  width?: number;
  height?: number;
  pad?: number;
  /** Track, indicator and label colours. */
  track?: string;
  indicator?: string;
  text?: string;
  muted?: string;
  /** What sits around the control (neighbours falling into blur), drawn behind it. */
  around?: React.ReactNode;
  /** Output time in seconds; wins over `lead`. */
  clock?: number;
};

export const SegmentedMacro: React.FC<SegmentedMacroProps> = ({
  options, width = 84, height, pad = 2, track = '#16171a', indicator = '#2a2b30', text = '#f2f2f3', muted = '#8a8f98', around, clock, ...motion
}) => {
  const lead = motion.lead ?? defaults.lead;
  const { t, seconds } = useShot(lead, clock);
  const v = view(t, { ...motion, lead, seconds: motion.seconds ?? seconds });
  const c = v.layers[0];
  return (
    <AbsoluteFill style={{ background: '#000', alignItems: 'center', justifyContent: 'center' }}>
      {around}
      <div
        style={{
          scale: c.scale, translate: `${c.x}px ${c.y}px`,
          position: 'relative', display: 'flex', padding: pad, borderRadius: 8 + pad,
          background: track, boxShadow: 'inset 0 0 0 1px rgba(255,255,255,0.08)',
          fontFamily: "'Inter', system-ui, sans-serif", fontSize: 13, fontWeight: 500,
        }}
      >
        <div style={{ position: 'absolute', top: pad, bottom: pad, left: pad, width, borderRadius: 6 + pad, background: indicator, translate: `${v.index * width}px 0px` }} />
        {options.map((o, i) => {
          const near = Math.max(0, 1 - Math.abs(v.index - i));
          return (
            <div key={i} style={{ position: 'relative', width, height, padding: height ? 0 : '5px 0', display: 'flex', justifyContent: 'center', alignItems: 'center', color: near > 0.5 ? text : muted }}>
              {o}
            </div>
          );
        })}
      </div>
    </AbsoluteFill>
  );
};
