/**
 * Instrument dial with a label carousel: a huge ring seen from a low angle as a horizon, a bead at its top, a
 * readout swapping above it while the dial keeps turning. Motion lives in dial-carousel.view.ts (pure); this file
 * only renders it. Needs ../path, ../useShotTime.
 *
 * Invariants to keep if you copy and edit: render from view() only; only the ring's top 700 px exist as a plane
 * (so no part of it swings behind the camera); the mask sits on a wrapper above the rotated plane.
 */
import React from 'react';
import { useShot } from '../useShotTime';
import { defaults, view, type DialMotion } from './dial-carousel.view';

export { defaults, dialTurn, stepAt, view, type DialMotion } from './dial-carousel.view';

export type DialCarouselProps = Partial<Omit<DialMotion, 'count'>> & {
  labels: string[];
  caption: string;
  /** Draws a readout (mono caps by default). */
  renderLabel?: (label: string, i: number) => React.ReactNode;
  /** Draws the caption lying on the dial. */
  renderCaption?: (caption: string) => React.ReactNode;
  /** The dial's colour, the bead, and one tick to mark (-1 for none). */
  stroke?: string;
  bead?: React.ReactNode;
  mark?: { index: number; color: string };
  /** Tick and rim width, px (1.5 by default; the marked tick is twice it). */
  tick?: number;
  /** Readout size in px; 4% of a 1080 frame by default. */
  size?: number;
  clock?: number;
  perspective?: number;
};

export const DialCarousel: React.FC<DialCarouselProps> = ({
  labels,
  caption,
  renderLabel = (l) => l,
  renderCaption = (c) => <div style={{ fontFamily: "'JetBrains Mono', monospace", fontSize: 22, letterSpacing: '0.3em', color: '#666', whiteSpace: 'nowrap' }}>{c}</div>,
  stroke = 'rgba(255,255,255,0.45)',
  bead = <div style={{ width: 8, height: 8, margin: -4, borderRadius: 4, background: '#fff', boxShadow: '0 0 8px #fff, 0 0 24px rgba(255,255,255,0.6)' }} />,
  mark,
  tick = 1.5,
  size = 43,
  clock,
  perspective = 900,
  ...motion
}) => {
  const lead = motion.lead ?? defaults.lead;
  const { t, seconds } = useShot(lead, clock);
  const v = view(t, { ...motion, lead, seconds: motion.seconds ?? seconds, count: labels.length });
  const dial = v.layers[0];
  const mask = 'radial-gradient(ellipse 55% 60% at 50% 55%, black 35%, transparent 100%)';
  return (
    <div style={{ position: 'absolute', inset: 0, background: '#000', perspective, overflow: 'hidden' }}>
      <div style={{ position: 'absolute', inset: 0, scale: v.pose!.zoom, maskImage: mask, WebkitMaskImage: mask }}>
        <div style={{ position: 'absolute', left: '50%', top: '55%', width: 2400, height: 700, overflow: 'hidden', transformOrigin: '0 0', transform: `rotateX(${v.pose!.tilt}deg) translate(-1200px, 0px)` }}>
          <div style={{ position: 'absolute', left: 0, top: 0, width: 2400, height: 2400, borderRadius: '50%', boxShadow: `inset 0 0 0 ${tick}px ${stroke}`, rotate: `${dial.rz}deg` }}>
            {Array.from({ length: 180 }, (_, i) => (
              <div
                key={i}
                style={{ position: 'absolute', left: 1200, top: 0, width: mark?.index === i ? 2 * tick : tick, height: i % 5 === 0 ? 56 : 32, background: mark?.index === i ? mark.color : stroke, transformOrigin: '0 1200px', rotate: `${i * 2}deg` }}
              />
            ))}
          </div>
          <div style={{ position: 'absolute', left: 1200, top: 90, translate: '-50% 0' }}>{renderCaption(caption)}</div>
        </div>
        <div style={{ position: 'absolute', left: '50%', top: '55%' }}>{bead}</div>
        {labels.map((l, i) => {
          const r = v.layers[1 + i];
          if (!r.opacity) return null;
          return (
            <div key={i} style={{ position: 'absolute', left: 0, right: 0, top: '33%', display: 'flex', justifyContent: 'center', textAlign: 'center', fontFamily: "'JetBrains Mono', monospace", fontSize: size, letterSpacing: '0.12em', color: '#fff', opacity: r.opacity, translate: `0px ${r.y}px` }}>
              {renderLabel(l, i)}
            </div>
          );
        })}
      </div>
    </div>
  );
};
