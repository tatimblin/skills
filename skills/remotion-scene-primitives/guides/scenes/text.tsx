import React from 'react';
import { AbsoluteFill } from 'remotion';
import { useShot } from '../../assets/useShotTime';
import { view as rolling } from '../../assets/shots/rolling-word.view';
import { view as terminalTitle } from '../../assets/shots/terminal-title.view';
import { view as titleCard } from '../../assets/shots/title-card.view';
import { view as wordReveal } from '../../assets/shots/word-reveal.view';
import { Words } from '../Placeholder';
import { G } from '../tokens';

/** Guide type is larger than the films' (5% of height) so the words survive a 1/6 thumbnail. */
const SIZE = 110;

/** Exempt from cut-into-motion: the card's start is the beat (lead 0). */
export const TitleCardGuide: React.FC = () => {
  const { t, seconds } = useShot(0);
  const v = titleCard(t, { seconds, lead: 0 });
  return (
    <AbsoluteFill style={{ background: G.black, alignItems: 'center', justifyContent: 'center' }}>
      <div style={{ opacity: v.layers[0].opacity, filter: `blur(${v.blur * 2}px)` }}>
        <Words size={SIZE}>Feature name</Words>
      </div>
    </AbsoluteFill>
  );
};

const LINES = ['FEATURE', 'AVAILABLE NOW'];

export const TerminalTitleGuide: React.FC = () => {
  const { t, fps } = useShot(1);
  const v = terminalTitle(t, { lines: LINES, fps, seconds: 3.2 });
  const text = LINES[v.line];
  const typing = v.typed > 0 && v.typed < text.length;
  const on = v.local >= 0 && (typing || Math.floor(v.local * 4) % 2 === 0);
  const cols = Math.max(...LINES.map((l) => l.length)) + 1;
  return (
    <AbsoluteFill style={{ background: G.black, alignItems: 'center', justifyContent: 'center' }}>
      <Words size={SIZE} mono style={{ width: `${cols * 0.72}em`, scale: v.layers[0].scale }}>
        {text.slice(0, v.typed)}
        <span style={{ display: 'inline-block', width: '0.6em', height: '1em', verticalAlign: '-0.12em', background: G.red, opacity: on ? 1 : 0 }} />
      </Words>
    </AbsoluteFill>
  );
};

const WORDS = ['teams', 'projects', 'everyone'];

export const RollingWordGuide: React.FC = () => {
  const { t } = useShot(1);
  const v = rolling(t, { count: WORDS.length, every: 1.1, rise: 30, creep: 10, seconds: 3.3 });
  const w = (k: number) => WORDS[k].length * 0.56 * SIZE;
  const i = v.current;
  const width = i === 0 ? w(0) : w(i - 1) + (w(i) - w(i - 1)) * v.p;
  return (
    <AbsoluteFill style={{ background: G.black, alignItems: 'center', justifyContent: 'center' }}>
      <Words size={SIZE} style={{ display: 'flex', gap: SIZE * 0.28 }}>
        <span style={{ opacity: 0.6 }}>Built for</span>
        <span style={{ position: 'relative', display: 'inline-block', width, height: SIZE * 1.2, color: G.red }}>
          {v.layers.map((l, k) =>
            (l.opacity ?? 0) > 0 ? (
              <span key={k} style={{ position: 'absolute', left: 0, opacity: l.opacity, filter: `blur(${(1 - (l.opacity ?? 1)) * 4}px)`, translate: `0px ${l.y}px` }}>
                {WORDS[k]}
              </span>
            ) : null,
          )}
        </span>
      </Words>
    </AbsoluteFill>
  );
};

const PHRASE = 'One idea per beat.'.split(' ');

export const WordRevealGuide: React.FC = () => {
  const { t } = useShot(1);
  const v = wordReveal(t, { count: PHRASE.length, start: 0.9, stagger: 5 / 30, variant: 'rise', seconds: 1.5 });
  return (
    <AbsoluteFill style={{ background: G.black, alignItems: 'center', justifyContent: 'center' }}>
      <Words size={SIZE} style={{ display: 'flex', gap: SIZE * 0.26 }}>
        {PHRASE.map((w, i) => {
          const l = v.layers[i];
          const p = l.opacity ?? 1;
          // Red while the word is still arriving, the legend's yellow once it has landed.
          const moving = p > 0.01 && p < 0.9;
          return (
            <span key={i} style={{ opacity: p, translate: `0px ${l.y}px`, scale: l.scale, filter: `blur(${(1 - p) * 10}px)`, color: moving ? G.red : G.yellow }}>
              {w}
            </span>
          );
        })}
      </Words>
    </AbsoluteFill>
  );
};
