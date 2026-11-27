#!/usr/bin/env node
/**
 * check-skills: validates every skills/<dir>/SKILL.md frontmatter against the Agent Skills spec
 * (https://agentskills.io/specification), and checks that a skill's .claude-plugin/plugin.json agrees with it.
 *
 *   - `name`: required, matches the directory, lowercase letters, digits and single hyphens, at most 64 chars
 *   - `description`: required, non-empty, at most 1024 chars
 *   - `compatibility`: optional, at most 500 chars
 *   - plugin.json (when present): same `name`; a different `description` is a warning, not a failure (a
 *     marketplace listing may carry a shorter one)
 *
 *   node scripts/check-skills.mjs        from the repo root; exit 0 = valid, 1 = a problem was found
 */
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

if (process.argv.includes('--help')) {
  console.log(readFileSync(fileURLToPath(import.meta.url), 'utf8').split('*/')[0]);
  process.exit(0);
}

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const SKILLS = path.join(ROOT, 'skills');

/** The frontmatter's top-level `key: value` pairs. Values are single-line, optionally quoted. */
function frontmatter(text) {
  const m = text.match(/^---\r?\n([\s\S]*?)\r?\n---/);
  if (!m) return null;
  const out = {};
  for (const line of m[1].split(/\r?\n/)) {
    const kv = line.match(/^([a-z][\w-]*):\s*(.*)$/);
    if (!kv) continue;
    let v = kv[2].trim();
    if ((v.startsWith('"') && v.endsWith('"')) || (v.startsWith("'") && v.endsWith("'"))) v = v.slice(1, -1);
    out[kv[1]] = v;
  }
  return out;
}

let bad = 0;
const fail = (dir, msg) => {
  console.error(`skills/${dir}: ${msg}`);
  bad++;
};

for (const dir of readdirSync(SKILLS, { withFileTypes: true }).filter((d) => d.isDirectory()).map((d) => d.name).sort()) {
  const file = path.join(SKILLS, dir, 'SKILL.md');
  if (!existsSync(file)) continue;
  const fm = frontmatter(readFileSync(file, 'utf8'));
  if (!fm) {
    fail(dir, 'SKILL.md has no --- frontmatter --- block');
    continue;
  }
  const before = bad;
  if (!fm.name) fail(dir, 'no `name`');
  else {
    if (fm.name !== dir) fail(dir, `name "${fm.name}" does not match the directory`);
    if (fm.name.length > 64 || !/^[a-z0-9]+(-[a-z0-9]+)*$/.test(fm.name)) fail(dir, `name "${fm.name}" is not lowercase-hyphenated or is over 64 chars`);
  }
  if (!fm.description) fail(dir, 'no `description`');
  else if (fm.description.length > 1024) fail(dir, `description is ${fm.description.length} chars (max 1024)`);
  if (fm.compatibility && fm.compatibility.length > 500) fail(dir, `compatibility is ${fm.compatibility.length} chars (max 500)`);

  const pj = path.join(SKILLS, dir, '.claude-plugin', 'plugin.json');
  if (existsSync(pj)) {
    const plugin = JSON.parse(readFileSync(pj, 'utf8'));
    if (plugin.name !== fm.name) fail(dir, `plugin.json name "${plugin.name}" differs from SKILL.md`);
    if (fm.description && plugin.description !== fm.description) console.warn(`warn  skills/${dir}: plugin.json description differs from SKILL.md`);
  }
  if (bad === before) console.log(`ok    skills/${dir}`);
}
process.exit(bad ? 1 : 0);
