/**
 * Chat on black: a bare chat column, replies blurring in as ghosts while the stack glides up. Motion lives in
 * chat-stream.view.ts (pure); this file only renders it. Needs ../path, ../tokens, ../useShotTime.
 *
 * Invariants to keep if you copy and edit: render from view() only (the stack's y and each message's opacity; the
 * blur follows the opacity); give each message its height so the stack never depends on runtime layout.
 */
import React from 'react';
import { AbsoluteFill } from 'remotion';
import { useShot } from '../useShotTime';
import { defaults, view, type ChatMotion } from './chat-stream.view';

export { arrival, defaults, stackTops, view, type ChatMotion, type MsgTiming } from './chat-stream.view';

/** A message: when it arrives (shot clock, s), its height in px, and what it looks like. */
export type Msg = { at: number; height: number; node: React.ReactNode };

export type ChatStreamProps = Partial<Omit<ChatMotion, 'messages'>> & {
  /** The messages: any UI per message (bubbles, cards, a posted command). */
  messages: Msg[];
  /** The column's left edge and width, px. */
  left?: number;
  width?: number;
  background?: string;
  /** Output time in seconds; wins over `lead`. */
  clock?: number;
};

export const ChatStream: React.FC<ChatStreamProps> = ({ messages, left = 160, width = 1100, background = '#0b0c0d', clock, ...motion }) => {
  const lead = motion.lead ?? defaults.lead;
  const { t, seconds } = useShot(lead, clock);
  const v = view(t, { ...motion, lead, seconds, messages: messages.map(({ at, height }) => ({ at, height })) });
  const [stack, ...msgs] = v.layers;
  return (
    <AbsoluteFill style={{ background }}>
      <div style={{ position: 'absolute', left, top: motion.top ?? defaults.top, width, translate: `${stack.x}px ${stack.y}px` }}>
        {messages.map((m, i) => {
          const o = msgs[i].opacity ?? 1;
          if (o === 0) return null;
          const p = (o - 0.3) / 0.7;
          return (
            <div key={i} style={{ position: 'absolute', top: msgs[i].y, height: m.height, opacity: o, filter: p < 1 ? `blur(${(1 - p) * 12}px)` : undefined }}>
              {m.node}
            </div>
          );
        })}
      </div>
    </AbsoluteFill>
  );
};
