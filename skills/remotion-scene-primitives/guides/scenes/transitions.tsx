import React from 'react';
import { AbsoluteFill } from 'remotion';
import { EASE } from '../../assets/tokens';
import { BlurThrough } from '../../snippets/blur-through';
import { TravelThrough } from '../../snippets/travel-through';
import { WhipReangle } from '../../snippets/whip';
import { AppWindow, Bar, Box, Lines, Row } from '../Placeholder';
import { useBetween } from '../time';
import { G, PANEL } from '../tokens';

const ShotA: React.FC = () => (
  <AbsoluteFill style={{ background: G.black, alignItems: 'center', justifyContent: 'center' }}>
    <AppWindow width={1600} height={900}>
      <Box w={900} h={420} color={G.blue} pad={60}>
        <Lines widths={[380, 600, 300]} h={34} gap={40} />
      </Box>
    </AppWindow>
  </AbsoluteFill>
);

const ShotB: React.FC = () => (
  <AbsoluteFill style={{ background: G.black, alignItems: 'center', justifyContent: 'center', gap: 40 }}>
    {[0, 1, 2].map((i) => (
      <Row key={i} w={1300} h={150} fill={G.red} icon={G.chrome} widths={[480 - i * 60, 160]} />
    ))}
  </AbsoluteFill>
);

export const BlurThroughGuide: React.FC = () => <BlurThrough a={<ShotA />} b={<ShotB />} aSeconds={1.2} bSeconds={1.4} />;

/** A dial seen from above, with one red bead on its rim to show where the camera swings. */
const Dial: React.FC = () => (
  <svg width={1100} height={1100} viewBox="0 0 1100 1100">
    <circle cx={550} cy={550} r={520} fill="none" stroke={G.blue} strokeWidth={14} />
    {Array.from({ length: 72 }, (_, i) => {
      const a = (i / 72) * 2 * Math.PI;
      const r1 = i % 6 === 0 ? 440 : 470;
      return <line key={i} x1={550 + 505 * Math.sin(a)} y1={550 - 505 * Math.cos(a)} x2={550 + r1 * Math.sin(a)} y2={550 - r1 * Math.cos(a)} stroke={G.blue} strokeWidth={8} />;
    })}
    <circle cx={550 + 520 * Math.sin(0.6)} cy={550 - 520 * Math.cos(0.6)} r={70} fill={G.red} />
  </svg>
);

export const WhipGuide: React.FC = () => (
  <WhipReangle at={0.5} seconds={0.8}>
    <Dial />
  </WhipReangle>
);

export const LiftToTaglineGuide: React.FC = () => {
  // the hero carries the speed it already had: constant, not accelerating from rest
  const lift = useBetween(0, 2);
  const heroOpacity = 1 - useBetween(0.7, 2);
  const tag = useBetween(0.5, 1.1, EASE.out);
  return (
    <AbsoluteFill style={{ background: G.black, perspective: 1400 }}>
      <AbsoluteFill style={{ alignItems: 'center', justifyContent: 'center', opacity: heroOpacity, transform: `translateY(${-lift * 1080 * 0.6}px) rotateX(${5 + 15 * lift}deg)` }}>
        <Box w={1000} h={560} color={G.red} r={36} pad={70}>
          <Lines widths={[400, 640, 520]} h={36} gap={44} />
        </Box>
      </AbsoluteFill>
      <AbsoluteFill style={{ alignItems: 'center', justifyContent: 'center', paddingTop: 1080 * 0.25, gap: 34 }}>
        <div style={{ opacity: tag, translate: `0px ${(1 - tag) * 8}px`, display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 34 }}>
          <Bar w={900} h={64} />
          <Bar w={560} h={64} />
        </div>
      </AbsoluteFill>
    </AbsoluteFill>
  );
};

/** The camera slides past the blue window to the red one at one speed; the grey arrow is that speed, unchanged. */
export const TravelThroughGuide: React.FC = () => (
  <AbsoluteFill style={{ background: G.black }}>
    <TravelThrough
      a={
        <AppWindow width={1000} height={640}>
          <Box w={560} h={260} color={G.blue} pad={40}>
            <Lines widths={[260, 380, 200]} h={28} gap={30} />
          </Box>
        </AppWindow>
      }
      b={
        <AppWindow width={1000} height={640}>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 26 }}>
            {[0, 1, 2].map((i) => (
              <Row key={i} w={680} h={110} fill={G.red} icon={G.chrome} widths={[300 - i * 40, 100]} />
            ))}
          </div>
        </AppWindow>
      }
      gap={1500}
      speed={650}
      start={-250}
    />
    <div style={{ position: 'absolute', left: PANEL.w / 2 - 260, top: PANEL.h - 120, display: 'flex', alignItems: 'center' }}>
      <div style={{ width: 440, height: 22, background: G.chrome3 }} />
      <div style={{ width: 0, height: 0, borderTop: '40px solid transparent', borderBottom: '40px solid transparent', borderLeft: `70px solid ${G.chrome3}` }} />
    </div>
  </AbsoluteFill>
);
