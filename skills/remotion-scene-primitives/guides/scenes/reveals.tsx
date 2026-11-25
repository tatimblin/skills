import React from 'react';
import { AbsoluteFill, useCurrentFrame, useVideoConfig } from 'remotion';
import { shape } from '../../assets/BlockGlyph';
import { StreamIn } from '../../assets/StreamIn';
import { EASE } from '../../assets/tokens';
import { ChatStream } from '../../snippets/chat-stream';
import { DimTheRest } from '../../snippets/dim-the-rest';
import { FocusFeed } from '../../snippets/focus-follow';
import { AppWindow, Bar, Box, Bubble, Lines, Row } from '../Placeholder';
import { useBetween, useSeconds } from '../time';
import { G } from '../tokens';

export const StreamInGuide: React.FC = () => (
  <AbsoluteFill style={{ background: G.black }}>
    <div style={{ position: 'absolute', left: 360, top: 90, display: 'flex', flexDirection: 'column', gap: 26 }}>
      <Bubble w={1200} widths={[640]} fill={G.blue} align="right" />
      {Array.from({ length: 6 }, (_, i) => (
        <StreamIn key={i} index={i} start={0.4} stagger={0.18} rise={20} blur={10}>
          <Row w={1200} h={100} fill={G.red} icon={G.chrome} widths={[360 + ((i * 131) % 300), 140]} />
        </StreamIn>
      ))}
    </div>
  </AbsoluteFill>
);

export const ChatStreamGuide: React.FC = () => (
  <ChatStream
    anchor={460}
    messages={[
      { at: 0, height: 160, node: <Bubble w={1100} widths={[620]} fill={G.blue} align="right" /> },
      ...[0.8, 3.8, 6.8].map((at) => ({ at, height: 210, node: <Bubble w={1100} widths={[760, 520]} fill={G.red} /> })),
    ]}
  />
);

/** A feed row that is red while it is the newest and blue once a newer one has arrived. */
const FeedRow: React.FC<{ i: number; start: number; every: number }> = ({ i, start, every }) => {
  const t = useSeconds();
  const newest = Math.floor((t - start) / every + 0.15);
  return <Row w={1440} h={100} fill={i === newest ? G.red : G.blue} icon={G.chrome} widths={[420 + ((i * 97) % 360), 160]} />;
};

export const FocusFollowGuide: React.FC = () => (
  <FocusFeed rowHeight={124} start={0.3} every={1.2} rows={Array.from({ length: 8 }, (_, i) => <FeedRow key={i} i={i} start={0.3} every={1.2} />)} />
);

export const DimTheRestGuide: React.FC = () => (
  <DimTheRest
    layers={[
      {
        at: 0,
        node: (
          <div style={{ position: 'absolute', left: 260, top: 150 }}>
            <Box w={1100} h={640} color={G.blue} pad={70}>
              <Lines widths={[420, 760, 640, 700, 380]} h={34} gap={40} />
            </Box>
          </div>
        ),
      },
      {
        at: 1.2,
        node: (
          <div style={{ position: 'absolute', left: 860, top: 420 }}>
            <Box w={820} h={460} color={G.red} pad={64}>
              <Lines widths={[380, 600, 480]} h={34} gap={40} />
            </Box>
          </div>
        ),
      },
    ]}
  />
);

type Seg = { w: number; mark?: boolean };
const SWEEP: Seg[][] = [
  [{ w: 220 }, { w: 300, mark: true }, { w: 180 }],
  [{ w: 160 }, { w: 260 }, { w: 240, mark: true }],
  [{ w: 340, mark: true }, { w: 200 }, { w: 150 }],
  [{ w: 240 }, { w: 220, mark: true }],
];

const Marked: React.FC<{ seg: Seg; k: number }> = ({ seg, k }) => {
  const s = 0.4 + k * 0.3;
  const p = useBetween(s, s + 0.3, EASE.out);
  return (
    <div style={{ position: 'relative' }}>
      {seg.mark ? <div style={{ position: 'absolute', inset: '-16px -14px', borderRadius: 10, background: G.red, scale: `${p} 1`, transformOrigin: 'left center' }} /> : null}
      <Bar w={seg.w} h={34} style={{ position: 'relative' }} />
    </div>
  );
};

