#!/usr/bin/env node
/**
 * at: read a take at a moment, to plan crops, rows and anchors. Node built-ins only.
 *
 * Usage:
 *   node at.mjs TAKE                          the sessions, markers and length of a take
 *   node at.mjs TAKE SESSION [WHEN] [--ansi]  SESSION's screen at WHEN (default: its last), rows numbered from 0
 *   node at.mjs --help
 *
 * TAKE is a capture file (capture.jsonl or capture.jsonl.gz) or a take directory holding one. WHEN is a string
 * anchor exactly as the edit reads it (edl.ts, references/api.md#anchors): a marker ("sent"), "start" or "end" (the
 * take's first and last moment), an offset from one of those with a unit ("sent+800ms", "sent-1.5s", "end-2s"),
 * or, at.mjs only, a source time in ms ("t=12000") or seconds ("12.5s"). --ansi prints the frame's raw ANSI
 * instead of numbered plain rows.
 *
 * Exit codes: 0 printed; 1 no such anchor, or no frame of SESSION at or before it; 2 usage or unreadable TAKE.
 */
import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';
import { pathToFileURL } from 'node:url';

// eslint-disable-next-line no-control-regex
const strip = (s) => s.replace(/\x1b\[[0-9;:<=>?]*[@-~]/g, '').replace(/\x1b\][^\x07\x1b]*(?:\x07|\x1b\\)/g, '');

export function readCapture(file) {
  if (fs.statSync(file).isDirectory()) {
    const f = ['capture.jsonl.gz', 'capture.jsonl'].map((n) => path.join(file, n)).find((p) => fs.existsSync(p));
    if (!f) throw new Error(`${file}: no capture.jsonl(.gz)`);
    file = f;
  }
  let raw = fs.readFileSync(file);
  if (file.endsWith('.gz')) raw = zlib.gunzipSync(raw);
  const lines = [];
  for (const l of raw.toString().split('\n')) {
    if (!l) continue;
    try { lines.push(JSON.parse(l)); } catch { /* a torn last line */ }
  }
  return lines;
}

const OFFSET = /^(.*?)([+-]\d+(?:\.\d+)?)(ms|s)$/;

/**
 * A moment's source time (ms), or null when the take has no such anchor. The same grammar and meaning as edl.ts'
 * resolveAnchor for strings ('start' 0, 'end' the last t, markers, offsets with a unit), plus "t=MS" and "Ns".
 */
export function when(lines, w) {
  if (/^t=\d+(\.\d+)?$/.test(w)) return Number(w.slice(2));
  if (/^\d+(\.\d+)?s$/.test(w)) return Number(w.slice(0, -1)) * 1000;
  return anchorT(lines, w);
}

function anchorT(lines, a) {
  const m = OFFSET.exec(a);
  if (m) {
    const base = anchorT(lines, m[1]);
    return base == null ? null : base + parseFloat(m[2]) * (m[3] === 's' ? 1000 : 1);
  }
  if (a === 'start') return 0;
  if (a === 'end') return Math.max(0, ...lines.map((l) => l.t ?? 0));
  const mk = lines.find((l) => l.kind === 'marker' && l.beat === a);
  return mk ? mk.t : null;
}

/** SESSION's last frame at or before t. */
export function frameAtT(lines, session, t) {
  let f = null;
  for (const l of lines) if (l.kind === 'frame' && l.session === session && l.t <= t) f = l;
  return f;
}

export const numbered = (ansi) => strip(ansi).split('\n').map((r, i) => String(i).padStart(2) + '|' + r).join('\n');

function summary(lines) {
  const meta = lines.find((l) => l.kind === 'meta') ?? {};
  const end = Math.max(0, ...lines.map((l) => l.t ?? 0));
  const out = [`length ${(end / 1000).toFixed(2)} s`];
  for (const [n, s] of Object.entries(meta.sessions ?? {})) {
    const keys = lines.filter((l) => l.kind === 'key' && l.session === n).length;
    const frames = lines.filter((l) => l.kind === 'frame' && l.session === n).length;
    out.push(`session ${n}: ${s.cols}x${s.rows}, ${frames} frames, ${keys} keys`);
  }
  for (const m of lines.filter((l) => l.kind === 'marker')) {
    out.push(`${String(m.t).padStart(8)} ms  ${m.beat}${m.caption ? '  ' + m.caption : ''}`);
  }
  return out.join('\n');
}

const isMain = process.argv[1] && pathToFileURL(fs.realpathSync(process.argv[1])).href === import.meta.url;
if (isMain) {
  const args = process.argv.slice(2);
  if (args.includes('--help') || args.includes('-h')) {
    process.stdout.write(fs.readFileSync(new URL(import.meta.url), 'utf8').split('*/')[0]
      .replace(/^#!.*\n/, '').replace(/^\/\*\*\n|^ \* ?/gm, '').trimEnd() + '\n');
    process.exit(0);
  }
  const ansi = args.includes('--ansi');
  const [file, session, w] = args.filter((a) => a !== '--ansi');
  if (!file) {
    process.stderr.write('usage: at.mjs TAKE [SESSION [WHEN]] [--ansi]\n');
    process.exit(2);
  }
  let lines;
  try { lines = readCapture(file); } catch (e) {
    process.stderr.write(`at: ${e.message}\n`);
    process.exit(2);
  }
  if (!session) {
    console.log(summary(lines));
    process.exit(0);
  }
  const t = w == null ? Infinity : when(lines, w);
  if (t == null) {
    const hint = /[+-]\d+(\.\d+)?$/.test(w) ? ' (an offset needs a unit, as in the edit: +800ms, -1.5s)' : '';
    process.stderr.write(`at: no anchor ${w} in this take${hint}\n`);
    process.exit(1);
  }
  const f = frameAtT(lines, session, t);
  if (!f) {
    process.stderr.write(`at: no frame of ${session} at or before ${t} ms\n`);
    process.exit(1);
  }
  console.log(`# ${session} at ${t === Infinity ? 'the end' : t + ' ms'} (frame ${f.t}${f.cursor ? `, cursor ${f.cursor.join(',')}` : ''})`);
  console.log(ansi ? f.ansi : numbered(f.ansi));
}
