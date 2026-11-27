#!/usr/bin/env node
/**
 * cut-pack: cut a Mechvibes keyboard sound pack into one press clip and one release clip per key, for key sounds
 * placed exactly in any video.
 *
 * A pack is a config.json and one audio file. Each key's `timing` lists [start_ms, end_ms] segments in that file:
 * the first plays on press, the second (when present) on release. A key recorded as a press only gets a silent
 * release, so every key has both clips.
 *
 * Usage:
 *   node cut-pack.mjs --list                          the packs bundled in the Mechvibes repo (MIT)
 *   node cut-pack.mjs PACK [PACK …] [--out DIR]       fetch bundled packs from Mechvibes at a pinned commit
 *   node cut-pack.mjs --dir FOLDER NAME [--out DIR] [--licence SPDX] [--publishable]
 *                                                     a pack on disk, e.g. a mechvibes.com zip, unpacked
 *   --out DIR       where pack folders go (default public/sfx/keys, for a Remotion project root)
 *   --licence SPDX  the licence of a --dir pack's recording, when you know it (default: config.json's, else 'unknown')
 *   --publishable   you have the right to publish this --dir pack's sound; needs --licence
 *   --help          this text
 *
 * Outputs, in DIR/NAME/: <Code>-down.wav and <Code>-up.wav per key (mono, 48 kHz, W3C KeyboardEvent.code names)
 * and keys.json: { pack, name, author, source, licence, publishable, codes: string[], keys: [{ code, release }],
 * silent: string[], short: string[] }.
 * `publishable` is true for the bundled MIT packs, and for a --dir pack only with --licence and --publishable.
 *
 * Every clip cut is checked. One whose peak is under -60 dBFS is listed in `silent` (as "<Code>-down" or
 * "<Code>-up"), with a warning on stderr: a pack can time a key onto an empty stretch of its audio (matcha's
 * ArrowDown release was an empty 10 ms clip). The silent release made for a press-only key is listed too, without a
 * warning. One shorter than 15 ms that is not silent is listed in `short`, with a warning: it is probably cut off.
 * planClicks (and so KeyClicks and mix-keys.mjs) skips a silent release and plays the fallback key for a code whose
 * press is silent; check a `short` clip by ear.
 *
 * Exit codes: 0 done, 1 a fetch or ffmpeg failed, 2 usage error (unknown pack, bad flags, unsupported pack).
 * Needs node 18+ and ffmpeg on PATH; no npm packages.
 */
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

const REPO = 'hainguyents13/mechvibes';
const COMMIT = 'ff1a4b3077f937fa5fc0fc4bd64f6e7637767660';
const RAW = `https://raw.githubusercontent.com/${REPO}/${COMMIT}/soundpacks/keyboard`;

const args = process.argv.slice(2);
const die = (code, msg) => {
  console.error(`cut-pack: ${msg}`);
  process.exit(code);
};
if (args.includes('--help') || args.includes('-h')) {
  console.log(fs.readFileSync(new URL(import.meta.url), 'utf8').split('*/')[0].replace(/^#!.*\n\/\*\*\n?/, '').replace(/^ \* ?/gm, '').trimEnd());
  process.exit(0);
}
const take = (flag) => {
  const i = args.indexOf(flag);
  if (i === -1) return null;
  const v = args[i + 1];
  args.splice(i, 2);
  return v;
};
const outRoot = take('--out') ?? path.join('public', 'sfx', 'keys');
const licenceFlag = take('--licence');
const publishableFlag = args.includes('--publishable');
if (publishableFlag) args.splice(args.indexOf('--publishable'), 1);

if (args[0] === '--list') {
  const res = await fetch(`https://api.github.com/repos/${REPO}/contents/soundpacks/keyboard?ref=${COMMIT}`).catch((e) => die(1, e.message));
  if (!res.ok) die(1, `GitHub answered ${res.status}`);
  for (const e of await res.json()) if (e.type === 'dir') console.log(e.name);
  process.exit(0);
}

let local = null;
const dirIndex = args.indexOf('--dir');
if (dirIndex !== -1) {
  local = { dir: args[dirIndex + 1], name: args[dirIndex + 2] };
  if (!local.dir || !local.name) die(2, 'usage: cut-pack.mjs --dir FOLDER NAME');
  args.splice(dirIndex, 3);
}
if (publishableFlag && !(local && licenceFlag)) die(2, '--publishable applies to a --dir pack and needs --licence');
const unknown = args.find((a) => a.startsWith('-'));
if (unknown) die(2, `unknown flag ${unknown} (see --help)`);
const packs = local ? [local.name] : args;
if (packs.length === 0) die(2, 'name a pack (see --list), or use --dir FOLDER NAME');
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'keys-'));

