import React from 'react';
import { AbsoluteFill, interpolate, spring, useCurrentFrame, useVideoConfig } from 'remotion';
import { EASE, clamp } from '../../assets/tokens';
import { Words } from '../Placeholder';
import { G } from '../tokens';

/** Guide type is larger than the films' (5% of height) so the words survive a 1/6 thumbnail. */
const SIZE = 110;

export const TitleCardGuide: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps, durationInFrames } = useVideoConfig();
  const fade = 0.4 * fps;
  const opacity = interpolate(frame, [0, fade, durationInFrames - fade, durationInFrames], [0, 1, 1, 0], clamp);
  const blur = interpolate(frame, [0, fade], [6, 0], { ...clamp, easing: EASE.out });
  return (
    <AbsoluteFill style={{ background: G.black, alignItems: 'center', justifyContent: 'center' }}>
      <div style={{ opacity, filter: `blur(${blur * 2}px)` }}>
        <Words size={SIZE}>Feature name</Words>
      </div>
    </AbsoluteFill>
  );
};

export const TerminalTitleGuide: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const lines = ['FEATURE', 'AVAILABLE NOW'];
  const cps = 11;
  const hold = 1;
  const t = frame / fps - 0.3;
  let begin = 0;
  let i = 0;
  while (i < lines.length - 1 && t >= begin + lines[i].length / cps + hold) {
    begin += lines[i].length / cps + hold;
    i++;
  }
  const local = t - begin;
  const n = Math.max(0, Math.min(lines[i].length, Math.floor(local * cps)));
  const typing = n > 0 && n < lines[i].length;
  const on = t >= 0 && (typing || Math.floor(local * 4) % 2 === 0);
  const cols = Math.max(...lines.map((l) => l.length)) + 1;
  return (
    <AbsoluteFill style={{ background: G.black, alignItems: 'center', justifyContent: 'center' }}>
      <Words size={SIZE} mono style={{ width: `${cols * 0.72}em` }}>
        {lines[i].slice(0, n)}
        <span style={{ display: 'inline-block', width: '0.6em', height: '1em', verticalAlign: '-0.12em', background: G.red, opacity: on ? 1 : 0 }} />
      </Words>
    </AbsoluteFill>
  );
};

export const RollingWordGuide: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const words = ['teams', 'projects', 'everyone'];
  const every = 1.1;
  const size = SIZE;
  const i = Math.min(words.length - 1, Math.floor(frame / (every * fps)));
  const p = i === 0 ? 1 : interpolate(frame - i * every * fps, [0, 0.3 * fps], [0, 1], { ...clamp, easing: EASE.out });
  const w = (k: number) => words[k].length * 0.56 * size;
  const width = i === 0 ? w(0) : w(i - 1) + (w(i) - w(i - 1)) * p;
  const word = (k: number, enter: boolean) => {
    const q = enter ? p : 1 - p;
    return (
      <span key={k} style={{ position: 'absolute', left: 0, opacity: q, filter: `blur(${(1 - q) * 4}px)`, translate: `0px ${(enter ? 1 : -1) * (1 - q) * 30}px` }}>
        {words[k]}
      </span>
    );
  };
  return (
    <AbsoluteFill style={{ background: G.black, alignItems: 'center', justifyContent: 'center' }}>
      <Words size={size} style={{ display: 'flex', gap: size * 0.28 }}>
        <span style={{ opacity: 0.6 }}>Built for</span>
        <span style={{ position: 'relative', display: 'inline-block', width, height: size * 1.2, color: G.red }}>
          {i > 0 && p < 1 ? word(i - 1, false) : null}
          {word(i, true)}
        </span>
      </Words>
    </AbsoluteFill>
  );
};

export const WordRevealGuide: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const words = 'One idea per beat.'.split(' ');
  const stagger = 5 / 30;
  return (
    <AbsoluteFill style={{ background: G.black, alignItems: 'center', justifyContent: 'center' }}>
      <Words size={SIZE} style={{ display: 'flex', gap: SIZE * 0.26 }}>
        {words.map((w, i) => {
          const p = spring({ frame: frame - (0.1 + i * stagger) * fps, fps, config: { damping: 18 } });
          // Red while the word is still arriving, the legend's yellow once it has landed.
          const moving = p > 0.01 && p < 0.9;
          return (
            <span key={i} style={{ opacity: Math.min(1, p), translate: `0px ${(1 - p) * 60}px`, scale: 0.9 + 0.1 * p, filter: `blur(${Math.max(0, 1 - p) * 10}px)`, color: moving ? G.red : G.yellow }}>
              {w}
            </span>
          );
        })}
      </Words>
    </AbsoluteFill>
  );
};
