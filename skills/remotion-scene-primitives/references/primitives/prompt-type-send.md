# Prompt type and send

![Prompt type and send: start, middle, end](img/prompt-type-send.webp)

*Guide.* Blue: the composer. Red: the typed text, the send button lighting, and the posted message. Yellow: the placeholder.

Input & interaction · kit: `assets/TypeOn.tsx`

**Looks like.** A composer, alone or nearly so. A prompt types in character by character with a caret, mentions
become tokens as they are typed, the box grows as lines wrap, the send button lights from grey to the accent once
there is text, and on send the composer is replaced in place by the posted message (or clears and the bubble
appears). It is the hook beat of every agent film, and the longest single beat (up to 7 s).

**Use when.** Any input that starts the story: an AI prompt, a chat message, a search box, a form field, a command
bar, a terminal command. The "ask" before a result.

| Parameter | Default | Range and notes |
|---|---|---|
| typing speed | 15 chars/s | 12-20, steady, a little seeded jitter |
| caret | bar, solid while typing, 1 Hz blink idle | block in a terminal |
| send | 0.2 s: button flash, composer clears | then cut or swap to the posted message |
| composer width | 55% of frame | 40-70% |
| beat length | 3-7 s | |

```tsx
import React from 'react';
import { interpolate, useCurrentFrame, useVideoConfig } from 'remotion';

/** Text and token runs; tokens (an @mention, inline code) render as chips as soon as their first character lands. */
export type Seg = { text: string; token?: boolean };
const clamp = { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' } as const;

export const Composer: React.FC<{ segs: Seg[]; start?: number; cps?: number; sendAt?: number; accent?: string; placeholder?: string }> = ({
  segs, start = 0.4, cps = 15, sendAt, accent = '#5e6ad2', placeholder = 'Message…',
}) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const total = segs.reduce((n, s) => n + s.text.length, 0);
  const n = Math.floor(interpolate(frame, [start * fps, start * fps + (total / cps) * fps], [0, total], clamp));
  const sent = sendAt !== undefined && frame >= sendAt * fps;
  const idle = n === total || n === 0;
  const caretOn = !sent && (!idle || Math.floor(frame / (fps / 2)) % 2 === 0);
  let left = n;
  return (
    <div style={{ width: 1040, padding: '22px 26px', borderRadius: 14, background: '#141518', boxShadow: 'inset 0 0 0 1px rgba(255,255,255,0.09)', fontFamily: "'Inter', sans-serif", fontSize: 30, lineHeight: 1.45, color: '#f2f2f3' }}>
      <div style={{ minHeight: 44 }}>
        {n === 0 || sent ? <span style={{ color: '#5c6068' }}>{sent ? '' : placeholder}</span> : null}
        {!sent &&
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
        <div style={{ width: 40, height: 40, borderRadius: 20, background: n > 0 && !sent ? accent : '#2a2b30' }} />
      </div>
    </div>
  );
};
```

Cut to the posted message (or [chat-stream](chat-stream.md)) at `sendAt`. For sound, use `keyFrames()` from the
kit's `TypeOn.tsx` so every key click lands on its character.

**Variations.**
- *Tilted composer:* the same component on a [tilted plane](tilted-plane.md) with a [focus band](depth-of-field.md)
  on the text line; the composer blurs out as the answer arrives.
- *Question swap montage:* after one full worked example, keep the dialog still and swap only the question text
  every 2 s (crossfade with a 4-frame overlap, bubble width springing to fit) to show the range.
- *Mobile:* the iOS keyboard with a key popup (a rounded bubble above the pressed key for 4-6 frames) per
  character; see [phone-macro](phone-macro.md).
- *Terminal:* a block caret and the slash command typed at the prompt; see [terminal-reveal](terminal-reveal.md).

**Pairs with.** [chat-stream](chat-stream.md), [stream-in](stream-in.md), [agent-status](agent-status.md).

**Seen in.** [Trigger Linear Loops from GitHub @ 0:01-0:09](https://www.youtube.com/watch?v=pFrfBKiMCXQ&t=1s) (7 s, the longest beat) ·
[Introducing Linear Agent @ 0:06-0:11](https://www.youtube.com/watch?v=mRql2VJ99gM&t=6s), [0:18-0:21](https://www.youtube.com/watch?v=mRql2VJ99gM&t=18s) ·
[Introducing Code Intelligence @ 0:05-0:08](https://www.youtube.com/watch?v=eKDf7I0TYpg&t=5s) and [0:23-0:28](https://www.youtube.com/watch?v=eKDf7I0TYpg&t=23s) (question swap) ·
[Linear for Microsoft Teams @ 0:02-0:08](https://www.youtube.com/watch?v=dailmhIBBUI&t=2s) ·
[Linear MCP for product management @ 0:01-0:05](https://www.youtube.com/watch?v=4E3vqKK4nm0&t=1s), [0:18-0:26](https://www.youtube.com/watch?v=4E3vqKK4nm0&t=18s) ·
[Coding Sessions on mobile @ 0:04-0:10](https://www.youtube.com/watch?v=QGeI2cI-S-g&t=4s) (phone keyboard).