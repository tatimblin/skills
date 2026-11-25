import { useEffect, useState } from 'react';
import { cancelRender, continueRender, delayRender, staticFile } from 'remotion';
import { loadTake, type Take } from './capture';

export type UseTakeOptions = {
  /** Load your fonts too (e.g. a loadFonts() built on @remotion/fonts), so no frame renders before them. */
  fonts?: () => Promise<unknown>;
  /** Give up after this many ms (Remotion's delayRender default is 30 s; a long take may need more). */
  timeoutInMilliseconds?: number;
};

/**
 * Load a take before any frame is captured: `src` is a path under public/ (`takes/hello/capture.jsonl.gz`) or a
 * full URL. Returns null until it (and the fonts) have loaded; a failure cancels the render with the reason.
 */
export function useTake(src: string, opts: UseTakeOptions = {}): Take | null {
  const [take, setTake] = useState<Take | null>(null);
  const [handle] = useState(() => delayRender(`loading take ${src}`, { timeoutInMilliseconds: opts.timeoutInMilliseconds ?? 60_000 }));
  const { fonts } = opts;
  useEffect(() => {
    let live = true;
    const url = /^(https?:|\/|blob:|data:)/.test(src) ? src : staticFile(src);
    Promise.all([loadTake(url), fonts ? fonts() : null])
      .then(([t]) => {
        if (!live) return;
        setTake(t);
        continueRender(handle);
      })
      .catch((err: unknown) => cancelRender(err instanceof Error ? err : new Error(String(err))));
    return () => {
      live = false;
    };
  }, [src, fonts, handle]);
  return take;
}
