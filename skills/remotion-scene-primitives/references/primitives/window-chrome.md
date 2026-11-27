# Window chrome (desktop, browser, phone)

![Window chrome: start, middle, end](img/window-chrome.webp)

*Guide.* Grey: browser chrome (graphite lights, address field). Blue: the page. Red: the glass sheen sweeping across as the window pushes in.

Devices & integrations · kit: `assets/WindowChrome.tsx`, `assets/BrowserChrome.tsx`, `assets/PhoneFrame.tsx`

**Contents.** Looks like · Use when · macOS 26+ default look · Parameters · Code (`MacWindow`, the kit's frames,
sizing a terminal) · Variations (incl. *Crop to the action*) · Pairs with · Seen in · The edge · Content to the
edge · Sharp glass edges

**Looks like.** The frame that says where the product runs, built from real point sizes so it survives a macro
close-up: every part is its real size times one factor. Three frames, one per kind of product:
- *Browser* (a website, a web app): a 38 pt toolbar with traffic lights, back and forward chevrons and a centred
  address field holding your real URL, over the page.
- *Desktop window* (a desktop app, a terminal): a 28 pt title bar, 12 pt traffic lights 8 pt apart each with a
  slightly darker rim, a 13 pt medium title (a document name; for Terminal.app "folder — process — cols×rows" with
  the blue folder proxy icon), a 10 pt corner radius, and a double hairline (light inside, dark outside) that
  separates a dark window from a dark ground.
- *Phone* (a mobile app): a 390 × 844 pt screen with a 55 pt radius, a thin dark bezel, a hairline rim and the
  camera island. Usually cropped to a corner on a tilted plane ([phone-macro](phone-macro.md)).

All three are slabs with a visible edge when tilted (see the thickness note in [tilted-plane](tilted-plane.md)).
The 2026 films mostly show no chrome at all; use a frame when the viewer must see that this is a website, a desktop
app, a phone or another company's app.

**Use when.** Saying "this is a website / a desktop app / a CLI / a phone app"; "inside another app" stories; the
push-in / pull-out bookends.


**macOS 26+ (Liquid Glass) is the default look** (`look: 'tahoe'`), measured from a live Terminal window: the title
bar is part of the window, one surface with the content and no divider line; the title sits on the left, about 19 pt
after the last light, not centred; the bar is 32 pt; the lights are 12 pt, 8 pt apart, flat colour with only a faint
darker rim (no gloss); title-bar-only windows have 14 pt corners (windows with a toolbar are
rounder still). Show a program's own title where it sets one (Claude Code's is "✳ Claude Code"). `look: 'sequoia'`
draws macOS 14-15: a separate grey 28 pt bar with a hairline, a centred title, 12 pt flat lights, 10 pt corners. Match
the macOS your audience runs; a Sequoia window in a 2026 film reads as old.

| Parameter | Default | Range and notes |
|---|---|---|
| pt (points → px) | 1.8 | one factor for every part |
| desktop bar / lights / title / radius | 28 / 12 / 13 / 10 pt | lights 8 pt apart, 9 pt from the edge |
| browser toolbar / address field | 38 / 24 pt | field ≤ 50% of the width, centred, 7 pt radius |
| phone screen / radius / bezel | 390 × 844 / 55 / 10 pt | a current 6.1-inch phone |
| dark bar / content | `#2d2d2f` / `#1c1c1e` | neutral greys, not the app's own palette |
| thickness | `'md'`, 8 px (`depth`: `'sm'` 5, `'lg'` 14, or px) | 0 for flat; shows only when tilted |
| graphite | off | all-grey lights, for a frame that should carry no hue |
| shine | one 115° sweep at 13% white | 0.8 s, as the window lands |

```tsx
import React from 'react';

/** Dark macOS window chrome; `pt` scales every part together. */
export const MacWindow: React.FC<{ width: number; height: number; title: string; pt?: number; children: React.ReactNode }> = ({
  width, height, title, pt = 1.8, children,
}) => {
  const light = 12 * pt;
  return (
    <div
      style={{
        width, height, position: 'relative', overflow: 'hidden', background: '#1c1c1e', borderRadius: 10 * pt,
        boxShadow: `0 0 0 ${0.5 * pt}px rgba(0,0,0,0.7), inset 0 0 0 ${0.5 * pt}px rgba(255,255,255,0.16)`,
      }}
    >
      <div style={{ height: 28 * pt, background: '#2d2d2f', boxShadow: `inset 0 -${0.5 * pt}px 0 rgba(0,0,0,0.55)`, position: 'relative', display: 'flex', alignItems: 'center' }}>
        <div style={{ display: 'flex', gap: 8 * pt, marginLeft: 9 * pt }}>
          {[['#ff5f57', '#e0443e'], ['#febc2e', '#dea123'], ['#28c840', '#1aab29']].map(([fill, rim]) => (
            <div key={fill} style={{ width: light, height: light, borderRadius: light, background: fill, boxShadow: `inset 0 0 0 ${0.5 * pt}px ${rim}` }} />
          ))}
        </div>
        <div style={{ position: 'absolute', inset: 0, display: 'flex', alignItems: 'center', justifyContent: 'center', fontFamily: "'Inter', sans-serif", fontSize: 13 * pt, fontWeight: 500, letterSpacing: '-0.005em', color: 'rgba(255,255,255,0.78)' }}>
          {title}
        </div>
      </div>
      <div style={{ padding: `${6 * pt}px ${8 * pt}px` }}>{children}</div>
    </div>
  );
};
```

