import React from 'react';
import { AbsoluteFill, useCurrentFrame, useVideoConfig } from 'remotion';
import { poseAt, shotTime, type CameraPath } from './path';
import { Slab, depthPx, type Depth } from './Slab';

export { bandAlong, poseAt, project, type CameraPath, type Pose } from './path';

type Props = CameraPath & {
  width: number;
  height: number;
  /**
   * The time the camera runs on, in seconds. Defaults to the shot clock, frame / fps + `lead`. Pass output time
   * (seconds into the shot, or the film, across segments and trims) so a cut inside a shot never jumps the camera.
   */
  clock?: number;
  /** Seconds the move has already run on frame 0 (1 by default: the camera is mid-move at the cut). */
  lead?: number;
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

/**
 * A flat sheet (a window, a panel, a diagram) lying in 3D with a camera that moves across it. The plane's
 * transform origin is its top-left corner placed at frame centre, so `translate(-x, -y)` puts the point
 * (x, y) of the plane dead centre and every angle pivots around what the camera is looking at. The sheet keeps
 * `preserve-3d`, so a window's slab (its thickness) shows; wrap children in elements that keep it too.
 */
export const TiltedPlane: React.FC<Props> = ({ width, height, from, to, duration, ease, keys, ends, clock, lead = 1, perspective = 1600, depth = 0, radius = 0, children }) => {
  const frame = useCurrentFrame();
  const { fps, durationInFrames } = useVideoConfig();
  const pose = poseAt({ from, to, duration, ease, keys, ends }, clock ?? shotTime(frame, fps, lead), fps, durationInFrames / fps + lead);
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
