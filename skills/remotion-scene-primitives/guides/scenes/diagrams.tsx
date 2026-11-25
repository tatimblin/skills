import React from 'react';
import { AbsoluteFill, interpolate, random, useCurrentFrame, useVideoConfig } from 'remotion';
import { Comet, SelfDrawingPath } from '../../assets/SelfDrawingPath';
import { Slab } from '../../assets/Slab';
import { TiltedPlane } from '../../assets/TiltedPlane';
import { EASE, clamp } from '../../assets/tokens';
import { Bar, Box } from '../Placeholder';
import { useBetween, useSeconds } from '../time';
import { G } from '../tokens';

const R = 700;
const C = 800;
const RING = `M ${C} ${C - R} a ${R} ${R} 0 1 1 0 ${2 * R} a ${R} ${R} 0 1 1 0 ${-2 * R}`;
const onRing = (f: number, r = R): [number, number] => [C + r * Math.sin(f * 2 * Math.PI), C - r * Math.cos(f * 2 * Math.PI)];

export const OrbitRingGuide: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const steps = 5;
  const head = interpolate(frame, [0, 1.8 * fps, 3.6 * fps], [0, 1 / steps, 2 / steps], { ...clamp, easing: EASE.inOut });
  return (
    <TiltedPlane width={2 * C} height={2 * C} from={{ x: C, y: C, zoom: 0.72, tilt: 58, turn: -15 }} to={{ x: C, y: C, zoom: 0.78, tilt: 56, turn: -18 }}>
      <svg width={2 * C} height={2 * C} style={{ position: 'absolute', overflow: 'visible' }}>
        <path d={RING} fill="none" stroke={G.blue} strokeWidth={20} />
        <circle cx={C} cy={C} r={R - 90} fill="none" stroke={G.blue} strokeOpacity={0.7} strokeWidth={16} strokeDasharray="3 40" />
        <Comet d={RING} head={head} tail={0.2} width={60} color={G.red} />
      </svg>
      {Array.from({ length: steps }, (_, i) => {
        const [x, y] = onRing(i / steps, R + 110);
        const near = Math.max(0, 1 - Math.abs(head - i / steps) * steps * 1.5);
        return <Bar key={i} w={300} h={70} style={{ position: 'absolute', left: x - 150, top: y - 35, opacity: 0.45 + 0.55 * near }} />;
      })}
    </TiltedPlane>
  );
};

const LABELS = [700, 460, 880, 560];

export const DialCarouselGuide: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const every = 1.5;
  const step = Math.min(LABELS.length - 1, Math.floor(frame / (every * fps)));
  const local = frame - step * every * fps;
  const settle = step === 0 ? 0 : interpolate(local, [0, 0.5 * fps], [-1, 0], { ...clamp, easing: EASE.inOut });
  const turn = (step + settle) * 4;
  const fade = step === 0 ? 1 : interpolate(local, [0, 0.15 * fps], [0, 1], clamp);
  const mask = 'radial-gradient(ellipse 60% 65% at 50% 55%, black 40%, transparent 100%)';
  return (
    <AbsoluteFill style={{ background: G.black, perspective: 900, overflow: 'hidden' }}>
      <AbsoluteFill style={{ maskImage: mask, WebkitMaskImage: mask }}>
        <div style={{ position: 'absolute', left: '50%', top: '55%', width: 2400, height: 700, overflow: 'hidden', transformOrigin: '0 0', transform: 'rotateX(62deg) translate(-1200px, 0px)' }}>
          <div style={{ position: 'absolute', left: 0, top: 0, width: 2400, height: 2400, borderRadius: '50%', boxShadow: `inset 0 0 0 16px ${G.blue}`, rotate: `${turn}deg` }}>
            {Array.from({ length: 180 }, (_, i) => (
              <div
                key={i}
                style={{ position: 'absolute', left: 1200, top: 0, width: i === 2 ? 26 : 12, height: i % 5 === 0 ? 120 : 70, background: i === 2 ? G.red : G.blue, transformOrigin: '0 1200px', rotate: `${i * 2}deg` }}
              />
            ))}
          </div>
          <Bar w={420} h={34} style={{ position: 'absolute', left: 1200 - 210, top: 150, opacity: 0.7 }} />
        </div>
        <div style={{ position: 'absolute', left: '50%', top: '55%', width: 44, height: 44, margin: -22, borderRadius: 22, background: G.blue, boxShadow: `0 0 30px ${G.blue}` }} />
        <div style={{ position: 'absolute', left: 0, right: 0, top: '30%', display: 'flex', justifyContent: 'center', opacity: fade }}>
          <Bar w={LABELS[step]} h={70} color={G.red} />
        </div>
      </AbsoluteFill>
    </AbsoluteFill>
  );
};

