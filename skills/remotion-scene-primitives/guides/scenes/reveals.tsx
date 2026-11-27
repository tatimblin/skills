import React from 'react';
import { AbsoluteFill } from 'remotion';
import { shape } from '../../assets/BlockGlyph';
import { ChatStream } from '../../assets/shots/chat-stream';
import { DimTheRest } from '../../assets/shots/dim-the-rest';
import { FocusFeed } from '../../assets/shots/focus-follow';
import { view as sweepView } from '../../assets/shots/highlight-sweep';
import { ListScroll } from '../../assets/shots/list-scroll';
import { StreamList } from '../../assets/shots/stream-in';
import { TerminalReveal } from '../../assets/shots/terminal-reveal';
import { useShotTime } from '../../assets/useShotTime';
import { AppWindow, Bar, Box, Bubble, Lines, Row } from '../Placeholder';
import { G } from '../tokens';

export const StreamInGuide: React.FC = () => (
  <AbsoluteFill style={{ background: G.black }}>
    <div style={{ position: 'absolute', left: 360, top: 90, display: 'flex', flexDirection: 'column', gap: 26 }}>
      <Bubble w={1200} widths={[640]} fill={G.blue} align="right" />
      {/* start 0.8 on the shot clock: at the cut (clock 1) the first row has landed and the next are arriving */}
      <StreamList
        start={0.8}
        stagger={0.18}
        rise={20}
        blur={10}
        gap={26}
        rows={Array.from({ length: 6 }, (_, i) => (
          <Row key={i} w={1200} h={100} fill={G.red} icon={G.chrome} widths={[360 + ((i * 131) % 300), 140]} />
        ))}
      />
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
  const t = useShotTime();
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

/** One run; a marked one's bar wipes on the shot's own motion (highlight-sweep.view.ts). */
const Marked: React.FC<{ seg: Seg; k: number }> = ({ seg, k }) => {
  const t = useShotTime();
  const p = sweepView(t).layers[k]?.scale ?? 1;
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

const CELL_W = 34;
const CELL_H = 64;

/** The shot's default screen and schedule; a cell is red while it scrambles, then settles to its own colour. */
export const TerminalRevealGuide: React.FC = () => (
  <AbsoluteFill style={{ background: G.black, alignItems: 'center', justifyContent: 'center' }}>
    <AppWindow width={1600} height={900} sidebar={false}>
      <TerminalReveal
        cell={CELL_W}
        line={CELL_H}
        renderCell={({ ch, row, col, left, top, scrambling }) => {
          const blocks = shape(ch, CELL_W, CELL_H, 10);
          if (blocks) {
            const color = scrambling ? G.red : ch === '─' ? G.chrome3 : G.blue;
            return blocks.map(([x, y, w, h], i) => (
              <div key={`${row}-${col}-${i}`} style={{ position: 'absolute', left: left + x - 0.3, top: top + y - 0.3, width: w + 0.6, height: h + 0.6, background: color }} />
            ));
          }
          return <div style={{ position: 'absolute', left: left + 5, top: top + 18, width: CELL_W - 10, height: 30, borderRadius: 4, background: scrambling ? G.red : G.yellow }} />;
        }}
      />
    </AppWindow>
  </AbsoluteFill>
);

const ITEMS = Array.from({ length: 22 }, (_, i) => (i % 6 === 5 ? null : { name: String(i), color: i === 7 ? G.red : G.blue }));

export const ListScrollGuide: React.FC = () => (
  <ListScroll
    items={ITEMS}
    loop={false}
    size={64}
    speed={60}
    left="22%"
    top={216}
    background={G.black}
    renderItem={(it, i, size) => (
      <>
        <div style={{ width: size * 1.1, height: size * 1.1, borderRadius: size * 0.28, background: it.color }} />
        <Bar w={260 + ((i * 151) % 420)} h={size * 0.55} color={i === 7 ? G.red : G.yellow} />
      </>
    )}
  />
);
