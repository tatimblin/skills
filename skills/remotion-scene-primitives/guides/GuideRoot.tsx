import React from 'react';
import { AbsoluteFill, Composition, Freeze, Sequence, useVideoConfig } from 'remotion';
import * as camera from './scenes/camera';
import * as devices from './scenes/devices';
import * as diagrams from './scenes/diagrams';
import * as end from './scenes/end';
import * as input from './scenes/input';
import * as reveals from './scenes/reveals';
import { AmbientBedGuide } from './scenes/sound';
import * as text from './scenes/text';
import * as transitions from './scenes/transitions';
import { G, GAP, PANEL, VPANEL } from './tokens';

/** One thumbnail strip: a primitive's scene, its length, and the three moments shown (start, middle, end). */
export type Guide = { id: string; scene: React.FC; seconds: number; at: [number, number, number]; vertical?: boolean; single?: boolean };

/** One per file in references/primitives/, by slug. */
export const GUIDES: Guide[] = [
  { id: 'tilted-plane', scene: camera.TiltedPlaneGuide, seconds: 3, at: [0, 1.5, 2.95] },
  { id: 'depth-of-field', scene: camera.DepthOfFieldGuide, seconds: 2, at: [0.3, 1.0, 1.8] },
  { id: 'push-pull', scene: camera.PushPullGuide, seconds: 3.4, at: [0, 1.2, 2.7] },
  { id: 'macro-detail', scene: camera.MacroDetailGuide, seconds: 2, at: [0.5, 0.9, 1.6] },
  { id: 'depth-stack', scene: camera.DepthStackGuide, seconds: 2.5, at: [0.3, 0.9, 2.2] },
  { id: 'card-cascade', scene: camera.CardCascadeGuide, seconds: 8, at: [1.2, 3.8, 7.5] },
  { id: 'camera-orbit', scene: camera.CameraOrbitGuide, seconds: 4, at: [0.2, 2, 3.8] },
  { id: 'arc-in', scene: camera.ArcInGuide, seconds: 3, at: [0.15, 0.8, 2.9] },
  { id: 'paper-stack', scene: camera.PaperStackGuide, seconds: 4, at: [0.2, 1.6, 3.8], vertical: true },
  { id: 'stream-in', scene: reveals.StreamInGuide, seconds: 2, at: [0.5, 0.95, 1.8] },
  { id: 'chat-stream', scene: reveals.ChatStreamGuide, seconds: 8, at: [1.1, 4.1, 7.8] },
  { id: 'focus-follow', scene: reveals.FocusFollowGuide, seconds: 6, at: [1.7, 3.1, 5.8] },
  { id: 'dim-the-rest', scene: reveals.DimTheRestGuide, seconds: 2.5, at: [0.8, 1.35, 2.3] },
  { id: 'highlight-sweep', scene: reveals.HighlightSweepGuide, seconds: 2, at: [0.5, 0.95, 1.8] },
  { id: 'terminal-reveal', scene: reveals.TerminalRevealGuide, seconds: 3, at: [0.6, 1.25, 2.9] },
  { id: 'list-scroll', scene: reveals.ListScrollGuide, seconds: 8, at: [0, 4, 7.9] },
  { id: 'prompt-type-send', scene: input.PromptGuide, seconds: 4.2, at: [1.0, 2.7, 4.0] },
  { id: 'agent-status', scene: input.AgentStatusGuide, seconds: 4.5, at: [0.5, 2.0, 3.5] },
  { id: 'cursor-click', scene: input.CursorClickGuide, seconds: 1.8, at: [0.2, 0.7, 1.5] },
  { id: 'menu-pop', scene: input.MenuPopGuide, seconds: 2.4, at: [0.45, 1.0, 2.2] },
  { id: 'orbit-ring', scene: diagrams.OrbitRingGuide, seconds: 4, at: [0.1, 1.4, 3.6] },
  { id: 'dial-carousel', scene: diagrams.DialCarouselGuide, seconds: 5, at: [0.7, 1.65, 3.4] },
  { id: 'converging-strands', scene: diagrams.ConvergingStrandsGuide, seconds: 3.5, at: [0.5, 1.4, 3.2] },
  { id: 'self-drawing-path', scene: diagrams.SelfDrawingGuide, seconds: 2.2, at: [0.5, 1.15, 2.1] },
  { id: 'node-graph', scene: diagrams.NodeGraphGuide, seconds: 5, at: [0.8, 2.5, 4.8] },
  { id: 'depth-dolly', scene: diagrams.DepthDollyGuide, seconds: 5, at: [0.3, 2.0, 4.6] },
  { id: 'title-card', scene: text.TitleCardGuide, seconds: 2, at: [0.12, 0.8, 1.85] },
  { id: 'terminal-title', scene: text.TerminalTitleGuide, seconds: 3.2, at: [0.6, 1.5, 2.6] },
  { id: 'rolling-word', scene: text.RollingWordGuide, seconds: 3.3, at: [0.5, 1.2, 2.6] },
  { id: 'word-reveal', scene: text.WordRevealGuide, seconds: 1.5, at: [0.4, 0.6, 1.3] },
  { id: 'blur-through', scene: transitions.BlurThroughGuide, seconds: 2.2, at: [0.4, 0.95, 1.8] },
  { id: 'travel-through', scene: transitions.TravelThroughGuide, seconds: 2.5, at: [0.2, 1.25, 2.3] },
  { id: 'whip', scene: transitions.WhipGuide, seconds: 1.6, at: [0.3, 0.85, 1.5] },
  { id: 'lift-to-tagline', scene: transitions.LiftToTaglineGuide, seconds: 2.6, at: [0.2, 1.0, 2.3] },
  { id: 'end-card', scene: end.EndCardGuide, seconds: 7.6, at: [0.9, 2.7, 4.6] },
  { id: 'partner-lockup', scene: end.PartnerLockupGuide, seconds: 2, at: [0.4, 0.8, 1.7] },
  { id: 'window-chrome', scene: devices.WindowChromeGuide, seconds: 2, at: [0.1, 0.9, 1.9] },
  { id: 'phone-macro', scene: devices.PhoneMacroGuide, seconds: 3.5, at: [0.3, 1.7, 3.4], vertical: true },
  { id: 'two-app-split', scene: devices.TwoAppSplitGuide, seconds: 5, at: [0.1, 1.0, 4.6] },
  { id: 'ambient-bed', scene: AmbientBedGuide, seconds: 1, at: [0, 0, 0], single: true },
];

