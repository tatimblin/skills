/**
 * Prompt type and send: a composer types a request (tokens chip as they land), the send button lights, the
 * request posts. Motion lives in prompt-type-send.view.ts (pure); this file renders it. Needs ../keys, ../path,
 * ../tokens, ../useShotTime.
 *
 * Invariants to keep if you copy and edit: characters on screen are view().typed and nothing else, so
 * keyStrokes(text, start, cps, fps, seed, lead) from ../keys stays in step with the picture; render the push and
 * the posted bubble from the view's layers.
 */
import React from 'react';
import { useShot } from '../useShotTime';
import { defaults, view, type PromptMotion } from './prompt-type-send.view';

export { defaults, view, type PromptMotion } from './prompt-type-send.view';

/** Text and token runs; tokens (an @mention, inline code) render as chips as soon as their first character lands. */
export type Seg = { text: string; token?: boolean };

export type ComposerProps = Partial<Omit<PromptMotion, 'text' | 'fps'>> & {
  segs: Seg[];
  accent?: string;
  placeholder?: string;
  /** What posts at `sendAt` above the composer: your message bubble. Arrives with the view's 'posted' layer. */
  posted?: React.ReactNode;
  /** Output time in seconds; wins over `lead`. */
  clock?: number;
  style?: React.CSSProperties;
};

export const Composer: React.FC<ComposerProps> = ({ segs, accent = '#5e6ad2', placeholder = 'Message…', posted, clock, style, ...motion }) => {
  const lead = motion.lead ?? defaults.lead;
  const { t, fps, seconds } = useShot(lead, clock);
  const text = segs.map((s) => s.text).join('');
  const v = view(t, { ...motion, lead, seconds: motion.seconds ?? seconds, fps, text });
  const composer = v.layers[0];
  const post = v.layers[v.layers.length - 1];
  const n = v.typed;
  const idle = n === text.length || n === 0;
  const caretOn = !v.sent && (!idle || Math.floor(t * 2) % 2 === 0);
  let left = n;
  return (
    <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-end', gap: 28, scale: composer.scale, ...style }}>
      {posted ? <div style={{ opacity: post.opacity, translate: `0px ${post.y}px`, filter: `blur(${(1 - (post.opacity ?? 1)) * 8}px)` }}>{posted}</div> : null}
      <div style={{ width: 1040, padding: '22px 26px', borderRadius: 14, background: '#141518', boxShadow: 'inset 0 0 0 1px rgba(255,255,255,0.09)', fontFamily: "'Inter', sans-serif", fontSize: 30, lineHeight: 1.45, color: '#f2f2f3' }}>
        <div style={{ minHeight: 44 }}>
          {n === 0 || v.sent ? <span style={{ color: '#5c6068' }}>{v.sent ? '' : placeholder}</span> : null}
          {!v.sent &&
            segs.map((s, i) => {
              const shown = s.text.slice(0, Math.max(0, left));
              left -= s.text.length;
              if (!shown) return null;
              return s.token ? (
                <span key={i} style={{ padding: '1px 6px', borderRadius: 6, background: `${accent}40`, color: '#c9ceff' }}>{shown}</span>
              ) : (
                <span key={i} style={{ whiteSpace: 'pre-wrap' }}>{shown}</span>
              );
            })}
          <span style={{ display: 'inline-block', width: 2, height: 34, verticalAlign: -6, background: '#f2f2f3', opacity: caretOn ? 1 : 0 }} />
        </div>
        <div style={{ display: 'flex', justifyContent: 'flex-end', marginTop: 10 }}>
          <div style={{ width: 40, height: 40, borderRadius: 20, background: n > 0 && !v.sent ? accent : '#2a2b30' }} />
        </div>
      </div>
    </div>
  );
};
