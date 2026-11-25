import React from 'react';
import { interpolate, useVideoConfig } from 'remotion';
import { segmentAt, type ResolvedEdit } from './edl';

export type SpeedBadgeColors = { bg: string; border: string; text: string; dial: string; hand: string };

const DEFAULT_COLORS: SpeedBadgeColors = {
  bg: 'rgba(18,19,24,0.85)', border: 'rgba(255,255,255,0.12)', text: '#e7e9ee', dial: 'rgba(255,255,255,0.35)', hand: '#ff9e7a',
};

/**
 * A quiet "12×" with a clock whose hand turns at source speed, shown only while a segment marked `model: true`
 * plays faster than minRate: the honest sign that waiting time was sped up. Place it with `style` (it is absolutely
 * positioned, bottom right by default); `scale` sizes it (1 suits a 1080p frame).
 */
export const SpeedBadge: React.FC<{
  edit: ResolvedEdit;
  /** the output frame, relative to the edit's start */
  frame: number;
  /** the source time on screen (sourceTime(edit, frame, fps)): drives the clock hand */
  sourceMs: number;
  scale?: number;
  minRate?: number;
  /** show over any sped-up segment, not only model time */
  anySpeed?: boolean;
  fontFamily?: string;
  colors?: Partial<SpeedBadgeColors>;
  style?: React.CSSProperties;
}> = ({ edit, frame, sourceMs, scale = 1, minRate = 1.3, anySpeed = false, fontFamily = 'ui-monospace, Menlo, monospace', colors, style }) => {
  const { fps } = useVideoConfig();
  const { seg } = segmentAt(edit, frame);
  if (seg.rate < minRate || (!anySpeed && !seg.model)) return null;
  const c = { ...DEFAULT_COLORS, ...colors };
  const local = frame - seg.outStart;
  const k = Math.min(
    interpolate(local, [0, fps * 0.25], [0, 1], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' }),
    interpolate(seg.outFrames - local, [0, fps * 0.2], [0, 1], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' }),
  );
  const size = 26 * scale;
  const angle = (sourceMs / 1000) * 36; // one turn per 10 s of source time
  return (
    <div
      style={{
        position: 'absolute',
        bottom: 48 * scale,
        right: 48 * scale,
        display: 'flex',
        alignItems: 'center',
        gap: 10 * scale,
        padding: `${8 * scale}px ${14 * scale}px`,
        borderRadius: 999,
        background: c.bg,
        border: `1px solid ${c.border}`,
        opacity: k,
        fontFamily,
        fontSize: 20 * scale,
        color: c.text,
        ...style,
      }}
    >
      <svg width={size} height={size} viewBox="0 0 24 24">
        <circle cx="12" cy="12" r="9.5" fill="none" stroke={c.dial} strokeWidth="1.6" />
        <line x1="12" y1="12" x2="12" y2="5.5" stroke={c.hand} strokeWidth="2" strokeLinecap="round" transform={`rotate(${angle} 12 12)`} />
        <circle cx="12" cy="12" r="1.4" fill={c.hand} />
      </svg>
      <span>{seg.rate < 3 ? +seg.rate.toFixed(1) : Math.round(seg.rate)}×</span>
    </div>
  );
};
