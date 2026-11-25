import React from 'react';
import { AbsoluteFill, interpolate, useCurrentFrame, useVideoConfig } from 'remotion';
import { Slab, depthPx, type Depth } from './Slab';
import { EASE, clamp } from './tokens';

/** Where the camera looks: a point on the plane (px from its top-left), how close, and the plane's angles. */
export type Pose = {
  /** The point on the plane that sits at frame centre. */
  x: number;
  y: number;
  /** Scale of the plane; 1 = native px. */
  zoom: number;
  /** rotateX in deg: 0 face-on, 15-35 a UI sheet, 50-60 lying flat, 60-70 a floor or dial. */
  tilt: number;
  /** rotateZ in deg: the roll, usually -3 to -30. */
  turn: number;
  /** rotateY in deg: which side recedes, usually -20 to +20. */
  yaw?: number;
};

type Props = {
  width: number;
  height: number;
  /** The camera at the start and the end of the shot; it drifts between them over `duration`. */
  from: Pose;
  to?: Pose;
  /** Seconds; defaults to the enclosing Sequence's length. */
  duration?: number;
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
 * A flat sheet (a window, a panel, a diagram) lying in 3D with a camera that drifts across it. The plane's
 * transform origin is its top-left corner placed at frame centre, so `translate(-x, -y)` puts the point
 * (x, y) of the plane dead centre and every angle pivots around what the camera is looking at. The sheet keeps
 * `preserve-3d`, so a window's slab (its thickness) shows; wrap children in elements that keep it too.
 */
export const TiltedPlane: React.FC<Props> = ({ width, height, from, to = from, duration, perspective = 1600, depth = 0, radius = 0, children }) => {
  const frame = useCurrentFrame();
  const { fps, durationInFrames } = useVideoConfig();
  const end = duration === undefined ? durationInFrames : Math.round(duration * fps);
  const t = interpolate(frame, [0, end], [0, 1], { ...clamp, easing: EASE.drift });
  const mix = (a: number, b: number) => a + (b - a) * t;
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
            `scale(${mix(from.zoom, to.zoom)})`,
            `rotateX(${mix(from.tilt, to.tilt)}deg)`,
            `rotateY(${mix(from.yaw ?? 0, to.yaw ?? 0)}deg)`,
            `rotateZ(${mix(from.turn, to.turn)}deg)`,
            `translate(${-mix(from.x, to.x)}px, ${-mix(from.y, to.y)}px)`,
          ].join(' '),
        }}
      >
        {depthPx(depth) > 0 ? <Slab depth={depth} radius={radius} /> : null}
        {children}
      </div>
    </AbsoluteFill>
  );
};
