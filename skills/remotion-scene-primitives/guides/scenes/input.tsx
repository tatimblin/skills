import React from 'react';
import { AbsoluteFill } from 'remotion';
import { useShot } from '../../assets/useShotTime';
import { view as agentStatus } from '../../assets/shots/agent-status.view';
import { ClickStep } from '../../assets/shots/cursor-click';
import { view as menuPop } from '../../assets/shots/menu-pop.view';
import { view as promptView } from '../../assets/shots/prompt-type-send.view';
import { AppWindow, Bar, Box, Bubble, Field, Lines, Row, Words } from '../Placeholder';
import { G } from '../tokens';

const PROMPT = 'xxxxx xxx xxxxxxx xxxxx';
const CHAR = 26;

/** The shot's own motion (prompt-type-send.view.ts), drawn as placeholders: typing is already under way at the cut. */
export const PromptGuide: React.FC = () => {
  const { t, fps } = useShot(1);
  const v = promptView(t, { text: PROMPT, start: 0.4, sendAt: 4.5, fps, seconds: 4.2 });
  const n = v.typed;
  const post = v.layers[v.layers.length - 1];
  const words = PROMPT.slice(0, n).split(' ');
  return (
    <AbsoluteFill style={{ background: G.black, alignItems: 'center', justifyContent: 'center' }}>
      <div style={{ scale: v.layers[0].scale, display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
        <div style={{ position: 'absolute', top: -60, opacity: post.opacity, translate: `0px ${post.y}px`, filter: `blur(${(1 - (post.opacity ?? 1)) * 8}px)` }}>
          <Bubble w={1200} widths={[PROMPT.length * CHAR * 0.7]} fill={G.red} align="right" />
        </div>
        <div style={{ marginTop: 260 }}>
          <Field w={1300} h={240} border={G.blue}>
            {n === 0 || v.sent ? (
              <Bar w={300} h={30} style={{ opacity: 0.4 }} />
            ) : (
              <div style={{ display: 'flex', gap: CHAR * 0.6, alignItems: 'center' }}>
                {words.map((w, i) => (w ? <Bar key={i} w={w.length * CHAR} h={34} color={G.red} /> : null))}
                <div style={{ width: 8, height: 64, background: G.red, opacity: n === PROMPT.length && Math.floor(t * 2) % 2 ? 0 : 1 }} />
              </div>
            )}
            <div style={{ marginLeft: 'auto', width: 84, height: 84, borderRadius: 42, background: n > 0 && !v.sent ? G.red : G.chrome2, flexShrink: 0 }} />
          </Field>
        </div>
      </div>
    </AbsoluteFill>
  );
};

const STEPS = [520, 380, 640];

export const AgentStatusGuide: React.FC = () => {
  const { t } = useShot(1);
  // a compressed wait: the timer runs at real time over shown time
  const v = agentStatus(t, { count: STEPS.length, rate: 40, seconds: 4.5 });
  const line = v.layers[1 + v.step];
  return (
    <AbsoluteFill style={{ background: G.black, alignItems: 'center', justifyContent: 'center', gap: 70 }}>
      <Row w={1400} h={120} widths={[560, 180]} />
      <div style={{ width: 1400, display: 'flex', alignItems: 'center', gap: 50 }}>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 26px)', gap: 14 }}>
          {Array.from({ length: 9 }, (_, k) => (
            <div key={k} style={{ width: 26, height: 26, borderRadius: 13, background: k === v.lit ? G.red : G.blue }} />
          ))}
        </div>
        <Bar w={STEPS[v.step]} h={40} color={G.red} style={{ opacity: line.opacity, translate: `0px ${(line.y ?? 0) * 4}px` }} />
        <Words size={64} mono style={{ marginLeft: 'auto', letterSpacing: 0 }}>
          {Math.floor(v.secs / 60)}:{String(v.secs % 60).padStart(2, '0')}
        </Words>
      </div>
    </AbsoluteFill>
  );
};

/** The shot itself: the cursor is already gliding at the cut, clicks at 0.6 s. */
export const CursorClickGuide: React.FC = () => (
  <ClickStep
    from={[420, 860]}
    to={[1010, 560]}
    clickAt={1.6}
    travel={0.8}
    size={110}
    fill={G.red}
    stroke={G.black}
    background={G.black}
    target={({ done, press }) => (
      <Box w={560} h={170} color={G.blue} r={30} style={{ scale: 1 - 0.06 * press, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
        <Bar w={done ? 300 : 220} h={40} color={done ? G.red : G.yellow} />
      </Box>
    )}
  >
    <div style={{ position: 'absolute', left: 730, top: 290 }}>
      <Lines widths={[420, 260]} h={30} />
    </div>
  </ClickStep>
);

export const MenuPopGuide: React.FC = () => {
  const { t } = useShot(1);
  const rowH = 96;
  const v = menuPop(t, { pick: 3, rowH, openAt: 0.9, pickAt: 2.1, seconds: 2.4 });
  const [menu, hl] = v.layers;
  return (
    <AbsoluteFill style={{ background: G.black, alignItems: 'center', justifyContent: 'center' }}>
      <div style={{ opacity: 1 - 0.55 * (menu.opacity ?? 0) }}>
        <AppWindow width={1700} height={960}>
          <Lines widths={[380, 620]} h={30} />
          <div style={{ marginTop: 60, display: 'flex', gap: 24, alignItems: 'center' }}>
            <Bar w={240} h={30} />
            <Box w={260} h={70} r={35} color={v.picked ? G.red : G.chrome3} />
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
          opacity: menu.opacity,
          filter: `blur(${(1 - v.open) * 6}px)`,
          translate: `0px ${menu.y}px`,
          scale: menu.scale,
        }}
      >
        <div style={{ position: 'absolute', left: 12, right: 12, top: 12, height: rowH, borderRadius: 18, background: G.red, translate: `0px ${hl.y}px` }} />
        {[300, 380, 260, 420, 340].map((w, i) => (
          <div key={i} style={{ position: 'relative', height: rowH, display: 'flex', alignItems: 'center', padding: '0 40px' }}>
            <Bar w={w} h={30} />
          </div>
        ))}
      </div>
    </AbsoluteFill>
  );
};
