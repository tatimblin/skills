import React from 'react';
import { AbsoluteFill } from 'remotion';
import { G } from '../tokens';

/**
 * The ambient bed as a timeline (audio has no picture): blue blocks are the film's shots, the yellow curve is the
 * bed's level (fade in with the first picture, flat, fade out under the lockup), the red spike is the one accent
 * on the end card. Drawn across the whole strip, one panel wide.
 */
export const AmbientBedGuide: React.FC<{ width?: number }> = ({ width = 5832 }) => {
  const film = 30;
  const left = 160;
  const right = width - 160;
  const x = (s: number) => left + ((right - left) * s) / film;
  const shots = [0, 2.2, 5.2, 8.4, 11.6, 14.4, 17.6];
  const cards = [21, 22.8, 24.6];
  const top = 520;
  const floor = 880;
  const bed = `M ${x(0)} ${floor} L ${x(1.2)} ${top} L ${x(film - 1.8)} ${top} L ${x(film)} ${floor} Z`;
  return (
    <AbsoluteFill style={{ background: G.black }}>
      <svg width={width} height={1080}>
        {shots.map((s, i) => (
          <rect key={i} x={x(s) + 10} y={150} width={x(shots[i + 1] ?? 20.6) - x(s) - 20} height={220} rx={24} fill={G.blue} />
        ))}
        {cards.map((s, i) => (
          <rect key={i} x={x(s) + 10} y={150} width={x(cards[i + 1] ?? film) - x(s) - 20} height={220} rx={24} fill={G.chrome2} />
        ))}
        <path d={bed} fill={G.yellow} fillOpacity={0.25} stroke={G.yellow} strokeWidth={16} strokeLinejoin="round" />
        <path d={`M ${x(24.6) - 90} ${floor} L ${x(24.6)} 330 L ${x(24.6) + 90} ${floor} Z`} fill={G.red} />
        <line x1={left} y1={floor} x2={right} y2={floor} stroke={G.chrome3} strokeWidth={8} />
        {Array.from({ length: 7 }, (_, i) => (
          <line key={i} x1={x(i * 5)} y1={floor} x2={x(i * 5)} y2={floor + 50} stroke={G.chrome3} strokeWidth={8} />
        ))}
      </svg>
    </AbsoluteFill>
  );
};
