#!/usr/bin/env node
/**
 * check-vendored: the skills are installed one at a time, so code two of them need is copied, not imported. This
 * fails (exit 1) when a copy drifts from its canonical source, or when the KeyStroke contract that
 * remotion-terminal-replay emits and keyboard-sounds consumes stops matching, or when remotion-terminal-replay's
 * scripts/rhythm.mjs is not what scripts/sync-vendored.mjs would generate from keyboard-sounds/assets/rhythm.ts.
 * To fix drift in a copy, run `node scripts/sync-vendored.mjs` (it rewrites both rhythm copies).
 *
 *   node scripts/check-vendored.mjs        from the repo root; exit 0 = in step, 1 = drift, 2 = a file is missing
 */
import { existsSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { RHYTHM_MJS, RHYTHM_TS, rhythmMjs } from './sync-vendored.mjs';

if (process.argv.includes('--help')) {
  console.log(readFileSync(fileURLToPath(import.meta.url), 'utf8').split('*/')[0]);
  process.exit(0);
}

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const S = (p) => path.join(ROOT, 'skills', p);

/** Identical copies: [canonical, copy]. The copy's first line may be a "Vendored from" header; it is ignored. */
const COPIES = [['keyboard-sounds/assets/rhythm.ts', 'remotion-terminal-replay/assets/rhythm.ts']];

/** Blocks between `// <Name>` and `// </Name>` marker lines that must match across files. */
const BLOCKS = [['KeyStroke', 'keyboard-sounds/assets/keycodes.ts', 'remotion-terminal-replay/assets/keystrokes.ts']];

const read = (p) => {
  if (!existsSync(S(p))) {
    console.error(`missing: skills/${p}`);
    process.exit(2);
  }
  return readFileSync(S(p), 'utf8');
};
const body = (text) => text.replace(/^\/\/ Vendored from [^\n]*\n/, '').replace(/\r\n/g, '\n');
const block = (text, name, file) => {
  const m = text.match(new RegExp(`^[ \\t]*// <${name}>\\n([\\s\\S]*?)^[ \\t]*// </${name}>`, 'm'));
  if (!m) {
    console.error(`skills/${file}: no // <${name}> … // </${name}> block`);
    process.exit(2);
  }
  return m[1].trim();
};

let bad = 0;
for (const [src, copy] of COPIES) {
  if (body(read(src)) !== body(read(copy))) {
    console.error(`drift: skills/${copy} differs from skills/${src} (run node scripts/sync-vendored.mjs)`);
    bad++;
  } else console.log(`ok    skills/${copy}`);
}
for (const [name, a, b] of BLOCKS) {
  if (block(read(a), name, a) !== block(read(b), name, b)) {
    console.error(`drift: the ${name} block in skills/${b} differs from skills/${a}`);
    bad++;
  } else console.log(`ok    ${name} contract`);
}
let generated;
try {
  generated = rhythmMjs(read(RHYTHM_TS), read(RHYTHM_MJS));
} catch (e) {
  console.error(e.message);
  process.exit(2);
}
if (generated !== read(RHYTHM_MJS)) {
  console.error(`drift: skills/${RHYTHM_MJS} is not what scripts/sync-vendored.mjs generates from skills/${RHYTHM_TS} (run it)`);
  bad++;
} else console.log(`ok    skills/${RHYTHM_MJS} (generated)`);
process.exit(bad ? 1 : 0);
