/**
 * End card sequence: feature -> availability -> lockup, each card resolving out of a blur on black. Motion lives in
 * end-card.view.ts (pure); this file renders it. Needs ../path, ../tokens, ../useShotTime. For any other run of
 * cards, assets/EndCard.tsx (`EndCard`, `Line`, `Lockup`) does the same with a beats list.
 *
 * Exempt from the cut-into-motion audit: the start of an end card is the beat (lead 0). Invariants to keep if you
 * copy and edit: render from view() and blurAt() only; the last card never fades out; use your own mark, never
 * another company's.
 */
import React from 'react';
import { AbsoluteFill } from 'remotion';
import { FONT, INK } from '../tokens';
import { useShotTime } from '../useShotTime';
import { blurAt, defaults, view, type EndMotion } from './end-card.view';

export { blurAt, defaults, view, type EndMotion } from './end-card.view';

export type EndSequenceProps = Partial<EndMotion> & {
  feature: React.ReactNode;
  availability?: React.ReactNode;
  /** Your own logo, if any. */
  mark?: React.ReactNode;
  company: string;
  /** Replace the three cards with your own (one node per entry of `holds`). */
  cards?: React.ReactNode[];
  /** Output time in seconds; wins over `lead`. */
  clock?: number;
};

const line: React.CSSProperties = { fontFamily: FONT.sans, fontWeight: 500, fontSize: 56, letterSpacing: '-0.015em', color: INK.text };

export const EndSequence: React.FC<EndSequenceProps> = ({ feature, availability = 'Now available', mark, company, cards, clock, ...motion }) => {
  const p = { ...defaults, ...motion };
  const t = useShotTime(p.lead, clock);
  const v = view(t, p);
  const nodes = cards ?? [
    <div key="f" style={line}>{feature}</div>,
    <div key="a" style={{ ...line, color: '#b4b8bf' }}>{availability}</div>,
    <div key="l" style={{ display: 'flex', alignItems: 'center', gap: 22 }}>
      {mark ? <div style={{ width: 60, height: 60 }}>{mark}</div> : null}
      <div style={{ ...line, fontWeight: 600, fontSize: 54, letterSpacing: '-0.02em' }}>{company}</div>
    </div>,
  ];
  return (
    <AbsoluteFill style={{ background: '#000' }}>
      {v.layers.map((l, i) =>
        (l.opacity ?? 0) > 0 ? (
          <AbsoluteFill key={l.id} style={{ alignItems: 'center', justifyContent: 'center' }}>
            <div style={{ opacity: l.opacity, filter: `blur(${blurAt(t, i, p)}px)` }}>{nodes[i]}</div>
          </AbsoluteFill>
        ) : null,
      )}
    </AbsoluteFill>
  );
};
