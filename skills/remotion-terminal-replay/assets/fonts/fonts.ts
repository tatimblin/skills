/**
 * Bundled fonts, so a render never depends on what the machine has installed. All SIL Open Font License 1.1, each
 * licence beside its files (OFL-*.txt): keep them with the fonts wherever you copy them.
 *   JetBrains Mono (Regular, Bold, Italic)  the terminal; the unmodified v2.304 webfonts
 *   Noto Sans Symbols 2, Symbols, Math      subsets for the glyphs Claude Code draws that JetBrains Mono lacks
 *                                           (⏺ ⎿ ⏵ ✻ ✢ ✳ ✽ ⧉ …)
 *   Inter (variable, Latin)                 titles, captions and window titles
 * The subsets were cut with `pyftsubset <font> --unicodes=<ranges> --flavor=woff2` (Inter also
 * `--layout-features='*'`):
 *   NotoSansSymbols2  U+2190-21FF,U+2300-23FF,U+25A0-25FF,U+2600-27BF,U+2B00-2BFF
 *   NotoSansSymbols   U+2300-23FF,U+2600-26FF
 *   NotoSansMath      U+2900-2AFF,U+25A0-25FF
 *   Inter             U+0000-00FF,U+2010-205F,U+2190-2193,U+20AC,U+2122,U+2715,U+00D7
 * The .woff2 imports need the bundler's asset handling (Remotion's does) and, for tsc, woff2.d.ts beside this file.
 *
 *   const take = useTake('takes/hello/capture.jsonl.gz', { fonts: loadFonts });
 *   <TerminalScreen … fontFamily={MONO} />
 */
import { loadFont } from '@remotion/fonts';
import monoRegular from './JetBrainsMono-Regular.woff2';
import monoBold from './JetBrainsMono-Bold.woff2';
import monoItalic from './JetBrainsMono-Italic.woff2';
import symbols2 from './NotoSansSymbols2-subset.woff2';
import symbols from './NotoSansSymbols-subset.woff2';
import math from './NotoSansMath-subset.woff2';
import inter from './Inter-var-latin.woff2';

/** The terminal's stack: JetBrains Mono, then the Noto subsets for its missing glyphs. */
export const MONO = "'JetBrains Mono', 'Noto Symbols 2 Subset', 'Noto Symbols Subset', 'Noto Math Subset'";
/** Inter, with Symbols 2 for a glyph in a title (Claude Code's window title starts with ✳). */
export const SANS = "'Inter', 'Noto Symbols 2 Subset'";

let loaded: Promise<unknown> | null = null;

/** Loads every face once. Stable, so pass it straight to useTake's `fonts`, which holds the render until it settles. */
export function loadFonts(): Promise<unknown> {
  loaded ||= Promise.all([
    loadFont({ family: 'JetBrains Mono', url: monoRegular, weight: '400' }),
    loadFont({ family: 'JetBrains Mono', url: monoBold, weight: '700' }),
    loadFont({ family: 'JetBrains Mono', url: monoItalic, weight: '400', style: 'italic' }),
    loadFont({ family: 'Noto Symbols 2 Subset', url: symbols2 }),
    loadFont({ family: 'Noto Symbols Subset', url: symbols }),
    loadFont({ family: 'Noto Math Subset', url: math }),
    loadFont({ family: 'Inter', url: inter, weight: '100 900' }),
  ]);
  return loaded;
}
