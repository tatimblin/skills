import React from 'react';
import { AbsoluteFill, interpolate, spring, useCurrentFrame, useVideoConfig } from 'remotion';
import { DepthOfField } from '../../assets/DepthOfField';
import { lerp } from '../../assets/path';
import { TiltedPlane, bandAlong, poseAt, type Pose } from '../../assets/TiltedPlane';
import { EASE, clamp } from '../../assets/tokens';
import { ArcIn } from '../../snippets/arc-in';
import { OrbitShot } from '../../snippets/camera-orbit';
import { CardCascade } from '../../snippets/card-cascade';
import { DepthStack } from '../../snippets/depth-stack';
import type { CamKey } from '../../snippets/push-pull';
import { AppWindow, Bar, Box, Field, Lines, Row } from '../Placeholder';
import { PaperStack } from '../../snippets/paper-stack';
import { G, PANEL, VPANEL } from '../tokens';

/** The main area of a generic app: a header, one blue card (the subject), then rows; `marker` makes one row red. */
const AppBody: React.FC<{ w: number; marker?: boolean }> = ({ w, marker }) => (
  <div style={{ display: 'flex', flexDirection: 'column', gap: 30 }}>
    <Bar w={w * 0.3} h={34} />
    <Box w={w * 0.7} h={260} color={G.blue} pad={44}>
      <Lines widths={[w * 0.35, w * 0.5, w * 0.25]} />
    </Box>
    {[0.5, 0.4, 0.55, 0.35].map((f, i) => (
      <Row key={i} w={w * 0.9} fill={marker && i === 2 ? G.red : G.chrome2} widths={[w * f, w * 0.12]} />
    ))}
  </div>
);

export const TiltedPlaneGuide: React.FC = () => (
  <TiltedPlane
    width={1700}
    height={1100}
    from={{ x: 520, y: 380, zoom: 0.72, tilt: 32, turn: -12, yaw: -16 }}
    to={{ x: 1060, y: 600, zoom: 0.86, tilt: 26, turn: -8, yaw: -10 }}
  >
    <AppWindow width={1700} height={1100}>
      <AppBody w={1200} marker />
    </AppWindow>
  </TiltedPlane>
);

const ROW_H = 110;
const ROW_GAP = 24;
const ROW_TOP = 100;
const ROW_LEFT = 190;
/** A row's centre on the sheet, px. */
const rowAt = (i: number): [number, number] => [ROW_LEFT + 660, ROW_TOP + ROW_H / 2 + i * (ROW_H + ROW_GAP)];

/** A sheet of rows rolled and tilted in 3D; the band lies along its rows and racks once, from row 1 to row 5. */
export const DepthOfFieldGuide: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const cam = { from: { x: 850, y: 560, zoom: 0.8, tilt: 30, turn: -16, yaw: -8 }, to: { x: 880, y: 590, zoom: 0.84, tilt: 28, turn: -18, yaw: -6 } };
  const pose: Pose = poseAt(cam, frame / fps, fps, 2);
  const k = interpolate(frame, [0.6 * fps, 1.4 * fps], [0, 1], { ...clamp, easing: EASE.inOut });
  const [r1, r5] = [rowAt(1), rowAt(5)];
  const frameSize = { width: PANEL.w, height: PANEL.h };
  const focus = bandAlong(pose, [lerp(k, r1[0], r5[0]), lerp(k, r1[1], r5[1])], frameSize);
  const band = 12;
  // red ticks on the band's two edges, near the frame's left and right, lying at the band's angle
  const th = (focus.angle * Math.PI) / 180;
  const [ux, uy] = [Math.cos(th), Math.sin(th)];
  const [nx, ny] = [-uy, ux];
  const [cx, cy] = [(focus.cx / 100) * PANEL.w, (focus.at / 100) * PANEL.h];
  const off = (band / 2 / 100) * PANEL.h;
  const tick = (side: number, x: number) => {
    const t = (x - cx) / ux;
    return (
      <div
        key={`${side}${x}`}
        style={{ position: 'absolute', left: cx + ux * t + nx * off * side - 60, top: cy + uy * t + ny * off * side - 7, width: 120, height: 14, background: G.red, rotate: `${focus.angle}deg` }}
      />
    );
  };
  return (
    <AbsoluteFill style={{ background: G.black }}>
      <DepthOfField {...focus} band={band} feather={8} blur={12} vignette={false} size={frameSize}>
        <TiltedPlane width={1700} height={1100} from={pose}>
          <div style={{ position: 'absolute', left: ROW_LEFT, top: ROW_TOP, display: 'flex', flexDirection: 'column', gap: ROW_GAP }}>
            {Array.from({ length: 7 }, (_, i) => (
              <Row key={i} w={1320} h={ROW_H} fill={i === 5 ? G.blue : G.chrome2} widths={[380 + ((i * 173) % 400), 160]} />
            ))}
          </div>
        </TiltedPlane>
      </DepthOfField>
      {[-1, 1].flatMap((side) => [tick(side, 260), tick(side, 1660)])}
    </AbsoluteFill>
  );
};

