#!/usr/bin/env node
/**
 * Find an ambient bed for a film: download free ambience packs, rank every track by how steady and how dark it is,
 * and put the pick into the video project, loudness-matched and ready for <AmbientBed>.
 *
 *   node fetch-ambient.mjs --list                         the known free packs, their sizes and terms
 *   node fetch-ambient.mjs --help                         this text
 *   node fetch-ambient.mjs fetch PACK [--cache DIR]       download + unzip a pack (skips one already fetched)
 *   node fetch-ambient.mjs rank [--cache DIR] [--dir DIR] [--top N] [--seconds S]
 *                                                         score every audio file under the cache (or any folder)
 *   node fetch-ambient.mjs pick FILE [--out PATH] [--lufs L] [--seconds S]
 *                                                         encode the pick to the project, at L LUFS (default -22)
 *
 * --cache defaults to .ambient-cache in the current directory: keep it out of git (the packs' terms forbid
 * redistributing the files). --out defaults to public/sfx/ambient/<file name>.mp3, run from the Remotion project root.
 * Needs node 18+, ffmpeg and unzip on PATH.
 *
 * Ranking: each file's first --seconds (default 30) is measured for integrated loudness, loudness range (LRA: how
 * much it swells) and spectral centroid (brightness, Hz). A bed should be steady (LRA under ~7 LU) and dark (centroid
 * ~100-800 Hz); the score sorts steady-and-dark first. Long "_LOOP" stems loop seamlessly; prefer them.
 */
