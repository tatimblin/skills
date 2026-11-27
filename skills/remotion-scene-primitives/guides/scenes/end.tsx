import React from 'react';
import { EndSequence } from '../../assets/shots/end-card';
import { PartnerLockup } from '../../assets/shots/partner-lockup';
import { Bar, Mark, Words } from '../Placeholder';
import { G } from '../tokens';

export const EndCardGuide: React.FC = () => (
  <EndSequence
    company="Product"
    feature="Feature name"
    holds={[1.8, 1.8, 4]}
    cards={[
      <Words key="f" size={110}>Feature name</Words>,
      <Words key="a" size={110} style={{ opacity: 0.6 }}>Now available</Words>,
      <div key="l" style={{ display: 'flex', alignItems: 'center', gap: 50 }}>
        <Mark size={130} />
        <Words size={116} style={{ fontWeight: 600 }}>Product</Words>
      </div>,
    ]}
  />
);

/** The red partner tile slides in beside the blue mark, which shifts right; the pair keeps drifting. */
export const PartnerLockupGuide: React.FC = () => (
  <PartnerLockup
    size={200}
    from={60}
    drift={20}
    theirs={<div style={{ width: 200, height: 200, borderRadius: 48, background: G.red }} />}
    ours={<Mark size={200} />}
    names={
      <div style={{ display: 'flex', alignItems: 'center', gap: 34, marginTop: 10 }}>
        <Bar w={240} h={56} />
        <Words size={80} style={{ opacity: 0.5 }}>×</Words>
        <Bar w={200} h={56} />
      </div>
    }
  />
);
