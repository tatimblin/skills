import React from 'react';
import { AbsoluteFill, interpolate, useCurrentFrame, useVideoConfig } from 'remotion';
import { Cursor, pressAt } from '../../assets/Cursor';
import { keyFrames } from '../../assets/TypeOn';
import { EASE, clamp } from '../../assets/tokens';
import { AppWindow, Bar, Box, Bubble, Field, Lines, Row, Words } from '../Placeholder';
import { useBetween, useSeconds } from '../time';
import { G } from '../tokens';

const PROMPT = 'xxxx xxxxxxx xxxx xxx xxxxxx xxxxxxxxx';
const CHAR = 26;

export const PromptGuide: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  // The kit's own key schedule: the same frames a key-click track would use.
  const keys = keyFrames(PROMPT, 0.4, 15, fps);
  const n = keys.filter((f) => f <= frame).length;
  const sent = frame >= 3.5 * fps;
  const posted = useBetween(3.5, 3.9, EASE.out);
  const words = PROMPT.slice(0, n).split(' ');
  return (
    <AbsoluteFill style={{ background: G.black, alignItems: 'center', justifyContent: 'center' }}>
      <div style={{ position: 'absolute', top: 170, opacity: posted, translate: `0px ${(1 - posted) * 20}px`, filter: `blur(${(1 - posted) * 8}px)` }}>
        <Bubble w={1200} widths={[PROMPT.length * CHAR * 0.7]} fill={G.red} align="right" />
      </div>
      <div style={{ marginTop: 260 }}>
        <Field w={1300} h={240} border={G.blue}>
          {n === 0 || sent ? (
            <Bar w={300} h={30} style={{ opacity: 0.4 }} />
          ) : (
            <div style={{ display: 'flex', gap: CHAR * 0.6, alignItems: 'center' }}>
              {words.map((w, i) => (w ? <Bar key={i} w={w.length * CHAR} h={34} color={G.red} /> : null))}
              <div style={{ width: 8, height: 64, background: G.red, opacity: n === PROMPT.length && Math.floor(frame / 15) % 2 ? 0 : 1 }} />
            </div>
          )}
          <div style={{ marginLeft: 'auto', width: 84, height: 84, borderRadius: 42, background: n > 0 && !sent ? G.red : G.chrome2, flexShrink: 0 }} />
        </Field>
      </div>
    </AbsoluteFill>
  );
};

const STEPS = [520, 380, 640];

export const AgentStatusGuide: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const t = frame / fps;
  const i = Math.min(STEPS.length - 1, Math.floor(t / 1.5));
  const fade = i === 0 ? 1 : interpolate(t - i * 1.5, [0, 0.2], [0, 1], clamp);
  const lit = Math.floor(frame / 4) % 9;
  const secs = Math.floor(t * 40); // a compressed wait: the timer runs at real time over shown time
  return (
    <AbsoluteFill style={{ background: G.black, alignItems: 'center', justifyContent: 'center', gap: 70 }}>
      <Row w={1400} h={120} widths={[560, 180]} />
      <div style={{ width: 1400, display: 'flex', alignItems: 'center', gap: 50 }}>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 26px)', gap: 14 }}>
          {Array.from({ length: 9 }, (_, k) => (
            <div key={k} style={{ width: 26, height: 26, borderRadius: 13, background: k === lit ? G.red : G.blue }} />
          ))}
        </div>
        <Bar w={STEPS[i]} h={40} color={G.red} style={{ opacity: fade }} />
        <Words size={64} mono style={{ marginLeft: 'auto', letterSpacing: 0 }}>
          {Math.floor(secs / 60)}:{String(secs % 60).padStart(2, '0')}
        </Words>
      </div>
    </AbsoluteFill>
  );
};

export const CursorClickGuide: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const keys = [
    { t: 0, x: 420, y: 860 },
    { t: 0.3, x: 420, y: 860 },
    { t: 1.0, x: 1010, y: 560, click: true },
  ];
  const press = pressAt(keys, frame, fps);
  const done = frame >= 1.0 * fps + 2;
  return (
    <AbsoluteFill style={{ background: G.black }}>
      <div style={{ position: 'absolute', left: 660, top: 470 }}>
        <Box w={560} h={170} color={G.blue} r={30} style={{ scale: 1 - 0.06 * press, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
          <Bar w={done ? 300 : 220} h={40} color={done ? G.red : G.yellow} />
        </Box>
      </div>
      <div style={{ position: 'absolute', left: 660, top: 290 }}>
        <Lines widths={[420, 260]} h={30} />
      </div>
      <Cursor keys={keys} size={110} fill={G.red} stroke={G.black} />
    </AbsoluteFill>
  );
};

export const MenuPopGuide: React.FC = () => {
  const t = useSeconds();
  const open = useBetween(0.2, 0.45, EASE.out);
  const close = 1 - useBetween(1.7, 1.9);
  const hl = 3 * useBetween(0.55, 1.4, EASE.inOut);
  const picked = t >= 1.8;
  const rowH = 96;
  return (
    <AbsoluteFill style={{ background: G.black, alignItems: 'center', justifyContent: 'center' }}>
      <div style={{ opacity: 1 - 0.55 * open * close }}>
        <AppWindow width={1700} height={960}>
          <Lines widths={[380, 620]} h={30} />
          <div style={{ marginTop: 60, display: 'flex', gap: 24, alignItems: 'center' }}>
            <Bar w={240} h={30} />
            <Box w={260} h={70} r={35} color={picked ? G.red : G.chrome3} />
          </div>
          <div style={{ marginTop: 60, display: 'flex', flexDirection: 'column', gap: 24 }}>
            <Row w={1100} />
            <Row w={1100} />
          </div>
        </AppWindow>
      </div>
      <div
        style={{
          position: 'absolute',
          left: 760,
          top: 380,
          width: 680,
          padding: 12,
          borderRadius: 26,
          background: G.blue,
          opacity: open * close,
          filter: `blur(${(1 - open) * 6}px)`,
          translate: `0px ${(1 - open) * -4}px`,
          scale: 0.98 + 0.02 * open,
        }}
      >
        <div style={{ position: 'absolute', left: 12, right: 12, top: 12, height: rowH, borderRadius: 18, background: G.red, translate: `0px ${hl * rowH}px` }} />
        {[300, 380, 260, 420, 340].map((w, i) => (
          <div key={i} style={{ position: 'relative', height: rowH, display: 'flex', alignItems: 'center', padding: '0 40px' }}>
            <Bar w={w} h={30} />
          </div>
        ))}
      </div>
    </AbsoluteFill>
  );
};
