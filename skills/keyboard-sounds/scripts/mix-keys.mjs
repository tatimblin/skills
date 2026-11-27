#!/usr/bin/env node
/**
 * mix-keys: key sounds for any video. Plans each stroke's press and release with assets/plan.ts (the same plan
 * KeyClicks renders in Remotion), places every clip with ffmpeg adelay and sums them with amix (normalize=0) into
 * one WAV; optionally mixes that onto a video's audio track, or adds it as the track when the video has none.
 *
 * Usage:
 *   node mix-keys.mjs --pack DIR --strokes FILE.json [options]
 *   node mix-keys.mjs --pack DIR --text "make a plan\n" [--start S] [--preset P] [--seed X] [options]
 *
 * Input:
 *   --pack DIR          a folder cut-pack.mjs wrote (its keys.json lists the codes and the silent clips, which are
 *                       skipped; clips are <Code>-down/up.wav)
 *   --strokes FILE      JSON: KeyStroke[] ({ t } seconds or { frame }), or { fps, strokes }
 *   --fps N             fps for strokes given in frames, when the file does not say
 *   --text "…"          type this with the human rhythm (assets/typing.ts) instead; "\n" Enter, "\b" Backspace, "\t" Tab
 *   --start S           seconds of the typing cue; the first key lands the rhythm's lead-in later (default 0)
 *   --preset P          considered, fluent (default) or fast: m 150, 105 or 88 ms (≈4.9, 7.2, 8.7 chars/s heard)
 *   --cps N             legacy base rate instead of a preset: m = 1000 / (cps × 0.95)
 *   --seed X            seed for the typing rhythm and the plan (default 'keys')
 *   Every clip is placed from the strokes' `t` (or frame / fps) to the sample, not on a frame grid.
 * Plan:
 *   --volume V          press level 0–1 (default 0.7)    --spread V     level variance (default 0.2)
 *   --hold MIN,MAX      press-to-release ms for strokes without their own hold (default: the dwell model)
 *   --fallback CODE     played for codes the pack lacks (default KeyJ)
 * Output:
 *   --out FILE          the key track, WAV 48 kHz mono (default keys.wav)
 *   --video IN --mux OUT  also write OUT: IN's video copied, its audio mixed with the keys (or the keys alone)
 *   --dry-run           print the ffmpeg commands instead of running them
 *   --help              this text
 *
 * Exit codes: 0 done, 1 ffmpeg failed, 2 usage error (bad or missing flag, unreadable strokes, old node),
 *             3 a clip or input file is missing.
 * Needs node 22.18+ (it imports the skill's TypeScript assets directly) and ffmpeg on PATH; no npm packages.
 */
