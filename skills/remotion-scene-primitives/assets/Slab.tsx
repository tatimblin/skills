import React from 'react';

/** The default thickness for a panel of `width` px: about 3% of its width (26 px on an 870 px window). */
export const slabDepth = (width: number): number => Math.round(width * 0.03);

/**
 * A panel's thickness: rounded slices stacked behind it, 1 px apart in z, a bright rim right behind the face and
 * a lit edge falling off into the dark back. Seen tilted, they read as a solid card edge, so the panel is an
 * object in space rather than paper. Each slice is one layer, so `depth` 26 costs 26 extra layers.
 *
 * It renders only when every element from the panel up to the rotated plane has `transform-style: preserve-3d`
 * (TiltedPlane's sheet does; so must any wrapper you put in between). A `filter`, `mask`, `opacity < 1` or
 * `overflow: hidden` on one of them flattens it: put depth-of-field and fades on wrappers above the perspective
 * container.
 */
export const Slab: React.FC<{ depth: number; radius: number; rim?: string }> = ({ depth, radius, rim = '#8a8a92' }) => (
  <>
    {Array.from({ length: Math.round(depth) }, (_, i) => {
      const t = i / Math.max(1, depth - 1);
      const shade = i < 2 ? rim : `hsl(240 4% ${Math.round(34 - t * 26)}%)`;
      return (
        <div
          key={i}
          style={{ position: 'absolute', inset: 0, borderRadius: radius, background: shade, transform: `translateZ(${-(i + 1)}px)` }}
        />
      );
    })}
  </>
);

/** Wraps a panel's face with its slab. `depth` 0 returns the face alone. */
export const Thick: React.FC<{ width: number; height: number; radius: number; depth: number; children: React.ReactNode }> = ({
  width,
  height,
  radius,
  depth,
  children,
}) =>
  depth > 0 ? (
    <div style={{ position: 'relative', width, height, transformStyle: 'preserve-3d' }}>
      <Slab depth={depth} radius={radius} />
      {children}
    </div>
  ) : (
    <>{children}</>
  );