const SILENT_PEAK = 0.001; // -60 dBFS
const MIN_MS = 15;
/** Duration (ms) and peak (0-1) of a 16-bit PCM WAV, read directly. */
const level = (file) => {
  const b = fs.readFileSync(file);
  let channels = 1;
  let rate = 48000;
  for (let o = 12; o + 8 <= b.length; ) {
    const id = b.toString('ascii', o, o + 4);
    const size = b.readUInt32LE(o + 4);
    if (id === 'fmt ') {
      channels = b.readUInt16LE(o + 10);
      rate = b.readUInt32LE(o + 12);
    } else if (id === 'data') {
      const end = Math.min(b.length, o + 8 + size);
      let peak = 0;
      for (let i = o + 8; i + 1 < end; i += 2) peak = Math.max(peak, Math.abs(b.readInt16LE(i)));
      return { ms: ((end - o - 8) / 2 / channels / rate) * 1000, peak: peak / 32768 };
    }
    o += 8 + size + (size % 2);
  }
  return { ms: 0, peak: 0 };
};

const ffmpeg = (a) => {
  try {
    execFileSync('ffmpeg', ['-loglevel', 'error', '-y', ...a]);
  } catch (e) {
    die(1, `ffmpeg failed: ${e.message}`);
  }
};

for (const pack of packs) {
  let config;
  let audio;
  if (local) {
    const file = path.join(local.dir, 'config.json');
    if (!fs.existsSync(file)) die(2, `no config.json in ${local.dir}`);
    config = JSON.parse(fs.readFileSync(file, 'utf8'));
    audio = path.join(local.dir, config.audio_file ?? 'audio.ogg');
  } else {
    const res = await fetch(`${RAW}/${pack}/config.json`).catch((e) => die(1, e.message));
    if (res.status === 404) die(2, `${pack}: no such bundled pack (try --list)`);
    if (!res.ok) die(1, `${pack}: GitHub answered ${res.status}`);
    config = await res.json();
    audio = path.join(tmp, `${pack}-${config.audio_file}`);
    fs.writeFileSync(audio, Buffer.from(await (await fetch(`${RAW}/${pack}/${config.audio_file}`)).arrayBuffer()));
  }
  if (config.definition_method === 'multi') die(2, `${pack}: one-file-per-key packs are not supported`);
  const out = path.join(outRoot, pack);
  fs.rmSync(out, { recursive: true, force: true });
  fs.mkdirSync(out, { recursive: true });
  const keys = [];
  const silent = [];
  const short = [];
  for (const [code, def] of Object.entries(config.definitions ?? config.defs ?? {})) {
    const timing = def?.timing;
    if (!Array.isArray(timing) || timing.length === 0 || timing.length > 2) continue;
    timing.forEach(([start, end], i) => {
      const dur = Math.max(0.01, (end - start) / 1000);
      // A 3 ms fade out, so a cut never ends on a click.
      const clip = `${code}-${i === 0 ? 'down' : 'up'}`;
      const file = path.join(out, `${clip}.wav`);
      ffmpeg(['-ss', String(start / 1000), '-t', String(dur), '-i', audio, '-ac', '1', '-ar', '48000', '-c:a', 'pcm_s16le',
        '-af', `afade=t=out:st=${Math.max(0, dur - 0.003)}:d=0.003`, file]);
      const { ms, peak } = level(file);
      if (peak < SILENT_PEAK) {
        silent.push(clip);
        console.warn(`cut-pack: warning: ${pack} ${clip} is silent (${ms.toFixed(0)} ms, timing [${start}, ${end}]): ${i === 0 ? 'the fallback key plays instead' : 'its release is skipped'}`);
      } else if (ms < MIN_MS) {
        short.push(clip);
        console.warn(`cut-pack: warning: ${pack} ${clip} is only ${ms.toFixed(1)} ms long (timing [${start}, ${end}]): check it by ear`);
      }
    });
    if (timing.length === 1) {
      ffmpeg(['-f', 'lavfi', '-i', 'anullsrc=r=48000:cl=mono', '-t', '0.01', '-c:a', 'pcm_s16le', path.join(out, `${code}-up.wav`)]);
      silent.push(`${code}-up`);
    }
    keys.push({ code, release: timing.length === 2 });
  }
  const source = local ? (config.source_url ?? 'local') : `https://github.com/${REPO}/tree/${COMMIT}/soundpacks/keyboard/${pack}`;
  const licence = local ? (licenceFlag ?? config.license ?? config.licence ?? 'unknown') : 'MIT';
  const publishable = local ? Boolean(licenceFlag && publishableFlag) : true;
  const codes = keys.map((k) => k.code);
  fs.writeFileSync(path.join(out, 'keys.json'), JSON.stringify(
    { pack, name: config.name ?? pack, author: config.author ?? null, source, licence, publishable, codes, keys, silent, short }, null, 1));
  const odd = silent.length - keys.filter((k) => !k.release).length;
  console.log(`${pack}: ${keys.length} keys (${keys.filter((k) => k.release).length} with a recorded release${odd ? `, ${odd} silent clip${odd > 1 ? 's' : ''}` : ''}${short.length ? `, ${short.length} short` : ''}) -> ${out}`);
}
fs.rmSync(tmp, { recursive: true, force: true });
