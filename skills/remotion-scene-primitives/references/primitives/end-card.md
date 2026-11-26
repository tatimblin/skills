# End card sequence

![End card sequence: start, middle, end](img/end-card.webp)

*Guide.* The launch-film variant. Yellow: the words of each card (feature, availability, wordmark), each resolving out of blur on black. Blue: your mark.

End cards · kit: `assets/EndCard.tsx`

**Looks like.** Separate, static, dead-centre cards on pure black, each resolving out of a blur: the feature's
name (or its icon, then icon + name), then an availability line ("Now available"), then the company mark +
wordmark, which holds 3-5 s to the end and cuts to black on the last frame. No scale bounce, no music-video
flourish. The last 7-10 s of a 30 s film.

**Use when.** Every film ends on one; pick the variant. A teaser or a short ends on *Title over the last shot*
(below); a launch film on separate cards.

| Parameter | Default | Range and notes |
|---|---|---|
| per line | 1.5-2 s | fades 0.4-0.6 s |
| lockup hold | 4 s | 3-5 s |
| in | blur 12 → 0, opacity 0 → 1 over 0.6-0.8 s | `bezier(0.16, 1, 0.3, 1)` |
| black between | 0-0.5 s | optional |
| line size | 5% of height, weight 500 | lockup wordmark ~5%, lockup 10-15% of frame width |

```tsx
import React from 'react';
import { AbsoluteFill, Easing, Series, interpolate, useCurrentFrame, useVideoConfig } from 'remotion';

const clamp = { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' } as const;

const Card: React.FC<{ children: React.ReactNode; last: boolean }> = ({ children, last }) => {
  const frame = useCurrentFrame();
  const { fps, durationInFrames } = useVideoConfig();
  const inP = interpolate(frame, [0, 0.7 * fps], [0, 1], { ...clamp, easing: Easing.bezier(0.16, 1, 0.3, 1) });
  const outP = last ? 1 : interpolate(frame, [durationInFrames - 0.45 * fps, durationInFrames], [1, 0], clamp);
  return (
    <AbsoluteFill style={{ background: '#000', alignItems: 'center', justifyContent: 'center' }}>
      <div style={{ opacity: inP * outP, filter: `blur(${(1 - inP) * 12}px)` }}>{children}</div>
    </AbsoluteFill>
  );
};

const line: React.CSSProperties = { fontFamily: "'Inter', sans-serif", fontWeight: 500, fontSize: 56, letterSpacing: '-0.015em', color: '#f2f2f3' };

/** Feature name -> availability -> your lockup. `mark` is your own logo, if any; never another company's. */
export const EndSequence: React.FC<{ feature: string; availability?: string; mark?: React.ReactNode; company: string }> = ({
  feature, availability = 'Now available', mark, company,
}) => {
  const { fps } = useVideoConfig();
  return (
    <Series>
      <Series.Sequence durationInFrames={Math.round(1.8 * fps)} name="feature">
        <Card last={false}><div style={line}>{feature}</div></Card>
      </Series.Sequence>
      <Series.Sequence durationInFrames={Math.round(1.8 * fps)} name="availability">
        <Card last={false}><div style={{ ...line, color: '#b4b8bf' }}>{availability}</div></Card>
      </Series.Sequence>
      <Series.Sequence durationInFrames={Math.round(4 * fps)} name="lockup">
        <Card last>
          <div style={{ display: 'flex', alignItems: 'center', gap: 22 }}>
            {mark ? <div style={{ width: 60, height: 60 }}>{mark}</div> : null}
            <div style={{ ...line, fontWeight: 600, fontSize: 54, letterSpacing: '-0.02em' }}>{company}</div>
          </div>
        </Card>
      </Series.Sequence>
    </Series>
  );
};
```

