import React from 'react';
import { AbsoluteFill } from 'remotion';
import { ConvergingStrands } from '../../assets/shots/converging-strands';
import { DepthDolly } from '../../assets/shots/depth-dolly';
import { DialCarousel } from '../../assets/shots/dial-carousel';
import { NodeGraph } from '../../assets/shots/node-graph';
import { C, OrbitRing, R } from '../../assets/shots/orbit-ring';
import { TreeBuild } from '../../assets/shots/self-drawing-path';
import { Bar, Box } from '../Placeholder';
import { G } from '../tokens';

const RING = `M ${C} ${C - R} a ${R} ${R} 0 1 1 0 ${2 * R} a ${R} ${R} 0 1 1 0 ${-2 * R}`;

/** The shot itself, in guide colours: a blue ring, a red comet, yellow bars for the step labels. */
export const OrbitRingGuide: React.FC = () => (
  <AbsoluteFill style={{ background: G.black }}>
    <OrbitRing
      steps={['a', 'b', 'c', 'd', 'e']}
      ring={
        <>
          <path d={RING} fill="none" stroke={G.blue} strokeWidth={20} />
          <circle cx={C} cy={C} r={R - 90} fill="none" stroke={G.blue} strokeOpacity={0.7} strokeWidth={16} strokeDasharray="3 40" />
        </>
      }
      renderStep={(_s, _i, light) => <Bar w={300} h={70} style={{ translate: '0 -50%', opacity: light }} />}
      color={G.red}
      width={60}
    />
  </AbsoluteFill>
);

const LABELS = [700, 460, 880, 560];

/** The dial turning without stopping; red readout bars swap above it; one red tick shows the turn. */
export const DialCarouselGuide: React.FC = () => (
  <DialCarousel
    labels={LABELS.map(String)}
    caption="caption"
    renderLabel={(l) => <Bar w={Number(l)} h={70} color={G.red} />}
    renderCaption={() => <Bar w={420} h={34} style={{ opacity: 0.7 }} />}
    stroke={G.blue}
    tick={12}
    mark={{ index: 2, color: G.red }}
    bead={<div style={{ width: 44, height: 44, margin: -22, borderRadius: 22, background: G.blue, boxShadow: `0 0 30px ${G.blue}` }} />}
  />
);

/** Red strands drawing in, a blue output line, yellow labels drifting faster than the panel. */
export const ConvergingStrandsGuide: React.FC = () => (
  <ConvergingStrands
    count={30}
    meet={[0.68, 0.5]}
    labels={['a', 'b', 'c', 'd']}
    renderLabel={() => (
      <div style={{ display: 'flex', gap: 12, alignItems: 'center', translate: '18px -24px' }}>
        <div style={{ width: 22, height: 22, background: G.chrome3 }} />
        <Bar w={120} h={20} />
      </div>
    )}
    marker={<Bar w={220} h={36} style={{ translate: '20px -50px' }} />}
    header={<Bar w={300} h={28} style={{ opacity: 0.6 }} />}
    stroke={G.red}
    strokeWidth={5}
    outStroke={G.blue}
    outWidth={16}
    panel={G.chrome}
    depth={48}
  />
);

/** The tree: a blue parent, rows indenting one after another, red stem and elbows drawing. */
export const SelfDrawingGuide: React.FC = () => (
  <AbsoluteFill style={{ background: G.black }}>
    <div style={{ position: 'absolute', left: 420, top: 150 }}>
      <TreeBuild
        parent={
          <div style={{ display: 'flex', alignItems: 'center', gap: 40, marginLeft: -150 }}>
            <Box w={92} h={92} color={G.blue} r={22} />
            <Bar w={420} h={44} />
          </div>
        }
        items={[520, 400, 600, 460].map((w) => (
          <div key={w} style={{ display: 'flex', alignItems: 'center', gap: 30 }}>
            <Box w={60} h={60} color={G.chrome3} r={14} />
            <Bar w={w} h={36} />
          </div>
        ))}
        rowH={140}
        indent={40}
        x={46}
        r={20}
        reach={90}
        inset={150}
        stroke={G.red}
        width={10}
      />
    </div>
  </AbsoluteFill>
);

/** Blue pills sharpening as the sweep reaches them, red connectors drawing between them, yellow types and values. */
export const NodeGraphGuide: React.FC = () => (
  <AbsoluteFill style={{ background: G.black }}>
    <NodeGraph
      stroke={G.red}
      strokeWidth={8}
      blur={12}
      renderNode={(n) => (
        <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 16, translate: '0 -20%' }}>
          <Bar w={n.type.length * 18} h={18} style={{ opacity: 0.6 }} />
          <div style={{ padding: '22px 36px', borderRadius: 999, background: G.black, boxShadow: `inset 0 0 0 10px ${G.blue}` }}>
            <Bar w={n.value.length * 18} h={28} />
          </div>
        </div>
      )}
    />
  </AbsoluteFill>
);

/** Yellow fragments floating, blurred by distance; blue node boxes turning red as each lights. */
export const DepthDollyGuide: React.FC = () => (
  <DepthDolly
    renderFrag={(f, lit) =>
      f.node ? (
        <div style={{ padding: '30px 44px', borderRadius: 12, background: lit > 0.5 ? G.red : G.black, boxShadow: `inset 0 0 0 10px ${lit > 0.5 ? G.red : G.blue}` }}>
          <Bar w={f.text.length * 22} h={30} />
        </div>
      ) : (
        <Bar w={f.text.length * 16} h={22} style={{ opacity: 0.55 }} />
      )
    }
  />
);