const W = 1600;
const H = 900;

export const ConvergingStrandsGuide: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const cx = W * 0.68;
  const cy = H * 0.5;
  const drift = interpolate(frame, [0, 3.5 * fps], [0, -60]);
  const strands = Array.from({ length: 30 }, (_, i) => {
    const y = H * (0.06 + 0.88 * random(`y${i}`));
    const x = W * 0.08 * random(`x${i}`);
    return { x, y, d: `M ${x} ${y} C ${cx * 0.5} ${y}, ${cx * 0.7} ${cy}, ${cx} ${cy}` };
  });
  const out = interpolate(frame, [1.6 * fps, 2.4 * fps], [0, 1], { ...clamp, easing: EASE.inOut });
  return (
    <AbsoluteFill style={{ background: G.black, perspective: 1400 }}>
      <div style={{ position: 'absolute', left: '50%', top: '50%', width: W, height: H, margin: `${-H / 2}px 0 0 ${-W / 2}px`, borderRadius: 30, background: G.chrome, transformStyle: 'preserve-3d', transform: `rotateX(30deg) rotateY(-15deg) rotateZ(-8deg) translateX(${drift}px)` }}>
        <Slab depth={48} radius={30} />
        <svg width={W} height={H} style={{ position: 'absolute' }}>
          {strands.map((s, i) => {
            const p = interpolate(frame, [i * 2, i * 2 + 1.2 * fps], [0, 1], { ...clamp, easing: EASE.inOut });
            return <path key={i} d={s.d} pathLength={1} fill="none" stroke={G.red} strokeWidth={5} strokeDasharray="1 1" strokeDashoffset={1 - p} />;
          })}
          <path d={`M ${cx} ${cy} H ${W - 60}`} pathLength={1} fill="none" stroke={G.blue} strokeWidth={16} strokeLinecap="round" strokeDasharray="1 1" strokeDashoffset={1 - out} />
        </svg>
        {[3, 8, 14, 21].map((k) => (
          <div key={k} style={{ position: 'absolute', left: strands[k].x + 30, top: strands[k].y - 46, display: 'flex', gap: 12, alignItems: 'center', translate: `${drift * 0.3}px 0px` }}>
            <div style={{ width: 22, height: 22, background: G.chrome3 }} />
            <Bar w={120} h={20} />
          </div>
        ))}
        <Bar w={220} h={36} style={{ position: 'absolute', left: cx + 60, top: cy - 90, opacity: out }} />
        <Bar w={300} h={28} style={{ position: 'absolute', left: 60, top: 40, opacity: 0.6 }} />
      </div>
    </AbsoluteFill>
  );
};

export const SelfDrawingGuide: React.FC = () => {
  const slide = useBetween(0.3, 0.7, EASE.out);
  const rowH = 140;
  const x = 46;
  const r = 20;
  const items = [520, 400, 600, 460];
  const lastY = items.length * rowH + rowH / 2;
  return (
    <AbsoluteFill style={{ background: G.black }}>
      <div style={{ position: 'absolute', left: 420, top: 150 }}>
        <svg width={300} height={lastY + rowH} style={{ position: 'absolute', overflow: 'visible' }}>
          <SelfDrawingPath d={`M ${x} ${rowH * 0.78} V ${lastY - r}`} start={0.7} duration={0.8} stroke={G.red} width={10} />
          {items.map((_, i) => {
            const y = (i + 1) * rowH + rowH / 2;
            return <SelfDrawingPath key={i} d={`M ${x} ${y - r} Q ${x} ${y} ${x + r} ${y} H ${x + 90}`} start={1.3 + i * 0.12} duration={0.2} stroke={G.red} width={10} />;
          })}
        </svg>
        <div style={{ height: rowH, display: 'flex', alignItems: 'center', gap: 40 }}>
          <Box w={92} h={92} color={G.blue} r={22} />
          <Bar w={420} h={44} />
        </div>
        {items.map((w, i) => (
          <div key={i} style={{ height: rowH, display: 'flex', alignItems: 'center', gap: 30, paddingLeft: 150, translate: `${slide * 40}px 0px` }}>
            <Box w={60} h={60} color={G.chrome3} r={14} />
            <Bar w={w} h={36} />
          </div>
        ))}
      </div>
    </AbsoluteFill>
  );
};

