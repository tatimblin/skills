/**
 * Dim the rest: what was there drops to a quarter and the new element arrives at full strength, in one crop.
 * Motion lives in dim-the-rest.view.ts (pure); this file only renders it. Needs ../path, ../tokens, ../useShotTime.
 *
 * Invariants to keep if you copy and edit: render from view() only (each layer's rise and opacity; its blur follows
 * dimAt()); layers overlap in place, each positioned by its own content.
 */
import React from 'react';
import { AbsoluteFill } from 'remotion';
import { useShot } from '../useShotTime';
import { defaults, dimAt, view, type DimMotion } from './dim-the-rest.view';

export { defaults, dimAt, view, type DimMotion } from './dim-the-rest.view';

/** A layer: when it arrives (shot clock, s) and what it is (absolutely positioned content). */
export type DimLayer = { at: number; node: React.ReactNode };

export type DimTheRestProps = Partial<Omit<DimMotion, 'ats'>> & {
  /** The layers: any UI, each placed by its own absolute content. */
  layers: DimLayer[];
  /** Blur on a dimmed layer, px (2-4 for a softer separation). */
  blur?: number;
  background?: string;
  /** Output time in seconds; wins over `lead`. */
  clock?: number;
};

export const DimTheRest: React.FC<DimTheRestProps> = ({ layers, blur = 0, background = '#0b0c0d', clock, ...motion }) => {
  const lead = motion.lead ?? defaults.lead;
  const { t, seconds } = useShot(lead, clock);
  const m = { ...motion, lead, seconds, ats: layers.map((l) => l.at) };
  const v = view(t, m);
  return (
    <AbsoluteFill style={{ background }}>
      {layers.map((l, i) => (
        <AbsoluteFill key={i} style={{ opacity: v.layers[i].opacity, filter: blur ? `blur(${dimAt(t, i, m) * blur}px)` : undefined, translate: `${v.layers[i].x}px ${v.layers[i].y}px` }}>
          {l.node}
        </AbsoluteFill>
      ))}
    </AbsoluteFill>
  );
};
