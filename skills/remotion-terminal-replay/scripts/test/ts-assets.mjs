/**
 * Load the skill's pure assets (rhythm.ts, capture.ts, edl.ts, ansi.ts, keystrokes.ts) in node tests: they import
 * each other without extensions, as a Remotion bundler expects, so this hook adds ".ts". Needs node 22.18+ or 23.6+
 * (type stripping on by default).
 */
import module from 'node:module';

const hook = (specifier, context, next) => {
  try {
    return next(specifier, context);
  } catch (e) {
    if (specifier.startsWith('.') && !/\.[cm]?[jt]sx?$/.test(specifier)) return next(specifier + '.ts', context);
    throw e;
  }
};
module.registerHooks({ resolve: hook });

export const asset = (name) => import(new URL(`../../assets/${name}`, import.meta.url).href);
