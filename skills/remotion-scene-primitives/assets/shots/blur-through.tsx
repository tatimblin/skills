/**
 * Blur through: shot A blurs out while shot B resolves in, both still drifting. Motion lives in
 * blur-through.view.ts (pure); this file renders it. Needs ../path, ../tokens, ../useShotTime.
 *
 * Invariants to keep if you copy and edit: render from view() only; keep the black ground outside the blurred
 * layers (a blurred full-frame fill pulls transparency in at the edges). Each side sits in its own Sequence, so
 * its content's frame 0 is where it first appears.
 */
import React from 'react';
import { AbsoluteFill, Sequence, useVideoConfig } from 'remotion';
import { useShotTime } from '../useShotTime';
import { defaults, view, type BlurThroughMotion } from './blur-through.view';

export { crossAt, defaults, view, type BlurThroughMotion, type Drift } from './blur-through.view';

export type BlurThroughProps = Partial<BlurThroughMotion> & {
  /** The outgoing and the incoming shot: any scene. */
  a: React.ReactNode;
  b: React.ReactNode;
  /** Output time in seconds; wins over `lead`. */
  clock?: number;
};

export const BlurThrough: React.FC<BlurThroughProps> = ({ a, b, clock, ...motion }) => {
  const p = { ...defaults, ...motion };
  const t = useShotTime(p.lead, clock);
  const { fps } = useVideoConfig();
  const v = view(t, { ...p, seconds: p.aSeconds + p.bSeconds - p.overlap });
  const aLen = Math.round(p.aSeconds * fps);
  const len = Math.round(p.overlap * fps);
  const style = (i: number): React.CSSProperties => {
    const l = v.layers[i];
    const o = l.opacity ?? 1;
    return { opacity: o, filter: o < 1 ? `blur(${(1 - o) * p.blur}px)` : undefined, transform: `translate(${l.x}px, ${l.y}px) scale(${l.scale ?? 1})` };
  };
  return (
    <AbsoluteFill style={{ background: '#000' }}>
      <Sequence durationInFrames={aLen} name="A">
        <AbsoluteFill style={style(0)}>{a}</AbsoluteFill>
      </Sequence>
      <Sequence from={aLen - len} durationInFrames={Math.round(p.bSeconds * fps)} name="B">
        <AbsoluteFill style={style(1)}>{b}</AbsoluteFill>
      </Sequence>
    </AbsoluteFill>
  );
};
