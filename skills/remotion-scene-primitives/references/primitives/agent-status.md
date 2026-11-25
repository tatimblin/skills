# Agent status line

![Agent status line: start, middle, end](img/agent-status.webp)

*Guide.* Blue: the spinner. Red: its lit dot and the status text that swaps. Yellow: the task row and the timer (real digits: the honest part).

Input & interaction

**Looks like.** One small line that says the agent is working: a 3×3 dot-grid spinner at the left, a monospace
status that swaps every second or two ("Looking at the issue…" → "Reviewing current implementation" → "Opening a
pull request"), and an elapsed timer at the right. Calm, small, grey. In agent films the agent's own narration is
set in monospace while the human UI stays in sans.

**Use when.** Covering wait time honestly and compactly in any app (an agent working, an export rendering, a sync,
a deploy); making background work feel alive.

| Parameter | Default | Range and notes |
|---|---|---|
| status swap | every 1.5 s | 1-3 s; crossfade 0.2 s |
| spinner | 3×3 dots, 2-3 px, one lit dot moving every 4 frames | |
| timer | `m:ss` from real elapsed time | see the honesty rule below |
| type | mono, 2% of frame height, `#8a8f98` | white for the agent voice at 4% |

```tsx
import React from 'react';
import { interpolate, useCurrentFrame, useVideoConfig } from 'remotion';

const clamp = { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' } as const;

/**
 * Status lines swapping every `every` seconds, a dot spinner, and a timer. `clock` maps film seconds to the
 * elapsed time shown: 1 for real time, or the real duration over the shown one when the wait is compressed.
 */
export const AgentStatus: React.FC<{ steps: string[]; every?: number; clock?: number; timerFrom?: number }> = ({
  steps, every = 1.5, clock = 1, timerFrom = 0,
}) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const t = frame / fps;
  const i = Math.min(steps.length - 1, Math.floor(t / every));
  const local = t - i * every;
  const fade = i === 0 ? 1 : interpolate(local, [0, 0.2], [0, 1], clamp);
  const secs = Math.floor(timerFrom + t * clock);
  const lit = Math.floor(frame / 4) % 9;
  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: 14, fontFamily: "'JetBrains Mono', monospace", fontSize: 22, color: '#8a8f98' }}>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 3px)', gap: 3 }}>
        {Array.from({ length: 9 }, (_, k) => (
          <div key={k} style={{ width: 3, height: 3, borderRadius: 2, background: '#f2f2f3', opacity: k === lit ? 1 : 0.25 }} />
        ))}
      </div>
      <span style={{ opacity: fade }}>{steps[i]}</span>
      <span style={{ marginLeft: 'auto', color: '#5c6068' }}>
        {Math.floor(secs / 60)}:{String(secs % 60).padStart(2, '0')}
      </span>
    </div>
  );
};
```

**Honesty.** Model time is real time. If the agent took four minutes and the film shows six seconds, either let
the timer run at the compressed rate from the real start (`clock = 240 / 6`) so it lands on the real total, or
show a plain "4 min later" card. Never show a result faster than the product produces it without saying so.

**Variations.**
- *Ladder with a percentage:* "Authenticating" → "Syncing workspace" → "Loading…" with
  `Math.round(interpolate(frame, [a, b], [0, 100]))` ticking beside it.
- *Monospace agent voice:* the agent's reply in large mono (4% of frame height) on a tilted plane, typed on
  with the spinner beside it.
- *Dot-matrix glyph:* a small animated asterisk of dots instead of the grid, for a branded agent.

**Pairs with.** [focus-follow](focus-follow.md), [stream-in](stream-in.md), [prompt-type-send](prompt-type-send.md).

**Seen in.** [Cursor cloud agents for Linear @ 0:05-0:11](https://www.youtube.com/watch?v=1h_KVdzL7jE&t=5s) ·
[Multi-agent workflow with Sentry and Cursor @ 0:00-0:02](https://www.youtube.com/watch?v=1xK4y43b01E&t=0s), [0:15-0:26](https://www.youtube.com/watch?v=1xK4y43b01E&t=15s) ·
[Coding Sessions on mobile @ 0:11-0:14](https://www.youtube.com/watch?v=QGeI2cI-S-g&t=11s) ·
[OpenAI Codex agent @ 0:06-0:13](https://www.youtube.com/watch?v=JlhQD6GHT3g&t=6s) ·
[GitHub Copilot agent for Linear @ 0:03-0:09](https://www.youtube.com/watch?v=JrCuxt58zQ4&t=3s) (mono voice) ·
[Introducing Code Intelligence @ 0:01-0:04](https://www.youtube.com/watch?v=eKDf7I0TYpg&t=1s) (dot-matrix glyph).