import { execFileSync, spawnSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const SELF = fileURLToPath(import.meta.url);
const die = (code, msg) => {
  console.error(`mix-keys: ${msg}`);
  process.exit(code);
};

const argv = process.argv.slice(2);
if (argv.includes('--help') || argv.includes('-h')) {
  console.log(fs.readFileSync(SELF, 'utf8').split('*/')[0].replace(/^#!.*\n\/\*\*\n?/, '').replace(/^ \* ?/gm, '').trimEnd());
  process.exit(0);
}

const FLAGS = ['--pack', '--strokes', '--fps', '--text', '--start', '--preset', '--cps', '--seed', '--volume',
  '--spread', '--hold', '--fallback', '--out', '--video', '--mux'];
const opt = {};
let dryRun = false;
for (let i = 0; i < argv.length; i++) {
  const a = argv[i];
  if (a === '--dry-run') dryRun = true;
  else if (FLAGS.includes(a)) {
    if (argv[i + 1] === undefined) die(2, `${a} needs a value`);
    opt[a.slice(2)] = argv[++i];
  } else die(2, `unknown argument ${a} (see --help)`);
}
const num = (name, dflt) => {
  if (opt[name] === undefined) return dflt;
  const n = Number(opt[name]);
  if (!Number.isFinite(n)) die(2, `--${name} must be a number`);
  return n;
};

if (!opt.pack) die(2, '--pack DIR is required');
if (!opt.strokes === !opt.text) die(2, 'give exactly one of --strokes FILE or --text "…"');
if (!opt.video !== !opt.mux) die(2, '--video and --mux go together');
const packDir = path.resolve(opt.pack);
if (!fs.existsSync(packDir)) die(3, `no pack folder at ${packDir}`);

let codes = null;
let silent = [];
const keysJson = path.join(packDir, 'keys.json');
if (fs.existsSync(keysJson)) {
  const meta = JSON.parse(fs.readFileSync(keysJson, 'utf8'));
  codes = meta.codes ?? meta.keys?.map((k) => k.code) ?? null;
  silent = meta.silent ?? [];
}
if (!codes) codes = fs.readdirSync(packDir).filter((f) => f.endsWith('-down.wav')).map((f) => f.slice(0, -9));

const { asset } = await import('./ts-hook.mjs');
const { planClicks } = await asset('plan.ts');
const seed = opt.seed ?? 'keys';
let strokes;
let fps = opt.fps === undefined ? undefined : num('fps');
if (opt.text !== undefined) {
  const { typedStrokes } = await asset('typing.ts');
  const text = opt.text.replace(/\\n/g, '\n').replace(/\\t/g, '\t').replace(/\\b/g, '\b');
  const presets = ['considered', 'fluent', 'fast'];
  if (opt.preset !== undefined && !presets.includes(opt.preset)) die(2, `--preset is one of ${presets.join(', ')}`);
  // frames at 1000 fps are ms; planClicks places each stroke from its t (seconds, to the ms)
  strokes = typedStrokes(text, Math.round(num('start', 0) * 1000), 1000, { preset: opt.preset, cps: num('cps'), seed });
} else {
  let data;
  try {
    data = JSON.parse(fs.readFileSync(opt.strokes, 'utf8'));
  } catch (e) {
    die(2, `cannot read strokes from ${opt.strokes}: ${e.message}`);
  }
  strokes = Array.isArray(data) ? data : data?.strokes;
  if (!Array.isArray(strokes)) die(2, `${opt.strokes}: expected KeyStroke[] or { fps, strokes }`);
  if (!Array.isArray(data) && data.fps !== undefined && fps === undefined) fps = data.fps;
  if (strokes.some((s) => typeof s?.code !== 'string')) die(2, `${opt.strokes}: every stroke needs a code`);
}
if (strokes.length === 0) die(2, 'no strokes to play');

let hold;
if (opt.hold !== undefined) {
  hold = opt.hold.split(',').map(Number);
  if (hold.length !== 2 || !hold.every(Number.isFinite)) die(2, '--hold takes MIN,MAX in ms');
}
let clicks;
try {
  clicks = planClicks(strokes, { codes, silent }, { fps, volume: num('volume'), spread: num('spread'), hold, seed, fallback: opt.fallback });
} catch (e) {
  die(2, e.message);
}
clicks = clicks.filter((c) => c.t >= 0);

// One input per distinct clip, split once per use; each use delayed to its sample and scaled to its gain.
const files = [...new Set(clicks.map((c) => c.file))];
const missing = files.filter((f) => !fs.existsSync(path.join(packDir, f)));
if (missing.length && !dryRun) die(3, `the pack has no ${missing.join(', ')} (try --fallback)`);
const uses = files.map((f) => clicks.filter((c) => c.file === f));
const parts = [];
const labels = [];
let n = 0;
files.forEach((_, i) => {
  const outs = uses[i].map(() => `[c${n++}]`);
  const split = uses[i].map((_, j) => `[s${i}_${j}]`);
  parts.push(`[${i}:a]asplit=${uses[i].length}${split.join('')}`);
  uses[i].forEach((c, j) => {
    parts.push(`${split[j]}adelay=${Math.round(c.t * 48000)}S:all=1,volume=${c.gain.toFixed(4)}${outs[j]}`);
  });
  labels.push(...outs);
});
parts.push(`${labels.join('')}amix=inputs=${labels.length}:normalize=0:duration=longest:dropout_transition=0[keys]`);
const out = path.resolve(opt.out ?? 'keys.wav');
const render = ['-hide_banner', '-loglevel', 'error', '-y', ...files.flatMap((f) => ['-i', path.join(packDir, f)]),
  '-filter_complex', parts.join(';'), '-map', '[keys]', '-ar', '48000', '-ac', '1', '-c:a', 'pcm_s16le', out];

const commands = [render];
if (opt.video) {
  if (!fs.existsSync(opt.video) && !dryRun) die(3, `no video at ${opt.video}`);
  const probe = spawnSync('ffmpeg', ['-hide_banner', '-i', opt.video], { encoding: 'utf8' });
  const hasAudio = /Stream #\d+:\d+[^:]*: Audio:/.test(probe.stderr ?? '');
  const filter = hasAudio
    ? '[0:a][1:a]amix=inputs=2:normalize=0:duration=first:dropout_transition=0[a]'
    : '[1:a]apad[a]';
  commands.push(['-hide_banner', '-loglevel', 'error', '-y', '-i', opt.video, '-i', out, '-filter_complex', filter,
    '-map', '0:v?', '-map', '[a]', '-c:v', 'copy', '-c:a', 'aac', '-b:a', '192k', '-shortest', path.resolve(opt.mux)]);
}

const quote = (s) => (/^[\w@%+=:,./-]+$/.test(s) ? s : `'${s.replace(/'/g, `'\\''`)}'`);
if (dryRun) {
  for (const c of commands) console.log(['ffmpeg', ...c].map(quote).join(' '));
  process.exit(0);
}
for (const c of commands) {
  try {
    execFileSync('ffmpeg', c, { stdio: ['ignore', 'inherit', 'inherit'] });
  } catch {
    die(1, 'ffmpeg failed');
  }
}
const last = clicks.reduce((m, c) => Math.max(m, c.t), 0);
console.log(`${strokes.length} strokes, ${clicks.length} clips, ${last.toFixed(2)} s -> ${out}${opt.mux ? ` and ${path.resolve(opt.mux)}` : ''}`);