export const HighlightSweepGuide: React.FC = () => {
  let k = 0;
  return (
    <AbsoluteFill style={{ background: G.black, alignItems: 'center', justifyContent: 'center' }}>
      <Box w={1300} h={620} color={G.chrome} border={G.blue} r={36} pad={90} style={{ display: 'flex', flexDirection: 'column', gap: 66 }}>
        {SWEEP.map((line, i) => (
          <div key={i} style={{ display: 'flex', gap: 28 }}>
            {line.map((seg, j) => (
              <Marked key={j} seg={seg} k={seg.mark ? k++ : 0} />
            ))}
          </div>
        ))}
      </Box>
    </AbsoluteFill>
  );
};

/** The text grid: rows of characters, '#' a logo cell drawn as a block, '-' a rule, letters a text cell. */
const GRID = [
  '██▀▀██      xxxxx xxxxxxx xxxx',
  '██  ██      xxx xxxxxxxxx',
  '██▄▄██      xxxxxxx xxxx xxxxxx',
  '',
  '-----------------------------------------',
  'xxxx xxxxxxx xxxxx xxx',
  'xxxxxxxxx xxxx xxxxxx xxxxxx xxxx',
  'xxx xxxxx xxxxxxx',
  '',
  '> xxxxx',
];
const CELL_W = 34;
const CELL_H = 64;

const cellAt = (r: number, c: number): number => {
  if (r <= 2 && c < 8) return 0.3 + r * 0.1 + c * 0.05;
  if (r <= 2) return 0.8 + r * 0.15 + (c - 12) * 0.035;
  if (r === 4) return 1.6 + c * 0.02;
  return 1.9 + (r - 5) * 0.25 + c * 0.03;
};

export const TerminalRevealGuide: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  return (
    <AbsoluteFill style={{ background: G.black, alignItems: 'center', justifyContent: 'center' }}>
      <AppWindow width={1600} height={900} sidebar={false}>
        <div style={{ position: 'relative' }}>
          {GRID.flatMap((row, r) =>
            [...row].map((ch, c) => {
              if (ch === ' ') return null;
              const at = Math.round(cellAt(r, c) * fps);
              if (frame < at) return null;
              // A cell is red for its first 4 frames (the scramble), then settles to its own colour.
              const fresh = frame - at < 4;
              const left = c * CELL_W;
              const top = r * CELL_H;
              const blocks = ch === '-' ? shape('─', CELL_W, CELL_H, 10) : shape(ch, CELL_W, CELL_H, 10);
              if (blocks) {
                const color = fresh ? G.red : ch === '-' ? G.chrome3 : G.blue;
                return blocks.map(([x, y, w, h], i) => (
                  <div key={`${r}-${c}-${i}`} style={{ position: 'absolute', left: left + x - 0.3, top: top + y - 0.3, width: w + 0.6, height: h + 0.6, background: color }} />
                ));
              }
              return (
                <div key={`${r}-${c}`} style={{ position: 'absolute', left: left + 5, top: top + 18, width: CELL_W - 10, height: 30, borderRadius: 4, background: fresh ? G.red : G.yellow }} />
              );
            }),
          )}
        </div>
      </AppWindow>
    </AbsoluteFill>
  );
};

export const ListScrollGuide: React.FC = () => {
  const t = useSeconds();
  const size = 64;
  const rowH = size * 1.6;
  const mask = 'linear-gradient(to bottom, transparent, black 20%, black 80%, transparent)';
  const items = Array.from({ length: 22 }, (_, i) => i);
  return (
    <AbsoluteFill style={{ background: G.black, maskImage: mask, WebkitMaskImage: mask }}>
      <div style={{ position: 'absolute', left: '22%', top: 1080 * 0.2, translate: `0px ${-t * 60}px` }}>
        {items.map((i) =>
          i % 6 === 5 ? (
            <div key={i} style={{ height: rowH }} />
          ) : (
            <div key={i} style={{ height: rowH, display: 'flex', alignItems: 'center', gap: size * 0.5 }}>
              <div style={{ width: size * 1.1, height: size * 1.1, borderRadius: size * 0.28, background: i === 7 ? G.red : G.blue }} />
              <Bar w={260 + ((i * 151) % 420)} h={size * 0.55} color={i === 7 ? G.red : G.yellow} />
            </div>
          ),
        )}
      </div>
    </AbsoluteFill>
  );
};
