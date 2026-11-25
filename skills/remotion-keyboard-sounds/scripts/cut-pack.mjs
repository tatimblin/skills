#!/usr/bin/env node
/**
 * Cut a Mechvibes keyboard sound pack into one press clip and one release clip per key, for frame-exact key
 * sounds in a video: <out>/<pack>/<KeyCode>-down.wav and <KeyCode>-up.wav (mono, 48 kHz), plus keys.json.
 *
 * A pack is a config.json and one audio file. Each key's `timing` lists [start_ms, end_ms] segments in that file:
 * the first plays on press, the second (when present) on release. A key recorded as a press only gets a silent
 * release, so every key has both clips. Needs node 18+ and ffmpeg on PATH.
 *
 *   node cut-pack.mjs --list                          the packs bundled in the Mechvibes repo (MIT)
 *   node cut-pack.mjs PACK [PACK …] [--out DIR]       fetch bundled packs from Mechvibes at a pinned commit
 *   node cut-pack.mjs --dir FOLDER NAME [--out DIR]   a pack already on disk, e.g. a mechvibes.com zip, unpacked
 *
 * --out defaults to public/sfx/keys (run it from the Remotion project root).
 */
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

const REPO = 'hainguyents13/mechvibes';
const COMMIT = 'ff1a4b3077f937fa5fc0fc4bd64f6e7637767660';
const RAW = `https://raw.githubusercontent.com/${REPO}/${COMMIT}/soundpacks/keyboard`;

const args = process.argv.slice(2);
const take = (flag) => {
  const i = args.indexOf(flag);
  if (i === -1) return null;
  const v = args[i + 1];
  args.splice(i, 2);
  return v;
};
const outRoot = take('--out') ?? path.join('public', 'sfx', 'keys');

if (args[0] === '--list') {
  const res = await fetch(`https://api.github.com/repos/${REPO}/contents/soundpacks/keyboard?ref=${COMMIT}`);
  for (const e of await res.json()) if (e.type === 'dir') console.log(e.name);
  process.exit(0);
}

let local = null;
const dirIndex = args.indexOf('--dir');
if (dirIndex !== -1) {
  local = { dir: args[dirIndex + 1], name: args[dirIndex + 2] };
  if (!local.dir || !local.name) throw new Error('usage: cut-pack.mjs --dir FOLDER NAME');
}
const packs = local ? [local.name] : args;
if (packs.length === 0) throw new Error('name a pack (see --list), or use --dir FOLDER NAME');
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'keys-'));

const ffmpeg = (a) => execFileSync('ffmpeg', ['-loglevel', 'error', '-y', ...a]);

for (const pack of packs) {
  let config;
  let audio;
  if (local) {
    config = JSON.parse(fs.readFileSync(path.join(local.dir, 'config.json'), 'utf8'));
    audio = path.join(local.dir, config.audio_file ?? 'audio.ogg');
  } else {
    const res = await fetch(`${RAW}/${pack}/config.json`);
    if (!res.ok) throw new Error(`${pack}: no such bundled pack (try --list)`);
    config = await res.json();
    audio = path.join(tmp, `${pack}-${config.audio_file}`);
    fs.writeFileSync(audio, Buffer.from(await (await fetch(`${RAW}/${pack}/${config.audio_file}`)).arrayBuffer()));
  }
  if (config.definition_method === 'multi') throw new Error(`${pack}: one-file-per-key packs are not supported`);
  const out = path.join(outRoot, pack);
  fs.rmSync(out, { recursive: true, force: true });
  fs.mkdirSync(out, { recursive: true });
  const keys = [];
  for (const [code, def] of Object.entries(config.definitions ?? config.defs ?? {})) {
    const timing = def?.timing;
    if (!Array.isArray(timing) || timing.length === 0 || timing.length > 2) continue;
    timing.forEach(([start, end], i) => {
      const dur = Math.max(0.01, (end - start) / 1000);
      // A 3 ms fade out, so a cut never ends on a click.
      ffmpeg(['-ss', String(start / 1000), '-t', String(dur), '-i', audio, '-ac', '1', '-ar', '48000',
        '-af', `afade=t=out:st=${Math.max(0, dur - 0.003)}:d=0.003`, path.join(out, `${code}-${i === 0 ? 'down' : 'up'}.wav`)]);
    });
    if (timing.length === 1)
      ffmpeg(['-f', 'lavfi', '-i', 'anullsrc=r=48000:cl=mono', '-t', '0.01', path.join(out, `${code}-up.wav`)]);
    keys.push({ code, release: timing.length === 2 });
  }
  const source = local ? (config.source_url ?? 'local') : `https://github.com/${REPO}/tree/${COMMIT}/soundpacks/keyboard/${pack}`;
  fs.writeFileSync(path.join(out, 'keys.json'),
    JSON.stringify({ pack, name: config.name ?? pack, author: config.author ?? null, source, keys }, null, 1));
  console.log(`${pack}: ${keys.length} keys (${keys.filter((k) => k.release).length} with a recorded release) -> ${out}`);
}
fs.rmSync(tmp, { recursive: true, force: true });
