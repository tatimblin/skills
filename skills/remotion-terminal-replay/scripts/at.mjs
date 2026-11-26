#!/usr/bin/env node
/**
 * at: read a take at a moment, to plan crops, rows and anchors. Node built-ins only.
 *
 *   node at.mjs TAKE                          the sessions, markers and length of a take
 *   node at.mjs TAKE SESSION [WHEN] [--ansi]  SESSION's screen at WHEN (default: its last), rows numbered from 0
 *
 * TAKE is a capture file (capture.jsonl or capture.jsonl.gz) or a take directory holding one. WHEN is a marker
 * ("sent", "sent+800", "sent-1.5s"), a source time in ms ("t=12000") or in seconds ("12.5s"). --ansi prints the
 * frame's raw ANSI instead of numbered plain rows.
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

/** A moment's source time (ms), or null for a marker the take lacks. */
export function when(lines, w) {
  if (/^t=\d+(\.\d+)?$/.test(w)) return Number(w.slice(2));
  if (/^\d+(\.\d+)?s$/.test(w)) return Number(w.slice(0, -1)) * 1000;
  const whole = lines.find((l) => l.kind === 'marker' && l.beat === w);
  if (whole) return whole.t;
  const m = /^(.*?)(?:([+-]\d+(?:\.\d+)?)(ms|s)?)?$/.exec(w);
  const mk = lines.find((l) => l.kind === 'marker' && l.beat === m[1]);
  if (!mk) return null;
  return mk.t + (m[2] ? Number(m[2]) * (m[3] === 's' ? 1000 : 1) : 0);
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
  const ansi = args.includes('--ansi');
  const [file, session, w] = args.filter((a) => a !== '--ansi');
  if (!file) {
    process.stderr.write('usage: at.mjs TAKE [SESSION [WHEN]] [--ansi]\n');
    process.exit(2);
  }
  const lines = readCapture(file);
  if (!session) {
    console.log(summary(lines));
    process.exit(0);
  }
  const t = w == null ? Infinity : when(lines, w);
  if (t == null) {
    process.stderr.write(`at: no marker ${w}\n`);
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
