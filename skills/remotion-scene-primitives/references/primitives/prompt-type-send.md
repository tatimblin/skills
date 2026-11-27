# Prompt type and send

![Prompt type and send: start, middle, end](img/prompt-type-send.webp)

*Guide.* Blue: the composer. Red: the typed text, the send button lighting, and the posted message. Yellow: the placeholder.

Input & interaction · shot: `assets/shots/prompt-type-send.tsx` (`Composer`) · kit: `assets/TypeOn.tsx`, `assets/keys.ts`

**Looks like.** A composer, alone or nearly so. A prompt types in character by character with a caret, mentions
become tokens as they are typed, the box grows as lines wrap, the send button lights from grey to the accent once
there is text, and on send the composer is replaced in place by the posted message (or clears and the bubble
appears). It is the hook beat of every agent film, and the longest single beat (up to 7 s).

**Use when.** Any input that starts the story: an AI prompt, a chat message, a search box, a form field, a command
bar, a terminal command. The "ask" before a result.

| Parameter | Default | Range and notes |
|---|---|---|
| typing speed | `cps` 7 (≈6.5 effective chars/s: `keyboard-sounds`' `fluent`) | a person typing: `cps` 5 ≈ `considered` (≈4.5-5, composing a prompt), 8.5 ≈ `fast` (≈8); above about 10 is not human. Shorten a long request by cutting the middle of the line, or speed the whole take up under a speed badge; 12-20 chars/s is for stylised title or URL type-ons, not this |
| caret | bar, solid while typing, 1 Hz blink idle | block in a terminal |
| send | 0.2 s: button flash, composer clears | then cut or swap to the posted message |
| composer width | 55% of frame | 40-70% |
| beat length | 3-7 s | |

```tsx
import { Composer } from './kit/shots/prompt-type-send';
import { keyStrokes } from './kit/keys';

const runs = [{ text: 'Ask ' }, { text: '@release', token: true }, { text: ' to draft the notes' }];
<Sequence durationInFrames={5.2 * fps}>
  <Composer segs={runs} start={0.4} cps={7} sendAt={5.6} posted={<MyBubble />} />
</Sequence>
// sound: the same arguments, so each click lands on its character
<KeyClicks strokes={keyStrokes(runs.map((r) => r.text).join(''), 0.4, 7, fps)} pack={pack} />
```

**Customize.**
1. *Props:* `start`, `cps`, `seed` and `sendAt` (shot-clock seconds), `lead` (1 s: the request is already typing
   at the cut; `lead={0}` when the first key is the beat), `push` (the composer's slow linear push), `accent`,
   `placeholder`, `clock`.
   If you pass `lead={0}`, name the one thing the viewer must see begin; everything else in the shot keeps the
   default lead.
2. *Slots:* `segs` are the runs (tokens chip as their first character lands); `posted` is what posts at `sendAt`.
3. *Motion only:* `view(t, props)` in `prompt-type-send.view.ts` gives `typed`, `sent`, the key `frames` and the
   layers (the composer's push, one reveal per character, the posted bubble): draw any input with it.
4. *Copy and edit:* characters on screen come only from `keyFrames()`; the header lists the invariants.

Cut to the posted message (or [chat-stream](chat-stream.md)) at `sendAt`. For sound, `keyStrokes(text, start, cps,
fps, seed, lead)` from `assets/keys.ts` (re-exported by `TypeOn.tsx`) returns `{ frame, code, key }[]` for the
`keyboard-sounds` skill's `<KeyClicks strokes={...} pack={...} />` (it has no `at`/`text` props any more); keys
typed before the cut are left out. If that skill draws the text too, use its `typedStrokes(text, startFrame, fps)`
for both picture and sound instead.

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