**Variants** (the first from a built short; the rest seen in launch films, newest first).
- *Title over the last shot (teasers):* the last shot doesn't stop: every window keeps its own trajectory and only
  fades to black and softens (blur 0 → 10 px) while the name resolves out of blur over it. The tagline goes on its
  own line, smaller and grey. 3-4 s in all. No mark unless the brand needs one. Nothing lifts, settles, tilts
  back or turns upward at the end.

  ```tsx
  // over the running shot; `s` is seconds since the end began, `shot` the last shot, still moving
  const name = interpolate(s, [0.3, 1.3], [0, 1], { ...clamp, easing: Easing.bezier(0.16, 1, 0.3, 1) });
  const tag = interpolate(s, [1.8, 2.4], [0, 1], { ...clamp, easing: Easing.bezier(0.16, 1, 0.3, 1) });
  const fade = interpolate(s, [0, 3.0], [0, 1], { ...clamp, easing: Easing.in(Easing.quad) });
  const out = interpolate(s, [3.4, 4.0], [1, 0], clamp);
  <AbsoluteFill style={{ background: '#000' }}>
    <AbsoluteFill style={{ opacity: 1 - fade, filter: `blur(${fade * 10}px)` }}>{shot}</AbsoluteFill>
    <AbsoluteFill style={{ opacity: out, alignItems: 'center', justifyContent: 'center', textAlign: 'center' }}>
      <div style={{ ...line, fontWeight: 600, opacity: name, filter: `blur(${(1 - name) * 14}px)` }}>{product}</div>
      <div style={{ ...line, fontSize: 40, color: '#8a8f98', marginTop: 14, opacity: tag, filter: `blur(${(1 - tag) * 8}px)` }}>{tagline}</div>
    </AbsoluteFill>
  </AbsoluteFill>
  ```
  The fade is the only thing that changes about the shot: its camera and its windows run on exactly as before.
- *Name → availability → lockup:* the 2025-H2 to 2026 standard.
- *Glyph → glyph + name → availability → lockup:* named features with their own icon; a diagram film can
  collapse its diagram into the glyph first (scale to 0.1 with growing blur, cross to the icon drawn with
  [self-drawing-path](self-drawing-path.md), 1.5 s).
- *Tagline → lockup:* a benefit line ("Experience the …") replaces the name; or a two-line narration tagline.
- *Mono type-on → lockup:* `NAME█` → `AVAILABLE NOW█` ([terminal-title](terminal-title.md)).
- *Wordmark + tagline:* the tagline types onto the wordmark ("Name. At your command."), the rest fades, the mark
  holds alone.
- *Mark build:* the mark alone fades grey → white over 1 s, then the wordmark fades in beside it (translateX -8 →
  0, 0.5 s) while the group re-centres by half the wordmark's width.
- *Brand reset:* a stylised teaser hard-cuts to the clean lockup.
- *Lockup only:* after a hard cut or blur-in, for very short films.

**Pairs with.** [paper-stack](paper-stack.md), [arc-in](arc-in.md), [blur-through](blur-through.md), [title-card](title-card.md), [partner-lockup](partner-lockup.md).

**Seen in.** [Trigger Linear Loops from GitHub @ 0:21-0:30](https://www.youtube.com/watch?v=pFrfBKiMCXQ&t=21s) ·
[Loops in Linear @ 0:27-0:41](https://www.youtube.com/watch?v=_gBF27M7NHI&t=27s) (glyph) ·
[Introducing Linear Releases @ 0:22-0:30](https://www.youtube.com/watch?v=6dIwFoQ0eVg&t=22s) (mono) ·
[Introducing Linear Diffs @ 0:45-0:52](https://www.youtube.com/watch?v=7gZBxBTapDQ&t=45s) (tagline) ·
[Introducing Linear Agent @ 0:46-0:55](https://www.youtube.com/watch?v=mRql2VJ99gM&t=46s) (wordmark + tagline) ·
[Introducing Sub-teams @ 0:59-1:06](https://www.youtube.com/watch?v=nHYpVg3SAPk&t=59s) (mark build) ·
[Announcing Linear Reviews @ 0:21-0:26](https://www.youtube.com/watch?v=4r8YmQ6lfLo&t=21s) (reset) ·
[Coding Sessions on mobile @ 0:18-0:21](https://www.youtube.com/watch?v=QGeI2cI-S-g&t=18s) (lockup only).