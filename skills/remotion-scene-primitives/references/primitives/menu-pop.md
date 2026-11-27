# Menu pop and pick

![Menu pop and pick: start, middle, end](img/menu-pop.webp)

*Guide.* Blue: the menu. Red: the highlight walking to the choice, then the result in the page. Grey: the page, dimmed while the menu is open.

Input & interaction · shot: `assets/shots/menu-pop.tsx` (`MenuPick`)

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
import { MenuPick } from './kit/shots/menu-pop';

<Sequence durationInFrames={2.4 * fps}>
  <MenuPick items={['Backlog', 'Todo', 'In progress', 'Done']} pick={3} openAt={0.9} pickAt={2.1} />
</Sequence>
```

**Customize.**
1. *Props:* `pick`, `rowH`, `openAt` and `pickAt` (shot-clock seconds; by default the menu is opening at the cut,
   `lead={0}` with `openAt` > 0 when the open is the beat), `lead`, `width`, `clock`.
   If you pass `lead={0}`, name the one thing the viewer must see begin; everything else in the shot keeps the
   default lead.
2. *Slots:* `items` are any nodes (icon, label, shortcut).
3. *Motion only:* `view(t, props)` in `menu-pop.view.ts` gives the menu's and the highlight's reveal layers,
   `open` and `picked`.
4. *Copy and edit:* the highlight walks one way and the menu leaves by opacity; the header lists the invariants.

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