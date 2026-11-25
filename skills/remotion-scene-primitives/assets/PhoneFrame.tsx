import React from 'react';
import { Thick, type Depth } from './Slab';

type Props = {
  /** The screen in points; 390 x 844 is a current 6.1-inch phone. */
  width?: number;
  height?: number;
  /** Points to px for the whole device. */
  pt?: number;
  /** Draw the camera island at the top of the screen. */
  island?: boolean;
  /** Thickness behind the device (see Slab.tsx): 'sm' | 'md' | 'lg' (default, 14 px), or px; 0 = flat. */
  depth?: Depth;
  children?: React.ReactNode;
};

/**
 * A generic phone, no brand: a rounded screen inside a thin dark bezel with a hairline rim, and an optional
 * island. Shoot it whole and face-on (the 2025 mockup) or put it on a tilted plane and crop to a corner (the 2026
 * phone macro). The screen clips its children; lay them out in screen points times `pt`.
 */
export const PhoneFrame: React.FC<Props> = ({ width = 390, height = 844, pt = 1, island = true, depth, children }) => {
  const bezel = 10 * pt;
  const radius = 55 * pt;
  const w = width * pt + 2 * bezel;
  const h = height * pt + 2 * bezel;
  return (
    <Thick width={w} height={h} radius={radius + bezel} depth={depth ?? 'lg'}>
      <div
        style={{
          width: w,
          height: h,
          boxSizing: 'border-box',
          padding: bezel,
          borderRadius: radius + bezel,
          background: '#101012',
          boxShadow: `0 0 0 ${1 * pt}px rgba(255,255,255,0.14), 0 ${20 * pt}px ${60 * pt}px rgba(0,0,0,0.5)`,
        }}
      >
        <div style={{ position: 'relative', width: width * pt, height: height * pt, borderRadius: radius, overflow: 'hidden', background: '#0b0c0d' }}>
          {children}
          {island ? (
            <div style={{ position: 'absolute', top: 11 * pt, left: '50%', width: 125 * pt, height: 37 * pt, marginLeft: -62.5 * pt, borderRadius: 20 * pt, background: '#000' }} />
          ) : null}
        </div>
      </div>
    </Thick>
  );
};
