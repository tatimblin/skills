/**
 * Paper stack: same-size sheets overlapping like paper, back to front, each on its own path, under a slow push.
 * Motion lives in paper-stack.view.ts (pure); this file renders it. Needs ../path, ../useShotTime.
 *
 * Invariants to keep if you copy and edit: render from view() only; blur and dim sit on each sheet's content, never
 * on the stage or a sheet wrapper, so the stage keeps `preserve-3d` and the slabs show.
 */
import React from 'react';
import { AbsoluteFill } from 'remotion';
import { useShot } from '../useShotTime';
import { defaults, view, type PaperMotion, type SheetMotion } from './paper-stack.view';

export { defaults, view, type PaperMotion, type SheetMotion } from './paper-stack.view';

/** A sheet: its motion and its content (any UI, w x h). */
export type Sheet = SheetMotion & { content: React.ReactNode };

export type PaperStackProps = Partial<Omit<PaperMotion, 'sheets'>> & {
  /** Back to front. */
  sheets: Sheet[];
  perspective?: number;
  /** Output time in seconds; wins over `lead`. */
  clock?: number;
};

export const PaperStack: React.FC<PaperStackProps> = ({ sheets, perspective = 1600, clock, ...motion }) => {
  const lead = motion.lead ?? defaults.lead;
  const { t, seconds } = useShot(lead, clock);
  const m = { ...defaults, ...motion, lead, seconds: motion.seconds ?? seconds, sheets };
  const v = view(t, m);
  const pose = v.pose!;
  return (
    <AbsoluteFill style={{ background: '#000', perspective }}>
      <div style={{ position: 'absolute', left: '50%', top: '50%', transformStyle: 'preserve-3d', transform: `scale(${pose.zoom}) rotateX(${pose.tilt}deg) rotateZ(${pose.turn}deg)` }}>
        {sheets.map((sh, i) => {
          const l = v.layers[i];
          return (
            <div
              key={i}
              style={{
                position: 'absolute', left: -m.w / 2, top: -m.h / 2, width: m.w, height: m.h, transformStyle: 'preserve-3d', transformOrigin: '50% 50%',
                transform: `translate3d(${l.x}px, ${l.y}px, ${l.z ?? 0}px) rotateX(${l.rx ?? 0}deg) rotateY(${l.ry ?? 0}deg) rotateZ(${l.rz ?? 0}deg)`,
              }}
            >
              {i > 0 ? (
                // the soft shadow this sheet casts on the one beneath
                <div style={{ position: 'absolute', left: 16, top: 24, width: m.w, height: m.h, borderRadius: 30, background: 'rgba(0,0,0,0.85)', filter: 'blur(30px)', transform: 'translateZ(-6px)' }} />
              ) : null}
              <div style={{ position: 'relative', filter: sh.soft ? `blur(${sh.soft}px)` : undefined }}>{sh.content}</div>
              {sh.dim ? <div style={{ position: 'absolute', inset: 0, background: `rgba(0,0,0,${sh.dim})` }} /> : null}
            </div>
          );
        })}
      </div>
    </AbsoluteFill>
  );
};
