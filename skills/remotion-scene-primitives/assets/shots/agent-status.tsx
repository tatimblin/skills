/**
 * Agent status: a dot spinner, status lines swapping, and an honest timer. Motion lives in agent-status.view.ts
 * (pure); this file renders it. Needs ../path, ../tokens, ../useShotTime.
 *
 * Invariants to keep if you copy and edit: render from view() only; the timer is elapsed shot time × `rate`
 * (mark compressed waits with the real total, never a made-up count).
 */
import React from 'react';
import { useShot } from '../useShotTime';
import { defaults, view, type StatusMotion } from './agent-status.view';

export { defaults, view, type StatusMotion } from './agent-status.view';

export type AgentStatusProps = Partial<Omit<StatusMotion, 'count'>> & {
  /** The status lines: strings or any nodes (an icon and a label). */
  steps: React.ReactNode[];
  /** Replace the dot spinner: gets the lit dot (0-8). */
  spinner?: (lit: number) => React.ReactNode;
  /** Hide the timer. */
  timer?: boolean;
  /** Output time in seconds; wins over `lead`. */
  clock?: number;
  style?: React.CSSProperties;
};

export const AgentStatus: React.FC<AgentStatusProps> = ({ steps, spinner, timer = true, clock, style, ...motion }) => {
  const lead = motion.lead ?? defaults.lead;
  const { t, seconds } = useShot(lead, clock);
  const v = view(t, { ...motion, lead, seconds: motion.seconds ?? seconds, count: steps.length });
  const line = v.layers[1 + v.step];
  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: 14, fontFamily: "'JetBrains Mono', monospace", fontSize: 22, color: '#8a8f98', ...style }}>
      {spinner ? (
        spinner(v.lit)
      ) : (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 3px)', gap: 3 }}>
          {Array.from({ length: 9 }, (_, k) => (
            <div key={k} style={{ width: 3, height: 3, borderRadius: 2, background: '#f2f2f3', opacity: k === v.lit ? 1 : 0.25 }} />
          ))}
        </div>
      )}
      <span style={{ opacity: line.opacity, translate: `0px ${line.y}px` }}>{steps[v.step]}</span>
      {timer ? (
        <span style={{ marginLeft: 'auto', color: '#5c6068' }}>
          {Math.floor(v.secs / 60)}:{String(v.secs % 60).padStart(2, '0')}
        </span>
      ) : null}
    </div>
  );
};