/**
 * The push-pull snippet's Camera2D, with the frame fixed at one panel: the snippet centres on useVideoConfig()'s
 * width and height, which inside a guide strip are the whole strip's.
 */
const Camera: React.FC<{ keys: CamKey[]; children: React.ReactNode }> = ({ keys, children }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const times = keys.map((k) => k.t * fps);
  const at = (pick: (k: CamKey) => number) => interpolate(frame, times, keys.map(pick), { ...clamp, easing: EASE.inOut });
  const zoom = at((k) => k.zoom);
  return (
    <AbsoluteFill style={{ overflow: 'hidden', background: G.black }}>
      <div style={{ position: 'absolute', transformOrigin: '0 0', transform: `translate(${PANEL.w / 2 - at((k) => k.x) * zoom}px, ${PANEL.h / 2 - at((k) => k.y) * zoom}px) scale(${zoom})` }}>
        {children}
      </div>
    </AbsoluteFill>
  );
};

export const PushPullGuide: React.FC = () => (
  <Camera
    keys={[
      { t: 0, x: 960, y: 540, zoom: 1 },
      { t: 0.6, x: 1160, y: 690, zoom: 2.4 },
      { t: 2, x: 1180, y: 690, zoom: 2.45 },
      { t: 3.2, x: 960, y: 540, zoom: 1 },
    ]}
  >
    <div style={{ position: 'relative', width: 1920, height: 1080, background: G.black }}>
      <div style={{ position: 'absolute', left: 110, top: 70 }}>
        <AppWindow width={1700} height={940} kind="browser" depth={0}>
          <Lines widths={[420, 760, 600]} h={30} />
        </AppWindow>
      </div>
      <div style={{ position: 'absolute', left: 1160 - 340, top: 690 - 75 }}>
        <Field w={680} h={150} border={G.blue}>
          <Bar w={380} h={32} />
        </Field>
      </div>
      {/* The crop the camera pushes to: 1920 / 2.4 by 1080 / 2.4 around the field. */}
      <div style={{ position: 'absolute', left: 1160 - 400, top: 690 - 225, width: 800, height: 450, boxShadow: `inset 0 0 0 10px ${G.red}`, borderRadius: 8 }} />
    </div>
  </Camera>
);

