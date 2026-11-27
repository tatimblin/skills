import React from 'react';
import { Audio } from '@remotion/media';
import { Sequence, staticFile, useVideoConfig } from 'remotion';
import type { KeyStroke } from './keycodes';
import { planClicks } from './plan';

export type KeyClicksProps = {
  /** The key strokes, with `frame` (this composition's fps) or `t` in seconds: from typedStrokes(), a recording, or your own. */
  strokes: KeyStroke[];
  /** The folder cut-pack.mjs wrote, under public/: e.g. 'sfx/keys/topre-purple-hybrid-pbt'. */
  pack: string;
  /** The codes the pack has (its keys.json `codes`). Without it every code is assumed to exist and only 'Unidentified' falls back. */
  codes?: string[];
  /** The clips the pack has found silent (its keys.json `silent`): a silent release is skipped, a silent press plays `fallback`. */
  silent?: string[];
  /** Mix level of the presses, 0–1 (default 0.7). */
  volume?: number;
  /** Loudness variance per press: levels fall in [1 − spread, 1] of `volume` (default 0.2). Space and Enter play at full level. */
  spread?: number;
  /** Press-to-release ms, [min, max], for strokes without their own `hold` (default: the measured dwell model). */
  hold?: [number, number];
  seed?: string;
  /** The code played for a code the pack lacks, or for 'Unidentified' (default 'KeyJ'). */
  fallback?: string;
};

/**
 * The Remotion adapter of planClicks(): each planned press and release is an `<Audio>` in its own `<Sequence>`,
 * starting on the frame nearest its time, and Remotion mixes them at render. All timing and level logic is in plan.ts.
 *
 * Sound starts on whole frames: at 30 fps every click is quantised to a 33 ms grid, which flattens the rhythm's
 * intervals onto 67/100/133 ms. Render at 60 fps (17 ms), or mix the keys at ms precision from each stroke's `t`
 * with scripts/mix-keys.mjs and lay that track in. A fractional `from` does not help: Remotion 4 accepts it, but
 * @remotion/media extracts audio per whole output frame from the media time at that frame, so the part of the clip
 * before the next whole frame (its attack) is dropped rather than delayed.
 */
export const KeyClicks: React.FC<KeyClicksProps> = ({ strokes, pack, codes, silent, volume, spread, hold, seed, fallback }) => {
  const { fps } = useVideoConfig();
  const clicks = planClicks(strokes, { codes: codes ?? null, silent }, { fps, volume, spread, hold, seed, fallback });
  return (
    <>
      {clicks.map((c, i) => (
        <Sequence key={i} from={Math.round(c.t * fps)} durationInFrames={Math.ceil(fps / 3)} name={`${c.code} ${c.edge}`} layout="none">
          <Audio src={staticFile(`${pack}/${c.file}`)} volume={c.gain} />
        </Sequence>
      ))}
    </>
  );
};
