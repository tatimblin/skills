import React from 'react';

/**
 * A panel's thickness: a preset or px. 'md' (8 px) suits a window or card at any size; 'sm' for small cards and
 * chips, 'lg' for a device or a hero panel. Thinner reads sharper: a thick slab looks like a block, not glass.
 */
export type Depth = 'sm' | 'md' | 'lg' | number;
export const DEPTH = { sm: 5, md: 8, lg: 14 } as const;
export const depthPx = (depth: Depth): number => (typeof depth === 'number' ? depth : DEPTH[depth]);

/**
 * A panel's thickness: rounded slices stacked behind it, 1 px apart in z, a bright rim right behind the face and
 * a lit edge falling off into the dark back. Seen tilted, they read as a solid card edge, so the panel is an
 * object in space rather than paper. Each slice is one layer, so `depth` 8 costs 8 extra layers.
 *
 * It renders only when every element from the panel up to the rotated plane has `transform-style: preserve-3d`
 * (TiltedPlane's sheet does; so must any wrapper you put in between). A `filter`, `mask`, `opacity < 1` or
 * `overflow: hidden` on one of them flattens it: put depth-of-field and fades on wrappers above the perspective
 * container.
 */
export const Slab: React.FC<{ depth: Depth; radius: number; rim?: string }> = ({
  depth,
  radius,
  rim = 'linear-gradient(160deg, #b4b6be 0%, #7e808a 30%, #686a74 60%, #a6a9b2 100%)',
}) => {
  const n = Math.round(depthPx(depth));
  // The bright bevel is about an eighth of the thickness, at least two slices so the line reads.
  const bevel = Math.max(2, Math.round(n / 8));
  return (
    <>
      {Array.from({ length: n }, (_, i) => {
        const t = i / Math.max(1, n - 1);
        // Glass-edge lighting: a bright bevel right behind the face, lit hardest at the corners facing the light; a
        // side wall that falls off into the dark; a lit base line at the back so the silhouette ends on a hard
        // contour instead of fading into the background.
        const background = i < bevel ? rim : i === n - 1 ? '#2a2c30' : `hsl(235 5% ${Math.round(20 - t * 12)}%)`;
        return (
          <div
            key={i}
            style={{ position: 'absolute', inset: 0, borderRadius: radius, background, transform: `translateZ(${-(i + 1)}px)` }}
          />
        );
      })}
    </>
  );
};

/** Wraps a panel's face with its slab. `depth` 0 returns the face alone. */
export const Thick: React.FC<{ width: number; height: number; radius: number; depth: Depth; children: React.ReactNode }> = ({
  width,
  height,
  radius,
  depth,
  children,
}) =>
  depthPx(depth) > 0 ? (
    <div style={{ position: 'relative', width, height, transformStyle: 'preserve-3d' }}>
      <Slab depth={depth} radius={radius} />
      {children}
    </div>
  ) : (
    <>{children}</>
  );