import { execFileSync, spawnSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { Readable } from 'node:stream';
import { pipeline } from 'node:stream/promises';

const TERMS =
  'PremiumBeat free packs: free to use in any personal or commercial project; reselling or redistributing the files is ' +
  'forbidden. Use them in your video; never commit them to a public repo.';
const S3 = 'https://pbblogassets.s3.amazonaws.com/uploads';
const PACKS = {
  'ambient-15': { url: `${S3}/2016/09/15-Free-Ambient-Sound-Effects.zip`, size: '28 MB', about: '15 ambiences: drones (Windy Desert, Rumble, Electric Hum), rooms, weather, traffic' },
  'cinematic-beach-sunrise': { url: `${S3}/freebies/PB-free-cinematic-sounds-beach-sunrise.zip`, size: '1.0 GB', about: 'cinematic atmospheres: full mix + stems + LOOPS' },
  'cinematic-endless': { url: `${S3}/freebies/PB-free-cinematic-sounds-endless.zip`, size: '1.0 GB', about: 'cinematic atmospheres: full mix + stems + LOOPS (incl. a sub drone)' },
  'cinematic-future-rain': { url: `${S3}/freebies/PB-free-cinematic-sounds-future-rain.zip`, size: '1.2 GB', about: 'cinematic atmospheres: full mix + stems + LOOPS' },
  'cinematic-serial': { url: `${S3}/freebies/PB-free-cinematic-sounds-serial.zip`, size: '0.9 GB', about: 'cinematic atmospheres: full mix + stems + LOOPS (dark pads)' },
  'cinematic-stitches': { url: `${S3}/freebies/PB-free-cinematic-sounds-stitches.zip`, size: '0.9 GB', about: 'cinematic atmospheres: full mix + stems + LOOPS' },
};
const AUDIO = /\.(wav|mp3|aiff?|flac|ogg|m4a)$/i;

const args = process.argv.slice(2);
if (args.includes('--help') || args.includes('-h')) {
  console.log(fs.readFileSync(new URL(import.meta.url), 'utf8').split('*/')[0].replace(/^#!.*\n\/\*\*\n?/, '').replace(/^ \* ?/gm, '').trimEnd());
  process.exit(0);
}
const opt = (flag, fallback) => {
  const i = args.indexOf(flag);
  if (i === -1) return fallback;
  const v = args[i + 1];
  args.splice(i, 2);
  return v;
};
const cache = opt('--cache', '.ambient-cache');
const cmd = args[0];

function ffmpeg(a) {
  // ffmpeg prints its measurements on stderr.
  return spawnSync('ffmpeg', ['-hide_banner', '-nostats', ...a], { encoding: 'utf8', maxBuffer: 64 * 1024 * 1024 }).stderr;
}

function measure(file, seconds) {
  const loud = ffmpeg(['-t', String(seconds), '-i', file, '-af', 'ebur128', '-f', 'null', '-']);
  const I = Number(/^\s+I:\s+(-?[\d.]+) LUFS/m.exec(loud)?.[1] ?? NaN);
  const LRA = Number(/^\s+LRA:\s+([\d.]+) LU/m.exec(loud)?.[1] ?? NaN);
  const spec = ffmpeg(['-t', String(seconds), '-i', file, '-af',
    'aspectralstats=measure=centroid,ametadata=print:key=lavfi.aspectralstats.1.centroid', '-f', 'null', '-']);
  const c = [...spec.matchAll(/centroid=([\d.]+)/g)].map((m) => Number(m[1]));
  const centroid = c.length ? c.reduce((a, b) => a + b, 0) / c.length : NaN;
  const dur = Number(spawnSync('ffprobe', ['-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', file], { encoding: 'utf8' }).stdout);
  return { I, LRA, centroid, dur };
}

function walk(dir) {
  const out = [];
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    const p = path.join(dir, e.name);
    if (e.isDirectory()) out.push(...walk(p));
    else if (AUDIO.test(e.name) && !e.name.startsWith('._')) out.push(p);
  }
  return out;
}

if (!cmd || cmd === '--list') {
  for (const [name, p] of Object.entries(PACKS)) console.log(`${name.padEnd(24)} ${p.size.padStart(7)}  ${p.about}`);
  console.log(`\n${TERMS}`);
} else if (cmd === 'fetch') {
  const name = args[1];
  const pack = PACKS[name];
  if (!pack) throw new Error(`no pack "${name}" (see --list)`);
  const dest = path.join(cache, name);
  if (fs.existsSync(dest) && walk(dest).length) {
    console.log(`${name}: already in ${dest}`);
  } else {
    fs.mkdirSync(cache, { recursive: true });
    const zip = path.join(cache, `${name}.zip`);
    console.log(`${name}: downloading ${pack.size} …`);
    const res = await fetch(pack.url);
    if (!res.ok || !res.body) throw new Error(`${name}: download failed (${res.status})`);
    await pipeline(Readable.fromWeb(res.body), fs.createWriteStream(zip));
    fs.mkdirSync(dest, { recursive: true });
    execFileSync('unzip', ['-q', '-o', zip, '-d', dest]);
    fs.rmSync(zip);
    console.log(`${name}: ${walk(dest).length} audio files in ${dest}`);
  }
  console.log(TERMS);
} else if (cmd === 'rank') {
  const dir = opt('--dir', cache);
  const top = Number(opt('--top', '15'));
  const seconds = Number(opt('--seconds', '30'));
  const files = walk(dir);
  if (!files.length) throw new Error(`no audio under ${dir} (fetch a pack first)`);
  const rows = files.map((f) => ({ f, ...measure(f, seconds) })).filter((r) => Number.isFinite(r.LRA));
  // Steady first (LRA over 7 LU is penalised hard), then dark: lower is better.
  for (const r of rows) r.score = Math.max(0, r.LRA - 7) * 400 + r.LRA * 20 + r.centroid;
  rows.sort((a, b) => a.score - b.score);
  console.log('centroid Hz | LRA LU | loudness | length | file');
  for (const r of rows.slice(0, top))
    console.log(`${String(Math.round(r.centroid)).padStart(11)} | ${r.LRA.toFixed(1).padStart(6)} | ${r.I.toFixed(1).padStart(8)} | ${String(Math.round(r.dur)).padStart(5)}s | ${path.relative(dir, r.f)}`);
  console.log('\nSteady = LRA under ~7; dark = centroid ~100-800 Hz. Audition the top few, then `pick` one.');
} else if (cmd === 'pick') {
  const file = args[1];
  if (!file || !fs.existsSync(file)) throw new Error('usage: pick FILE [--out PATH] [--lufs L] [--seconds S]');
  const lufs = opt('--lufs', '-22');
  const seconds = opt('--seconds', null);
  const slug = path.basename(file).replace(/\.[^.]+$/, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
  const out = opt('--out', path.join('public', 'sfx', 'ambient', `${slug}.mp3`));
  fs.mkdirSync(path.dirname(out), { recursive: true });
  execFileSync('ffmpeg', ['-hide_banner', '-loglevel', 'error', '-y', ...(seconds ? ['-t', seconds] : []), '-i', file,
    '-af', `loudnorm=I=${lufs}:TP=-2:LRA=11`, '-ar', '48000', '-c:a', 'libmp3lame', '-b:a', '192k', out]);
  console.log(`${out} (${lufs} LUFS). In the film: <AmbientBed src="${path.relative('public', out)}" />`);
  console.log(`Keep it out of a public repo: add ${path.dirname(out)}/ to .gitignore. ${TERMS}`);
} else {
  throw new Error(`unknown command "${cmd}": --list, fetch, rank or pick`);
}