The browser and phone frames are the same idea; use the kit versions (copied beside this file's component):

```tsx
import React from 'react';
import { BrowserChrome } from './BrowserChrome';
import { PhoneFrame } from './PhoneFrame';
import { WindowChrome } from './WindowChrome';

export const Frames: React.FC<{ page: React.ReactNode; screen: React.ReactNode; terminal: React.ReactNode }> = ({ page, screen, terminal }) => (
  <>
    <BrowserChrome width={1400} height={860} url="yourproduct.com/feature">{page}</BrowserChrome>
    <PhoneFrame pt={1.4}>{screen}</PhoneFrame>
    <WindowChrome width={900} height={420} title="app — zsh — 80×24">{terminal}</WindowChrome>
  </>
);
```

The kit's `WindowChrome` adds the light theme, the Terminal.app folder proxy icon, graphite lights, the shine
sweep and the slab; `BrowserChrome` has the same options. Size a terminal window from its content:
`width = cols × cell + 2 × 8 × pt`, `height = rows × line + 28 × pt + 2 × 6 × pt`.

**Variations.**
- *Window on black with a light streak:* the window small and offset on black with
  `linear-gradient(35deg, transparent 40%, rgba(255,255,255,.08) 50%, transparent 60%)` behind it; push 0.6 →
  1.0 in 1.5 s ease-out at the start, pull to 0.75 with rotateY 5-10° and fade at the end
  ([push-pull](push-pull.md)).
- *Lying flat:* the window on a [tilted plane](tilted-plane.md) at about 55° tilt and -30° turn, camera close,
  with a [focus band](depth-of-field.md): the slab edge reads along the near side.
- *Crop to the action (vertical formats):* an `overflow: hidden` viewport over the screen, the chrome sized to the
  crop: `width = cols × cell + 2 × 8 × pt`, `height = rows × line + bar + 2 × 6 × pt` for the cropped `rows` and
  `cols`, the content offset by `-top × line`. Lines start at column 0, so crop columns from the right. Give stacked
  windows the same crop. A crop, never a rewrap: the text stays exactly where the program put it. In 9:16 aim for
  a page, about 1:1.2 to 1:1.6; a 120-column window shrunk to fit the width reads as a strip of tiny text.

  ```tsx
  type Crop = { top: number; rows: number; cols: number };
  const cropW = (c: Crop) => c.cols * cell + 2 * 8 * pt;
  const cropH = (c: Crop) => c.rows * line + bar + 2 * 6 * pt; // bar: the title bar's height in px
  <WindowChrome width={cropW(c)} height={cropH(c)} surface={bg}>
    <div style={{ position: 'relative', width: c.cols * cell, height: c.rows * line, overflow: 'hidden' }}>
      <div style={{ position: 'absolute', left: 0, top: -c.top * line }}>{screen}</div>
    </div>
  </WindowChrome>
  ```
- *No chrome:* crop inside the content and let the UI fill the frame; the 2026 default once the viewer knows where
  they are.
- *Glow behind:* a blurred radial of the product's accent at `translateZ(-60px)` behind the window, swelling as
  the logo lands (a 2025-style short; the 2026 films keep the ground black).

**Pairs with.** [tilted-plane](tilted-plane.md), [push-pull](push-pull.md), [phone-macro](phone-macro.md),
[terminal-reveal](terminal-reveal.md).

**Seen in.** [Linear for Microsoft Teams @ 0:00-0:01](https://www.youtube.com/watch?v=dailmhIBBUI&t=0s), [0:13-0:14](https://www.youtube.com/watch?v=dailmhIBBUI&t=13s) ·
[Linear MCP for product management @ 0:00](https://www.youtube.com/watch?v=4E3vqKK4nm0&t=0s), [0:34-0:41](https://www.youtube.com/watch?v=4E3vqKK4nm0&t=34s) ·
[Deeplink to AI coding tools @ 0:03-0:08](https://www.youtube.com/watch?v=Cz52m0vRggk&t=3s) (a terminal window pops over) ·
[Introducing Linear Agent @ 0:00-0:03](https://www.youtube.com/watch?v=mRql2VJ99gM&t=0s) (window corner).

**The edge.** A dark window's edge is a faint light line along the top only, plus a dark hairline outside. Don't
draw a light ring all the way round: under a close camera it reads as a grey frame.

**Content to the edge.** A terminal (or any app with its own background) fills the whole window, title bar included.
Pass its background as `surface`; otherwise its fill sits as a darker panel inside a lighter frame. Keep the slab's
lit rim bright: it is what makes the edge read as sharp when the window is tilted.

**Sharp glass edges.** Three things make a tilted edge read as crisp glass rather than a soft blur: a hairline
ring on the face that catches the light at one corner and fades along both edges away from it (never even all
round), a bright rim on the slab's first slices, and a lit last slice so the silhouette ends on a contour. Keep
depth-of-field blur light (about 5 px) so the near edge isn't lost.
