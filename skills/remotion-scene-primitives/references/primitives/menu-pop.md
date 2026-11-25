# Menu pop and pick

![Menu pop and pick: start, middle, end](img/menu-pop.webp)

*Guide.* Blue: the menu. Red: the highlight walking to the choice, then the result in the page. Grey: the page, dimmed while the menu is open.

Input & interaction

**Looks like.** A typeahead, command menu or popover opens over a slightly dimmed crop: it fades in from a small
blur, drops 4 px and scales from 0.98. A highlight steps row to row, lands on one entry, the choice is made, the
menu fades, and the result shows (a status changes, an assignee appears, another app opens).

**Use when.** Any single user action inside the product: assign, change status, mention, "Open in…".

| Parameter | Default | Range and notes |
|---|---|---|
| open | 0.25 s: opacity 0 → 1, blur 6 → 0, translateY -4 → 0, scale 0.98 → 1 | `bezier(0.16, 1, 0.3, 1)` |
| highlight step | 0.2 s per row | eased move, not a jump |
| close | 0.2 s fade | |
| menu width | 40% of frame | near centre-left |
| beat | 1.5-3 s | |

```tsx
import React from 'react';
import { Easing, interpolate, useCurrentFrame, useVideoConfig } from 'remotion';

const clamp = { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' } as const;

/** Opens at `openAt`, walks the highlight to `pick` by `pickAt`, closes 0.3 s later (seconds). */
export const MenuPick: React.FC<{ items: string[]; pick: number; openAt?: number; pickAt?: number; rowH?: number }> = ({
  items, pick, openAt = 0.2, pickAt = 1.4, rowH = 52,
}) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const ease = Easing.bezier(0.16, 1, 0.3, 1);
  const open = interpolate(frame, [openAt * fps, (openAt + 0.25) * fps], [0, 1], { ...clamp, easing: ease });
  const close = interpolate(frame, [(pickAt + 0.3) * fps, (pickAt + 0.5) * fps], [1, 0], clamp);
  const hl = interpolate(frame, [(openAt + 0.35) * fps, pickAt * fps], [0, pick], { ...clamp, easing: Easing.bezier(0.65, 0, 0.35, 1) });
  return (
    <div
      style={{
        position: 'relative', width: 560, padding: 6, borderRadius: 12, background: '#1c1d21',
        boxShadow: '0 0 0 1px rgba(255,255,255,0.08), 0 24px 60px rgba(0,0,0,0.5)',
        fontFamily: "'Inter', sans-serif", fontSize: 26, color: '#f2f2f3',
        opacity: open * close, filter: `blur(${(1 - open) * 6}px)`,
        translate: `0px ${(1 - open) * -4}px`, scale: 0.98 + 0.02 * open,
      }}
    >
      <div style={{ position: 'absolute', left: 6, right: 6, top: 6, height: rowH, borderRadius: 8, background: 'rgba(255,255,255,0.07)', translate: `0px ${hl * rowH}px` }} />
      {items.map((it) => (
        <div key={it} style={{ position: 'relative', height: rowH, display: 'flex', alignItems: 'center', padding: '0 16px' }}>
          {it}
        </div>
      ))}
    </div>
  );
};
```

**Variations.**
- *Explain-why popover:* an AI suggestion chip opens a card (scale 0.96 → 1, origin at the chip, 0.25 s) that
  spells out the reasoning, with alternatives and an accept button. A trust beat; usually the last demo beat.
- *Cascading menus:* a submenu opens at `left: parentWidth - 4` 0.15 s after its row is highlighted.
- *Modal and loading:* a modal pops over a page dimmed with `rgba(0,0,0,.35)`; on submit it dims to 0.3 under a
  spinner (`rotate: ${frame * 12}deg`) for 2-3 s; a success toast drops 20 px with a spring and holds 1.5 s.
- *Pop-over app:* the pick opens another app's window over the current one (an editor, a terminal or a native app for
  "Open in …").

**Pairs with.** [cursor-click](cursor-click.md), [dim-the-rest](dim-the-rest.md), [window-chrome](window-chrome.md).

**Seen in.** [Introducing Linear For Agents @ 0:03-0:04](https://www.youtube.com/watch?v=sbwOQV5zY34&t=3s), [0:18](https://www.youtube.com/watch?v=sbwOQV5zY34&t=18s) ·
[Introducing the Linear Salesforce integration @ 0:30-0:31](https://www.youtube.com/watch?v=ZTIs7cjBC3M&t=30s), [1:09-1:12](https://www.youtube.com/watch?v=ZTIs7cjBC3M&t=69s), [1:26-1:43](https://www.youtube.com/watch?v=ZTIs7cjBC3M&t=86s) (cascading) ·
[Product Intelligence @ 0:24-0:28](https://www.youtube.com/watch?v=rGvQ_rnCmyc&t=24s) (explain-why) ·
[Deeplink to AI coding tools @ 0:03-0:08](https://www.youtube.com/watch?v=Cz52m0vRggk&t=3s) ·
[Introducing coding sessions @ 3:15-3:20](https://www.youtube.com/watch?v=rZk0QrxPpw8&t=195s) (tilted).