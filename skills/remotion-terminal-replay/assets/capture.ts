/**
 * A take in the replay: the line format take.mjs writes (meta first, then frame, key, marker and wait lines by
 * t), loading it (capture.jsonl, or the pre-scrubbed capture.jsonl.gz that scrub.mjs writes; gzip is detected by
 * its magic bytes) and answering "what was on session S's screen at source time t". No Remotion imports: pass a
 * URL (`staticFile('takes/hello/capture.jsonl.gz')`), or use useTake, which does.
 */
import { plainRows } from './ansi';

export type SessionMeta = { cols: number; rows: number };
export type Meta = { t: number; kind: 'meta'; version?: number; sessions: Record<string, SessionMeta>; interval?: number; started?: string };
/** A pane's screen; `cursor` is [col, row] while the app shows the terminal cursor. */
export type Frame = { t: number; kind: 'frame'; session: string; ansi: string; cursor?: [number, number] };
/** A key the recorder sent: a character, a tmux key name (Enter, Escape, BSpace, C-x…) or "⌘V" for a paste. */
/** A logged key. `hold` (ms) is how long take.nav() held it down; `repeat` marks an OS auto-repeat of a held key (no sound). */
export type Key = { t: number; kind: 'key'; session: string; key: string; hold?: number; repeat?: boolean };
export type Marker = { t: number; kind: 'marker'; beat: string; caption?: string };

export type Take = {
  name: string;
  meta: Meta;
  /** per session, sorted by t */
  frames: Record<string, Frame[]>;
  /** sorted by t */
  keys: Key[];
  /** sorted by t */
  markers: Marker[];
  /** the last t in the file */
  end: number;
};

type Line = Meta | Frame | Key | Marker | { t: number; kind: 'wait' };

/** Parse capture.jsonl text. Torn lines (a take still being written) are skipped. */
export function parseTake(text: string, name = 'take'): Take {
  let meta: Meta | null = null;
  const frames: Record<string, Frame[]> = {};
  const keys: Key[] = [];
  const markers: Marker[] = [];
  let end = 0;
  for (const raw of text.split('\n')) {
    if (!raw.trim()) continue;
    let o: Line;
    try {
      o = JSON.parse(raw) as Line;
    } catch {
      continue;
    }
    end = Math.max(end, o.t || 0);
    if (o.kind === 'meta') meta = o;
    else if (o.kind === 'frame') (frames[o.session] ||= []).push(o);
    else if (o.kind === 'key') keys.push(o);
    else if (o.kind === 'marker') markers.push(o);
  }
  const m: Meta = meta ?? { t: 0, kind: 'meta', sessions: {} };
  for (const [s, fs] of Object.entries(frames)) {
    fs.sort((a, b) => a.t - b.t);
    if (!m.sessions[s]) m.sessions[s] = { cols: 80, rows: plainRows(fs[0].ansi).length };
  }
  keys.sort((a, b) => a.t - b.t);
  markers.sort((a, b) => a.t - b.t);
  return { name, meta: m, frames, keys, markers, end };
}

/** A take file's text: plain, or gzip (by its magic bytes, through DecompressionStream). */
export async function fetchTakeText(url: string): Promise<string> {
  const r = await fetch(url);
  if (!r.ok) throw new Error(`take ${url}: HTTP ${r.status}`);
  const buf = new Uint8Array(await r.arrayBuffer());
  if (buf[0] === 0x1f && buf[1] === 0x8b) {
    // Through the stream's writer rather than pipeThrough(): TypeScript's DOM lib types the gzip stream's input as
    // BufferSource, which pipeThrough() from a byte stream refuses.
    const gunzip = new DecompressionStream('gzip');
    const writer = gunzip.writable.getWriter();
    const [text] = await Promise.all([new Response(gunzip.readable).text(), writer.write(buf).then(() => writer.close())]);
    return text;
  }
  return new TextDecoder().decode(buf);
}

const cache = new Map<string, Promise<Take>>();

/** Load and parse a take once per URL. */
export function loadTake(url: string, name?: string): Promise<Take> {
  let p = cache.get(url);
  if (!p) {
    p = fetchTakeText(url).then((text) => parseTake(text, name ?? url.split('/').slice(-2, -1)[0] ?? 'take'));
    p.catch(() => cache.delete(url));
    cache.set(url, p);
  }
  return p;
}

/** Session's screen at source time t: its latest frame with frame.t <= t (its first frame before that). */
export function frameAt(take: Take, session: string, t: number): Frame | null {
  const fs = take.frames[session];
  if (!fs || !fs.length) return null;
  if (t < fs[0].t) return fs[0];
  let lo = 0;
  let hi = fs.length - 1;
  while (lo < hi) {
    const mid = (lo + hi + 1) >> 1;
    if (fs[mid].t <= t) lo = mid;
    else hi = mid - 1;
  }
  return fs[lo];
}

/** A frame's plain text, row by row (right-trimmed), padded to the session's rows. */
export function frameText(take: Take, frame: Frame): string[] {
  return plainRows(frame.ansi, take.meta.sessions[frame.session]?.rows);
}
