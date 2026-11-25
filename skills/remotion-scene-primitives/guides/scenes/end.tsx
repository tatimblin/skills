import React from 'react';
import { AbsoluteFill, interpolate, spring, useCurrentFrame, useVideoConfig } from 'remotion';
import { EndCard } from '../../assets/EndCard';
import { clamp } from '../../assets/tokens';
import { Bar, Mark, Words } from '../Placeholder';
import { G } from '../tokens';

export const EndCardGuide: React.FC = () => (
  <EndCard
    beats={[
      { content: <Words size={110}>Feature name</Words>, hold: 1.8 },
      { content: <Words size={110} style={{ opacity: 0.6 }}>Now available</Words>, hold: 1.8 },
      {
        content: (
          <div style={{ display: 'flex', alignItems: 'center', gap: 50 }}>
            <Mark size={130} />
            <Words size={116} style={{ fontWeight: 600 }}>Product</Words>
          </div>
        ),
        hold: 4,
        last: true,
      },
    ]}
  />
);

export const PartnerLockupGuide: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const at = 0.6;
  const size = 200;
  const p = spring({ frame: frame - at * fps, fps, config: { damping: 200 } });
  const names = interpolate(frame, [(at + 0.3) * fps, (at + 0.7) * fps], [0, 1], clamp);
  const gap = size * 0.5;
  return (
    <AbsoluteFill style={{ background: G.black, alignItems: 'center', justifyContent: 'center' }}>
      <div style={{ position: 'relative', width: size, height: size }}>
        <div style={{ position: 'absolute', inset: 0, opacity: p, translate: `${-(size + gap) / 2 - (1 - p) * 60}px 0px`, borderRadius: size * 0.24, background: G.red }} />
        <div style={{ position: 'absolute', inset: 0, translate: `${((size + gap) / 2) * p}px 0px` }}>
          <Mark size={size} />
        </div>
      </div>
      <div style={{ marginTop: size * 0.5, opacity: names, display: 'flex', alignItems: 'center', gap: 34 }}>
        <Bar w={240} h={56} />
        <Words size={80} style={{ opacity: 0.5 }}>×</Words>
        <Bar w={200} h={56} />
      </div>
    </AbsoluteFill>
  );
};
