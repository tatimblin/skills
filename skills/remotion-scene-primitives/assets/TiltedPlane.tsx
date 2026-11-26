import React from 'react';
import { AbsoluteFill, useCurrentFrame, useVideoConfig } from 'remotion';
import { glide, mixPose, type Ends, type Key, type Pose } from './path';
import { Slab, depthPx, type Depth } from './Slab';

export type { Pose } from './path';

/** How the camera moves: a fixed or computed pose, a two-pose move, or a glide through timed keys. */
export type CameraPath = {
  /**
   * Alone, a fixed pose: pass a pose you compute per frame (an orbit, `steady()`, `glide()`) for any move of your
   * own. With `to`, the camera moves from one to the other over `duration`.
   */
  from?: Pose;
  to?: Pose;
  /** Seconds for `from` → `to`; defaults to the enclosing Sequence's length. */
  duration?: number;
  /**
   * The curve for `from` → `to`. None (the default) is linear and unclamped: the shot is moving on its first frame
   * and keeps the same speed past `duration`, so a longer Sequence never parks it. With an easing the move is
   * clamped to `duration`; `EASE.drift` (rest to rest) only for a film's very last move.
   */
  ease?: (t: number) => number;
  /** Timed poses, [seconds, Pose][]: the camera glides through them (`glide()` from path.ts) on `clock`. */
  keys?: Key<Pose>[];
  /** For `keys`: `carry` (default) keeps the speed at the first and last key; `ease` starts and stops at rest. */
  ends?: Ends;
};

type Props = CameraPath & {
  width: number;
  height: number;
  /**
   * The time the camera runs on, in seconds. Defaults to the Sequence's own (frame / fps). Pass output time (seconds
   * into the shot, or the film, across segments and trims) so a cut inside a shot never jumps the camera.
   */
  clock?: number;
  perspective?: number;
  /**
   * Thickness of the sheet itself in px, for content with no slab of its own (cards, a diagram panel). 0 by
   * default: WindowChrome, BrowserChrome and PhoneFrame bring their own. 'md' (8 px) reads as a card.
   */
  depth?: Depth;
  /** The sheet's corner radius, for its slab. */
  radius?: number;
  children: React.ReactNode;
};

const REST: Pose = { x: 0, y: 0, zoom: 1, tilt: 0, turn: 0, yaw: 0 };

/**
 * The pose a camera path gives at `clock` seconds: what TiltedPlane draws. Pure, so a focus band (`bandAlong`) or a
 * per-frame audit can use it. `sequenceSeconds` stands in for a missing `duration`.
 */
export function poseAt(p: CameraPath, clock: number, fps: number, sequenceSeconds: number): Pose {
  if (p.keys && p.keys.length) return glide(clock, p.keys, p.ends);
  const from = p.from ?? REST;
  if (!p.to) return from;
  // whole frames, as the Sequence counts them
  const len = Math.max(1, Math.round((p.duration ?? sequenceSeconds) * fps)) / fps;
  const raw = clock / len;
  return mixPose(from, p.to, p.ease ? p.ease(Math.min(1, Math.max(0, raw))) : raw);
}

/**
 * A flat sheet (a window, a panel, a diagram) lying in 3D with a camera that moves across it. The plane's
 * transform origin is its top-left corner placed at frame centre, so `translate(-x, -y)` puts the point
 * (x, y) of the plane dead centre and every angle pivots around what the camera is looking at. The sheet keeps
 * `preserve-3d`, so a window's slab (its thickness) shows; wrap children in elements that keep it too.
 */
export const TiltedPlane: React.FC<Props> = ({ width, height, from, to, duration, ease, keys, ends, clock, perspective = 1600, depth = 0, radius = 0, children }) => {
  const frame = useCurrentFrame();
  const { fps, durationInFrames } = useVideoConfig();
  const pose = poseAt({ from, to, duration, ease, keys, ends }, clock ?? frame / fps, fps, durationInFrames / fps);
  return (
    <AbsoluteFill style={{ perspective, perspectiveOrigin: '50% 50%' }}>
      <div
        style={{
          position: 'absolute',
          left: '50%',
          top: '50%',
          width,
          height,
          transformOrigin: '0 0',
          // Lets children keep their own depth: slabs, stacked layers. Never put a filter or mask on this div.
          transformStyle: 'preserve-3d',
          transform: [
            `scale(${pose.zoom})`,
            `rotateX(${pose.tilt}deg)`,
            `rotateY(${pose.yaw ?? 0}deg)`,
            `rotateZ(${pose.turn}deg)`,
            `translate(${-pose.x}px, ${-pose.y}px)`,
          ].join(' '),
        }}
      >
        {depthPx(depth) > 0 ? <Slab depth={depth} radius={radius} /> : null}
        {children}
      </div>
    </AbsoluteFill>
  );
};

const rad = (d: number) => (d * Math.PI) / 180;

/**
 * Where a plane point (px, py on the sheet, and pz off it, toward the camera) lands in the frame under `pose`,
 * exactly as TiltedPlane draws it (translate, then rotateZ, rotateY, rotateX, scale, then the perspective): x as a
 * % of frame width, y as a % of frame height.
 */
export function project(pose: Pose, px: number, py: number, frame: { width: number; height: number }, perspective = 1600, pz = 0): { x: number; y: number } {
  let x = px - pose.x;
  let y = py - pose.y;
  let z = pz;
  const [cz, sz] = [Math.cos(rad(pose.turn)), Math.sin(rad(pose.turn))];
  [x, y] = [x * cz - y * sz, x * sz + y * cz];
  const yaw = rad(pose.yaw ?? 0);
  [x, z] = [x * Math.cos(yaw) + z * Math.sin(yaw), -x * Math.sin(yaw) + z * Math.cos(yaw)];
  const t = rad(pose.tilt);
  [y, z] = [y * Math.cos(t) - z * Math.sin(t), y * Math.sin(t) + z * Math.cos(t)];
  x *= pose.zoom;
  y *= pose.zoom;
  z *= pose.zoom;
  const k = perspective / (perspective - z);
  return { x: ((frame.width / 2 + x * k) / frame.width) * 100, y: ((frame.height / 2 + y * k) / frame.height) * 100 };
}

/**
 * A focus band lying along a plane row: through the plane point `pt` (px on the sheet), angled the way that row runs
 * on screen. Spread it into DepthOfField: `<DepthOfField {...bandAlong(pose, pt, { width, height })} band={16}>`.
 */
export function bandAlong(pose: Pose, pt: [number, number], frame: { width: number; height: number }, perspective = 1600): { at: number; cx: number; angle: number } {
  const p0 = project(pose, pt[0], pt[1], frame, perspective);
  const p1 = project(pose, pt[0] + 200, pt[1], frame, perspective);
  const angle = (Math.atan2(((p1.y - p0.y) * frame.height) / 100, ((p1.x - p0.x) * frame.width) / 100) * 180) / Math.PI;
  return { at: p0.y, cx: p0.x, angle };
}
