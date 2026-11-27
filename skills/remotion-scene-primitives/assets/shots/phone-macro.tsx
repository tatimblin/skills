/**
 * Phone macro: the camera hovers over a phone screen at a steep tilt and travels down it; glass controls pop in.
 * Motion lives in phone-macro.view.ts (pure); this file renders it. Needs ../DepthOfField, ../path,
 * ../useShotTime.
 *
 * Invariants to keep if you copy and edit: render from view() and popAt() only; the phone is never shown whole
 * (zoom 2.5-3); depth of field wraps the whole perspective container, never the plane; keep glass elements few
 * (backdrop-filter is expensive to render).
 */
import React from 'react';
import { AbsoluteFill } from 'remotion';
import { DepthOfField } from '../DepthOfField';
import { useShot, useShotTime } from '../useShotTime';
import { defaults, popAt, view, type PhoneMotion } from './phone-macro.view';

export { defaults, popAt, view, type PhoneMotion } from './phone-macro.view';

export type PhoneMacroProps = Partial<PhoneMotion> & {
  /** The phone's screen: any UI at its native size. */
  screen: React.ReactNode;
  /** Output time in seconds; wins over `lead`. */
  clock?: number;
  perspective?: number;
  band?: number;
  blur?: number;
};

export const PhoneMacro: React.FC<PhoneMacroProps> = ({ screen, clock, perspective = 1400, band = 34, blur = 8, ...motion }) => {
  const lead = motion.lead ?? defaults.lead;
  const { t, seconds } = useShot(lead, clock);
  const p = { ...defaults, ...motion, lead, seconds: motion.seconds ?? seconds };
  const v = view(t, p);
  const pose = v.pose!;
  const plane = (
    <AbsoluteFill style={{ background: '#000', perspective }}>
      <div
        style={{
          position: 'absolute', left: '50%', top: '50%', width: p.width, height: p.height, transformOrigin: '0 0',
          transform: `scale(${pose.zoom}) rotateX(${pose.tilt}deg) rotateY(${pose.yaw ?? 0}deg) rotateZ(${pose.turn}deg) translate(${-pose.x}px, ${-pose.y}px)`,
          borderRadius: 55, overflow: 'hidden', background: '#0b0c0d',
          boxShadow: '0 0 0 6px #1a1a1c, 0 0 0 7px rgba(255,255,255,0.12)',
        }}
      >
        {screen}
      </div>
    </AbsoluteFill>
  );
  if (typeof v.focus !== 'number') return plane;
  return (
    <DepthOfField at={v.focus} band={band} feather={14} blur={blur} vignette={false}>
      {plane}
    </DepthOfField>
  );
};

/** A floating glass control that pops in at `at` seconds on the shot clock, with a little overshoot. */
export const GlassPop: React.FC<{ at: number; lead?: number; clock?: number; children: React.ReactNode }> = ({ at, lead = 1, clock, children }) => {
  const p = popAt(useShotTime(lead, clock), at);
  return (
    <div
      style={{
        scale: 0.6 + 0.4 * p, opacity: Math.min(1, p * 2), padding: '10px 18px', borderRadius: 999,
        background: 'rgba(255,255,255,0.06)', backdropFilter: 'blur(20px)',
        boxShadow: 'inset 0 1px 0 rgba(255,255,255,0.2), 0 0 0 1px rgba(255,255,255,0.08)',
      }}
    >
      {children}
    </div>
  );
};
