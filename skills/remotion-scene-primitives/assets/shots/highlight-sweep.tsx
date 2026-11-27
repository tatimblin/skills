/**
 * Highlight sweep: a sentence whose marked runs get a highlight bar, one after another. Motion lives in
 * highlight-sweep.view.ts (pure); this file only renders it. Needs ../path, ../tokens, ../useShotTime.
 *
 * Invariants to keep if you copy and edit: render from view() only (each bar's wipe is its layer's `scale`); the
 * bar sits behind the text and never changes the text's layout.
 */
import React from 'react';
import { useShot } from '../useShotTime';
import { defaults, view, type SweepMotion } from './highlight-sweep.view';

export { defaults, view, type SweepMotion } from './highlight-sweep.view';

/** A run of text; marked runs get a bar. */
export type Run = { text: string; mark?: boolean };

export type ParseHighlightProps = Partial<Omit<SweepMotion, 'count'>> & {
  runs: Run[];
  /** The bar: grey `rgba(255,255,255,.15)` for parsing, red or green for a diff, the product's selection colour. */
  color?: string;
  /** Draw a run yourself (a diff line, a code token); the bar is still drawn behind it. */
  renderRun?: (run: Run, i: number) => React.ReactNode;
  style?: React.CSSProperties;
  /** Output time in seconds; wins over `lead`. */
  clock?: number;
};

export const ParseHighlight: React.FC<ParseHighlightProps> = ({ runs, color = 'rgba(255,255,255,0.15)', renderRun, style, clock, ...motion }) => {
  const lead = motion.lead ?? defaults.lead;
  const { t, seconds } = useShot(lead, clock);
  const v = view(t, { ...motion, lead, seconds, count: runs.filter((r) => r.mark).length });
  let k = 0;
  return (
    <span style={{ color: '#f2f2f3', ...style }}>
      {runs.map((r, i) => {
        const body = renderRun ? renderRun(r, i) : r.text;
        if (!r.mark) return <span key={i}>{body}</span>;
        const bar = v.layers[k++];
        return (
          <span key={i} style={{ position: 'relative', display: 'inline-block' }}>
            <span style={{ position: 'absolute', inset: '-0.08em -0.15em', borderRadius: 4, background: color, scale: `${bar.scale ?? 1} 1`, transformOrigin: 'left center' }} />
            <span style={{ position: 'relative' }}>{body}</span>
          </span>
        );
      })}
    </span>
  );
};