export const MacroDetailGuide: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const p = spring({ frame: frame - 0.8 * fps, fps, config: { damping: 200 }, durationInFrames: 0.3 * fps });
  const w = 150;
  return (
    <AbsoluteFill style={{ background: G.black, alignItems: 'center', justifyContent: 'center' }}>
      {/* Neighbours, falling into blur. */}
      <div style={{ position: 'absolute', left: -200, top: 320, filter: 'blur(14px)', opacity: 0.6 }}>
        <Row w={700} />
      </div>
      <div style={{ position: 'absolute', right: -240, top: 640, filter: 'blur(14px)', opacity: 0.6 }}>
        <Row w={760} />
      </div>
      <div style={{ scale: 3.2, position: 'relative', display: 'flex', padding: 6, borderRadius: 18, background: G.blue }}>
        <div style={{ position: 'absolute', top: 6, bottom: 6, left: 6, width: w, borderRadius: 13, background: G.red, translate: `${p * w}px 0px` }} />
        {[70, 90, 60].map((bw, i) => (
          <div key={i} style={{ position: 'relative', width: w, height: 52, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
            <Bar w={bw} h={12} />
          </div>
        ))}
      </div>
    </AbsoluteFill>
  );
};

const Panel: React.FC<{ fill: string }> = ({ fill }) => (
  <Box w={720} h={450} color={fill} pad={56}>
    <Lines widths={[300, 480, 380, 220]} h={30} gap={30} />
  </Box>
);

export const DepthStackGuide: React.FC = () => (
  <DepthStack panels={[<Panel key="a" fill={G.blue} />, <Panel key="b" fill={G.red} />, <Panel key="c" fill={G.red} />]} stagger={0.6} />
);

const slab = (fill: string) => <Box w={860} h={500} color={fill} r={24} />;
const bars = (
  <div style={{ padding: 64 }}>
    <Lines widths={[360, 560, 440]} h={34} gap={34} />
  </div>
);
const chips = (
  <div style={{ position: 'absolute', left: 64, bottom: 64, display: 'flex', gap: 20 }}>
    {[150, 110, 190].map((w, i) => (
      <Bar key={i} w={w} h={48} color={G.chrome3} />
    ))}
  </div>
);

export const CardCascadeGuide: React.FC = () => (
  <CardCascade
    cards={[
      { layers: [slab(G.red), bars, chips], ry: -24, rz: 18 },
      { layers: [slab(G.red), bars, chips], ry: -12, rz: 26 },
      { layers: [slab(G.blue), bars, chips], ry: -20, rz: 10 },
    ]}
  />
);


/** The orbit: the yaw passes from + to - at one speed, the look point drifting from the header to the rows. */
export const CameraOrbitGuide: React.FC = () => (
  <OrbitShot
    width={1700}
    height={1100}
    look={[[620, 360], [980, 640]]}
    yaw={[26, -26]}
    tilt={[20, 30]}
    turn={[-8, -16]}
    zoom={[0.6, 0.66]}
  >
    <AppWindow width={1700} height={1100}>
      <AppBody w={1200} marker />
    </AppWindow>
  </OrbitShot>
);

const Sheet: React.FC<{ fill: string; card?: boolean; w?: number; h?: number }> = ({ fill, card, w = 900, h = 600 }) => (
  <Box w={w} h={h} color={fill} r={28} pad={60}>
    <div style={{ display: 'flex', flexDirection: 'column', gap: 40 }}>
      <Lines widths={[w * 0.35, w * 0.55]} h={30} gap={30} />
      {card ? (
        <Box w={w * 0.62} h={h * 0.34} color={G.blue} pad={40}>
          <Lines widths={[w * 0.3, w * 0.42]} h={26} gap={26} />
        </Box>
      ) : (
        <Lines widths={[w * 0.5, w * 0.3, w * 0.45]} h={30} gap={30} />
      )}
    </div>
  </Box>
);

/** A red window swings in on one arc over the grey one, its blue card landing, and keeps creeping. */
export const ArcInGuide: React.FC = () => (
  <ArcIn back={<Sheet fill={G.chrome2} />} front={<Sheet fill={G.red} card />} w={900} h={600} start={62} radius={1300} tau={0.55} offset={[150, 150]} view={{ tilt: 20, turn: -8, zoom: 0.78 }} />
);

/** 9:16: the blue sheet arrives from close and above over the red one; each drifts its own way. */
export const PaperStackGuide: React.FC = () => (
  <AbsoluteFill style={{ width: VPANEL.w, height: VPANEL.h }}>
    <PaperStack
      w={720}
      h={980}
      tilt={22}
      turn={-8}
      zoom={0.95}
      sheets={[
        { content: <Sheet fill={G.red} w={720} h={980} />, at: { x: -70, y: -170 }, drift: { y: -18, z: -30, rz: -0.8 }, dim: 0.35, soft: 1.5 },
        { content: <Sheet fill={G.blue} w={720} h={980} />, at: { x: 90, y: 150, z: 30, rz: 3 }, drift: { x: 14, rz: 0.9, ry: -2.5 }, enter: { y: -700, z: 500, rz: -8, tau: 0.8 } },
      ]}
    />
  </AbsoluteFill>
);
