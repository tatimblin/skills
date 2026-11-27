/**
 * Lets plain node import this skill's TypeScript assets (plan.ts, typing.ts, rhythm.ts, keycodes.ts). They import
 * each other without extensions, as a bundler expects, so this resolve hook retries a bare relative specifier with
 * ".ts". Needs node 22.18+ or 23.6+ (type stripping on by default, and module.registerHooks).
 */
import module from 'node:module';

if (typeof module.registerHooks !== 'function') {
  console.error(`keyboard-sounds: node ${process.versions.node} cannot load the TypeScript assets; use node 22.18+`);
  process.exit(2);
}
module.registerHooks({
  resolve(specifier, context, next) {
    try {
      return next(specifier, context);
    } catch (e) {
      if (specifier.startsWith('.') && !/\.[cm]?[jt]sx?$/.test(specifier)) return next(specifier + '.ts', context);
      throw e;
    }
  },
});

/** Import assets/<name> (e.g. 'plan.ts'). */
export const asset = (name) => import(new URL(`../assets/${name}`, import.meta.url).href);
