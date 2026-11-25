import React from 'react';
import { AbsoluteFill } from 'remotion';
import { DepthOfField } from '../../assets/DepthOfField';
import { EASE } from '../../assets/tokens';
import { GlassPop, PhoneMacro } from '../../snippets/phone-macro';
import { TwoAppSplit } from '../../snippets/two-app-split';
import { AppWindow, Bar, Box, Bubble, Lines } from '../Placeholder';
import { useBetween } from '../time';
import { G } from '../tokens';

/** A browser window on black, pushed 0.6 -> 1.0 as it lands, with the kit's 115° sheen drawn in red. */
export const WindowChromeGuide: React.FC = () => {
  const push = useBetween(0, 1.5, EASE.out);
  const shine = useBetween(0.5, 1.4);
  const s = shine * 160;
  return (
    <AbsoluteFill style={{ background: G.black, alignItems: 'center', justifyContent: 'center' }}>
      <div style={{ position: 'relative', scale: 0.6 + 0.4 * push, translate: `${(1 - push) * -180}px ${(1 - push) * 90}px` }}>
        <AppWindow width={1640} height={920} kind="browser" sidebar={false}>
          <Box w={1520} h={360} color={G.blue} pad={70} style={{ marginLeft: -0 }}>
            <Lines widths={[520, 760]} h={44} gap={40} />
          </Box>
          <div style={{ display: 'flex', gap: 40, marginTop: 50 }}>
            {[0, 1, 2].map((i) => (
              <Box key={i} w={480} h={260} pad={44}>
                <Lines widths={[260, 360, 200]} />
              </Box>
            ))}
          </div>
        </AppWindow>
        {shine > 0 && shine < 1 ? (
          <div
            style={{ position: 'absolute', inset: 0, borderRadius: 18, background: `linear-gradient(115deg, transparent ${s - 40}%, ${G.red} ${s - 25}%, transparent ${s - 10}%)`, opacity: 0.75 }}
          />
        ) : null}
      </div>
    </AbsoluteFill>
  );
};

const Screen: React.FC = () => (
  <div style={{ position: 'absolute', inset: 0, padding: '70px 24px', display: 'flex', flexDirection: 'column', gap: 26 }}>
    <Bar w={160} h={18} />
    <Bubble w={342} widths={[200]} fill={G.blue} align="right" />
    <Bubble w={342} widths={[240, 180, 210]} />
    <Bubble w={342} widths={[160]} fill={G.blue} align="right" />
    <Bubble w={342} widths={[230, 140]} />
    <div style={{ display: 'flex', gap: 14, marginTop: 10 }}>
      {[0.9, 1.5, 2.1].map((at) => (
        <GlassPop key={at} at={at}>
          <div style={{ width: 54, height: 22, borderRadius: 11, background: G.red }} />
        </GlassPop>
      ))}
    </div>
    <Bubble w={342} widths={[220, 190]} />
    <div style={{ marginTop: 'auto', height: 64, borderRadius: 32, background: G.chrome2 }} />
  </div>
);

export const PhoneMacroGuide: React.FC = () => (
  <DepthOfField at={50} band={34} feather={14} blur={8} vignette={false}>
    <PhoneMacro screen={<Screen />} fromY={150} toY={600} zoom={2.6} />
  </DepthOfField>
);

/** The same record on each side: matching fields turn red together once they sync. */
const Card: React.FC<{ light?: boolean }> = ({ light }) => {
  const sync = useBetween(4, 4.3);
  return (
    <Box w={620} h={560} color={G.blue} r={30} pad={56} style={{ display: 'flex', flexDirection: 'column', gap: 40, boxShadow: light ? '0 8px 24px rgba(0,0,0,.08)' : undefined }}>
      <Bar w={300} h={40} />
      {[380, 300, 420].map((w, i) => (
        <div key={i} style={{ height: 70, borderRadius: 16, background: i === 1 ? G.chrome : sync > 0.5 ? G.red : G.chrome, display: 'flex', alignItems: 'center', padding: '0 26px' }}>
          <Bar w={w * 0.8} h={26} />
        </div>
      ))}
    </Box>
  );
};

export const TwoAppSplitGuide: React.FC = () => <TwoAppSplit left={<Card light />} right={<Card />} every={1} syncAt={4} />;
