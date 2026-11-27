/**
 * Card cascade: product cards travel up through 3D space one after another, tumbling, their depth layers
 * converging; the last slows toward face-on without ever stopping. Motion lives in card-cascade.view.ts (pure);
 * this file renders it. Needs ../path, ../useShotTime.
 *
 * Invariants to keep if you copy and edit: render from view() only; each card div keeps `transform-style:
 * preserve-3d` with no filter or opacity < 1 on it, or its slab (the 1 px slices behind the face) flattens away.
 */
import React from 'react';
import { AbsoluteFill } from 'remotion';
import { useShot } from '../useShotTime';
import { defaults, explodeAt, view, type CardAngles, type CascadeMotion } from './card-cascade.view';

export { defaults, explodeAt, progress, view, type CardAngles, type CascadeMotion } from './card-cascade.view';

/** A card: its depth layers (0 = the face; later ones its text and chips, transparent around them) and its tumble. */
export type Card = CardAngles & { layers: React.ReactNode[] };

export type CardCascadeProps = Partial<Omit<CascadeMotion, 'cards'>> & {
  cards: Card[];
  /** Each card's thickness in px (lit rim to dark back); 0 = paper. */
  depth?: number;
  /** Card width, px (about half the frame). */
  width?: number;
  perspective?: number;
  /** Output time in seconds; wins over `lead`. */
  clock?: number;
};

export const CardCascade: React.FC<CardCascadeProps> = ({ cards, depth = 26, width = 860, perspective = 1400, clock, ...motion }) => {
  const lead = motion.lead ?? defaults.lead;
  const { t, seconds } = useShot(lead, clock);
  const m = { ...defaults, ...motion, lead, seconds: motion.seconds ?? seconds, cards: cards.map(({ ry, rz }) => ({ ry, rz })) };
  const v = view(t, m);
  return (
    <AbsoluteFill style={{ background: '#000', perspective }}>
      {cards.map((card, i) => {
        const l = v.layers[i];
        if (!l.opacity) return null; // still below the frame
        const explode = explodeAt(t, i, m);
        return (
          <div
            key={i}
            style={{
              position: 'absolute', left: '50%', top: '50%', width, translate: '-50% -50%',
              transformStyle: 'preserve-3d',
              transform: `translate3d(${l.x}px, ${l.y}px, 0) rotateX(${l.rx}deg) rotateY(${l.ry}deg) rotateZ(${l.rz}deg)`,
            }}
          >
            {Array.from({ length: depth }, (_, k) => (
              <div key={`slab${k}`} style={{ position: 'absolute', inset: 0, borderRadius: 24, background: k < 2 ? '#8a8a92' : `hsl(240 4% ${Math.round(34 - (k / Math.max(1, depth - 1)) * 26)}%)`, transform: `translateZ(${-(k + 1)}px)` }} />
            ))}
            {card.layers.map((layer, j) => (
              <div key={j} style={{ position: j === 0 ? 'relative' : 'absolute', inset: j === 0 ? undefined : 0, transform: `translateZ(${explode * (j === 0 ? 0 : 60 * j)}px) translateX(${explode * -30 * j}px)` }}>
                {layer}
              </div>
            ))}
          </div>
        );
      })}
    </AbsoluteFill>
  );
};