export const stripSize = (g: Guide) => {
  const p = g.vertical ? VPANEL : PANEL;
  return { width: 3 * p.w + 2 * GAP, height: p.h };
};

/** Three panels side by side: the scene in a Sequence of its own length, frozen at one moment. */
const Strip: React.FC<{ id: string }> = ({ id }) => {
  const { fps } = useVideoConfig();
  const g = GUIDES.find((x) => x.id === id);
  if (!g) return null;
  const p = g.vertical ? VPANEL : PANEL;
  const length = Math.round(g.seconds * fps);
  if (g.single) {
    return (
      <AbsoluteFill style={{ background: G.black }}>
        <AmbientBedGuide width={stripSize(g).width} />
      </AbsoluteFill>
    );
  }
  return (
    <AbsoluteFill style={{ background: G.chrome2, flexDirection: 'row', gap: GAP }}>
      {g.at.map((t, i) => (
        <div key={i} style={{ position: 'relative', width: p.w, height: p.h, overflow: 'hidden', background: G.black, flexShrink: 0 }}>
          <Sequence durationInFrames={length} name={g.id}>
            <Freeze frame={Math.min(length - 1, Math.round(t * fps))}>
              <g.scene />
            </Freeze>
          </Sequence>
          <div style={{ position: 'absolute', right: 36, bottom: 24, fontFamily: 'Helvetica, Arial, sans-serif', fontSize: 66, color: G.chrome3 }}>{t.toFixed(1)} s</div>
        </div>
      ))}
    </AbsoluteFill>
  );
};

// A still renders frame 0; the composition is as long as the scene because <Freeze> clamps to its length.
export const GuideRoot: React.FC = () => (
  <>
    {GUIDES.map((g) => (
      <Composition key={g.id} id={g.id} component={Strip} defaultProps={{ id: g.id }} fps={30} durationInFrames={Math.ceil(g.seconds * 30) + 1} {...stripSize(g)} />
    ))}
  </>
);