type GNode = { x: number; y: number; w: number };
const NODES: GNode[] = [
  { x: 300, y: 300, w: 220 },
  { x: 700, y: 180, w: 280 },
  { x: 620, y: 560, w: 200 },
  { x: 1100, y: 380, w: 260 },
  { x: 1000, y: 780, w: 240 },
  { x: 1500, y: 240, w: 220 },
  { x: 1450, y: 640, w: 300 },
  { x: 1850, y: 480, w: 240 },
  { x: 1800, y: 900, w: 200 },
  { x: 2200, y: 700, w: 260 },
];
const EDGES: [number, number][] = [
  [0, 1], [0, 2], [1, 3], [2, 4], [3, 5], [3, 6], [4, 6], [6, 7], [6, 8], [7, 9],
];
/** A node comes into the band when the drift's sweep reaches it: the further along x + y, the later. */
const seenAt = (n: GNode) => 0.2 + ((n.x + n.y) / 3000) * 4;

export const NodeGraphGuide: React.FC = () => {
  const t = useSeconds();
  return (
    <TiltedPlane width={2500} height={1200} from={{ x: 800, y: 500, zoom: 0.92, tilt: 35, turn: -10, yaw: -15 }} to={{ x: 1500, y: 600, zoom: 0.97, tilt: 35, turn: -10, yaw: -15 }}>
      <svg width={2500} height={1200} style={{ position: 'absolute' }}>
        {EDGES.map(([a, b]) => {
          const na = NODES[a];
          const nb = NODES[b];
          const mx = (na.x + nb.x) / 2;
          const d = `M ${na.x} ${na.y} H ${mx - 24} Q ${mx} ${na.y} ${mx} ${na.y + Math.sign(nb.y - na.y) * 24} V ${nb.y} H ${nb.x}`;
          return <SelfDrawingPath key={`${a}-${b}`} d={d} start={Math.max(seenAt(na), seenAt(nb))} duration={0.6} stroke={G.red} width={8} />;
        })}
      </svg>
      {NODES.map((n, i) => {
        const p = interpolate(t, [seenAt(n) - 0.4, seenAt(n)], [0, 1], clamp);
        return (
          <div key={i} style={{ position: 'absolute', left: n.x, top: n.y, translate: '-50% -70%', opacity: 0.3 + 0.7 * p, filter: `blur(${(1 - p) * 12}px)`, display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 16 }}>
            <Bar w={n.w * 0.5} h={18} style={{ opacity: 0.6 }} />
            <div style={{ padding: '22px 36px', borderRadius: 999, background: G.black, boxShadow: `inset 0 0 0 10px ${G.blue}` }}>
              <Bar w={n.w * 0.7} h={28} />
            </div>
          </div>
        );
      })}
    </TiltedPlane>
  );
};

type Frag = { x: number; y: number; z: number; w: number; node?: number };
const FRAGS: Frag[] = Array.from({ length: 34 }, (_, i) => ({
  x: (random(`fx${i}`) - 0.5) * 2400,
  y: (random(`fy${i}`) - 0.5) * 1300,
  z: -Math.floor(random(`fz${i}`) * 4) * 300,
  w: 120 + random(`fw${i}`) * 240,
}));
const NODE_FRAGS: Frag[] = [
  { x: -420, y: -120, z: -300, w: 260, node: 0 },
  { x: 60, y: 140, z: -450, w: 300, node: 1 },
  { x: 460, y: -60, z: -600, w: 260, node: 2 },
];

export const DepthDollyGuide: React.FC = () => {
  const t = useSeconds();
  const camZ = interpolate(t, [0, 5], [0, 520], clamp);
  const camX = interpolate(t, [0, 5], [0, -80], clamp);
  const focusZ = -150;
  return (
    <AbsoluteFill style={{ background: G.black, perspective: 900 }}>
      <div style={{ position: 'absolute', left: '50%', top: '50%', transformStyle: 'preserve-3d' }}>
        {[...FRAGS, ...NODE_FRAGS].map((f, i) => {
          const z = f.z + camZ;
          if (z > 800) return null;
          const lit = f.node === undefined ? 0 : interpolate(t, [0.6 + f.node * 1.1, 0.9 + f.node * 1.1], [0, 1], clamp);
          return (
            <div key={i} style={{ position: 'absolute', translate: '-50% -50%', transform: `translate3d(${f.x + camX}px, ${f.y}px, ${z}px)`, filter: `blur(${Math.abs(z - focusZ) / 80}px)` }}>
              {f.node === undefined ? (
                <Bar w={f.w} h={22} style={{ opacity: 0.55 }} />
              ) : (
                <div style={{ padding: '30px 44px', borderRadius: 12, background: lit > 0.5 ? G.red : G.black, boxShadow: `inset 0 0 0 10px ${lit > 0.5 ? G.red : G.blue}` }}>
                  <Bar w={f.w} h={30} />
                </div>
              )}
            </div>
          );
        })}
      </div>
    </AbsoluteFill>
  );
};

