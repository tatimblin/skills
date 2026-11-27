#!/usr/bin/env node
/**
 * sync-vendored: rewrites the vendored copies from their canonical sources, so a change to the typing model is made
 * once. scripts/check-vendored.mjs verifies the result (and imports `rhythmMjs` from here to do it).
 *
 *   node scripts/sync-vendored.mjs           from the repo root; writes the copies, prints what changed
 *   node scripts/sync-vendored.mjs --check   writes nothing; exit 1 if a copy would change
 *
 * What it writes, from skills/keyboard-sounds/assets/rhythm.ts (the canonical model):
 * - skills/remotion-terminal-replay/assets/rhythm.ts: a plain copy under the "// Vendored from" header line.
 * - skills/remotion-terminal-replay/scripts/rhythm.mjs: the same model as plain JS for the recorder. The file is
 *   kept in three parts: its own header (the "// Vendored from" line and the JS doc comment, up to the first
 *   line that is " *\/"), the model (rhythm.ts minus its doc comment header, with the types stripped by node's
 *   module.stripTypeScriptTypes and the spaces they leave tidied), and the CLI block (from the
 *   "// ---- CLI" line to the end). Header and CLI block are taken from the current rhythm.mjs, so edit them
 *   there; the model in between is generated, so edit rhythm.ts instead.
 *
 * Needs node 22.13+ or 23.2+ (module.stripTypeScriptTypes). Exit codes: 0 in step (or written), 1 would change
 * (--check), 2 a file or marker is missing.
 */
import module from 'node:module';
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const S = (p) => path.join(ROOT, 'skills', p);

export const RHYTHM_TS = 'keyboard-sounds/assets/rhythm.ts';
export const RHYTHM_COPY = 'remotion-terminal-replay/assets/rhythm.ts';
export const RHYTHM_MJS = 'remotion-terminal-replay/scripts/rhythm.mjs';
const HEADER = '// Vendored from keyboard-sounds/assets/rhythm.ts: do not edit here; scripts/check-vendored.mjs at the repo root keeps them identical.\n';
const CLI = '// ---- CLI';

/** The TS copy: the canonical source under the copy's existing "// Vendored from" line (or the default one). */
export function rhythmCopy(ts, current = '') {
  const header = /^\/\/ Vendored from [^\n]*\n/.exec(current)?.[0] ?? HEADER;
  return header + ts.replace(/^\/\/ Vendored from [^\n]*\n/, '');
}

/** Types stripped, and the whitespace the stripped annotations leave behind tidied, outside string literals. */
export function stripTypes(ts) {
  if (typeof module.stripTypeScriptTypes !== 'function') throw new Error('needs node 22.13+ or 23.2+ (module.stripTypeScriptTypes)');
  const body = ts.replace(/^\/\/ Vendored from [^\n]*\n/, '').replace(/^\/\*\*[\s\S]*?\*\/\n/, ''); // drop the TS file header
  const warn = process.emitWarning;
  process.emitWarning = (w, ...rest) => (String(w).includes('stripTypeScriptTypes') ? undefined : warn.call(process, w, ...rest));
  let js;
  try {
    js = module.stripTypeScriptTypes(body, { mode: 'strip' });
  } finally {
    process.emitWarning = warn;
  }
  js = js
    .split('\n')
    .map((l) => {
      if (!/[!-~]/.test(l)) return '';
      const ind = /^ */.exec(l)[0];
      const rest = l.slice(ind.length);
      // collapse runs of spaces left by stripped annotations, outside string literals and comments
      let out = '';
      let q = null;
      for (let i = 0; i < rest.length; i++) {
        const c = rest[i];
        if (q) {
          out += c;
          if (c === '\\') out += rest[++i] ?? '';
          else if (c === q) q = null;
          continue;
        }
        if (c === "'" || c === '"' || c === '`') {
          q = c;
          out += c;
          continue;
        }
        if (c === '/' && rest[i + 1] === '/') {
          out += rest.slice(i);
          break;
        }
        if (c === ' ' && out.endsWith(' ')) continue;
        out += c;
      }
      out = out.replace(/ +([),;\]])/g, '$1').replace(/\( +/g, '(').replace(/ +$/, '').replace(/(\S) \{$/, '$1 {');
      return out ? ind + out : '';
    })
    .join('\n');
  js = js.replace(/^\/\*\*[^\n]*\*\/\n(?=\n)/gm, ''); // doc comments of stripped types
  return js.replace(/\n{3,}/g, '\n\n').replace(/^\n+/, '');
}

/** rhythm.mjs regenerated: `current`'s header and CLI block around the model stripped from `ts`. */
export function rhythmMjs(ts, current) {
  const end = current.indexOf('\n */\n');
  const cli = current.indexOf(`\n${CLI}`);
  if (end === -1 || cli === -1 || cli < end) throw new Error(`skills/${RHYTHM_MJS}: needs a header doc comment and a "${CLI}" line after it`);
  const header = current.slice(0, end + 5);
  return `${header}\n${stripTypes(ts).replace(/\n+$/, '')}\n\n${current.slice(cli + 1)}`;
}

const isMain = process.argv[1] && import.meta.url === new URL(`file://${path.resolve(process.argv[1])}`).href;
if (isMain) {
  if (process.argv.includes('--help')) {
    console.log(readFileSync(fileURLToPath(import.meta.url), 'utf8').split('\n */')[0]);
    process.exit(0);
  }
  const check = process.argv.includes('--check');
  for (const p of [RHYTHM_TS, RHYTHM_COPY, RHYTHM_MJS])
    if (!existsSync(S(p))) {
      console.error(`missing: skills/${p}`);
      process.exit(2);
    }
  const ts = readFileSync(S(RHYTHM_TS), 'utf8');
  let changed = 0;
  for (const [p, make] of [
    [RHYTHM_COPY, (cur) => rhythmCopy(ts, cur)],
    [RHYTHM_MJS, (cur) => rhythmMjs(ts, cur)],
  ]) {
    const cur = readFileSync(S(p), 'utf8');
    let next;
    try {
      next = make(cur);
    } catch (e) {
      console.error(e.message);
      process.exit(2);
    }
    if (next === cur) console.log(`same  skills/${p}`);
    else {
      changed++;
      if (check) console.error(`stale skills/${p}`);
      else {
        writeFileSync(S(p), next);
        console.log(`wrote skills/${p}`);
      }
    }
  }
  process.exit(check && changed ? 1 : 0);
}
