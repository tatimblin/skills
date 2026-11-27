#!/usr/bin/env node
/**
 * take: record terminal sessions in a private tmux server, typed by a script with a human rhythm, into one
 * capture.jsonl that a Remotion project replays frame-exact. Node 18+ and tmux; no npm dependencies.
 *
 * Usage:
 *   node take.mjs run story.mjs [--dir out/takes/NAME] [--keep]   run a story (below); --keep leaves tmux running
 *   node take.mjs mark <dir> <beat> [caption…]                     a marker from another process (shared clock)
 *   node take.mjs --help
 *
 * Exit codes:
 *   run   0 the story finished; 1 it threw or a wait timed out (status "aborted"; the take is still finalised);
 *         2 usage or setup error (bad story, tmux server already running, no script(1)); 130 interrupted
 *   mark  0 written, or no take is recording in <dir> (a no-op); 2 usage, or a reserved beat (start, end)
 *
 * A story file default-exports `async (take) => {…}` and exports `config` (an object, or a function returning
 * one, possibly async): { sessions: { name: { size: '120x36', cwd, env, cmd } }, socket?, interval?, record?,
 * cleanup? }. `record: false` starts the panes without capturing; the story calls `take.record()` when the screens
 * are ready. Wait timeouts are in seconds.
 *
 * `run` calls the story as `default(take, helpers)` (and a function `config` as `config(helpers)`), where helpers
 * is { cc, explore, rhythm, skillDir }: cc is claude-code.mjs, explore is explore.mjs's explore(), rhythm is
 * rhythm.mjs, skillDir the skill's absolute path. A story takes them from there and imports nothing from the skill.
 *
 * The capture.jsonl line schema (meta, frame, key, marker, wait) is in references/api.md#capturejsonl.
 */
import fs from 'node:fs';
import path from 'node:path';
import { execFile, execFileSync, spawn } from 'node:child_process';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { delays, navDelays } from './rhythm.mjs';

const now = () => process.hrtime.bigint();
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const line = (o) => JSON.stringify(o) + '\n';
const writeJson = (f, v) => { fs.writeFileSync(f + '.tmp', JSON.stringify(v, null, 1) + '\n'); fs.renameSync(f + '.tmp', f); };
// eslint-disable-next-line no-control-regex
const stripAnsi = (s) => s.replace(/\x1b\[[0-9;:<=>?]*[@-~]/g, '').replace(/\x1b\][^\x07\x1b]*(?:\x07|\x1b\\)/g, '');
/** A pane's text without spinner glyphs and elapsed counters (they change while nothing else does). */
export const paintBody = (p) => p.replace(/\d+(?:\.\d+)?[smh]\b|[✻✶✳✢·✽*⠋⠙⠹⠸⠼⠴⠦⠧⠇⠏]/g, '');

/** Variables a pane may inherit from the recorder's environment; everything else is dropped (env -i). */
export const ENV_ALLOW = ['HOME', 'USER', 'LOGNAME', 'SHELL', 'PATH', 'LANG', 'LC_ALL', 'LC_CTYPE', 'TMPDIR'];
/** Named keys take.keys() accepts (tmux key names), and the gap after each. */
const KEY_NAMES = new Set(['Enter', 'Escape', 'Tab', 'BTab', 'BSpace', 'Space', 'Up', 'Down', 'Left', 'Right',
  'Home', 'End', 'PageUp', 'PageDown', 'DC', 'IC', ...Array.from({ length: 12 }, (_, i) => `F${i + 1}`)]);
const ALIASES = { Esc: 'Escape', Backspace: 'BSpace', Return: 'Enter', Delete: 'DC', Insert: 'IC', ShiftTab: 'BTab' };
/** Beats the edit reads as the take's ends (edl.ts: 'start' is 0, 'end' the last t): never markers. */
export const RESERVED_BEATS = ['start', 'end'];
/** The longest wait timeout, in seconds: a larger number is almost certainly milliseconds. */
export const MAX_TIMEOUT = 600;

export class TakeError extends Error {}

/** Throw unless beat is a usable marker name. */
export function checkBeat(beat) {
  if (typeof beat !== 'string' || !beat) throw new TakeError('mark: a beat is a non-empty string');
  if (RESERVED_BEATS.includes(beat)) {
    throw new TakeError(`mark: "${beat}" is reserved (the edit reads 'start' and 'end' as the take's ends); name the beat, e.g. 'ready'`);
  }
}

/** Throw unless a wait's seconds are plausible: timeouts are seconds, and over MAX_TIMEOUT is a unit slip. */
export function checkSeconds(name, v) {
  if (typeof v !== 'number' || !(v >= 0)) throw new TakeError(`${name} must be a number of seconds, got ${v}`);
  if (v > MAX_TIMEOUT) throw new TakeError(`${name} ${v} is over ${MAX_TIMEOUT}: the timeout is in seconds, not ms (did you mean ${v / 1000}?)`);
}

export class Take {
  /**
   * Start the sessions (and, unless record: false, the recording).
   *   dir       where capture.jsonl and run.json go (created)
   *   socket    the private tmux server's name (tmux -L); default replay-<pid>
   *   sessions  { name: { size: 'COLSxROWS', cwd, env: {K: V}, cmd: string | string[] } }
   *   interval  poll period, ms (100)
   *   envAllow  the variables passed through from this process (ENV_ALLOW)
   *   term      TERM inside the panes (xterm-256color); COLORTERM is truecolor unless env sets it
   */
  static async start(opts) {
    const t = new Take(opts);
    await t._boot();
    if (opts.record !== false) t.record();
    return t;
  }

  constructor({ dir, socket, sessions, interval = 100, envAllow = ENV_ALLOW, term = 'xterm-256color', name }) {
    if (!dir) throw new TakeError('Take.start: dir is required');
    if (!sessions || !Object.keys(sessions).length) throw new TakeError('Take.start: no sessions');
    this.dir = path.resolve(dir);
    this.name = name || path.basename(this.dir);
    this.socket = socket || `replay-${process.pid}`;
    this.specs = sessions;
    this.interval = interval;
    this.envAllow = envAllow;
    this.term = term;
    this.file = path.join(this.dir, 'capture.jsonl');
    this.t0 = null;
    this.last = new Map();
    this.sizes = {};
    this.markers = [];
    this.counts = { frames: 0, keys: 0, markers: 0, waits: 0 };
    this.busy = false;
    this.stopped = false;
    this.helper = null;
  }

  // ---- tmux

  _env() {
    // the recorder's own tmux calls: no TMUX (we may be inside one) and none of the caller's CLAUDE_* vars
    const e = {};
    for (const [k, v] of Object.entries(process.env)) if (!/^(TMUX|TMUX_PANE|CLAUDE|CLAUDECODE)/.test(k)) e[k] = v;
    return e;
  }
  tmux(...args) {
    return execFileSync('tmux', ['-L', this.socket, '-f', '/dev/null', ...args], { encoding: 'utf8', env: this._env(), stdio: ['ignore', 'pipe', 'pipe'] });
  }
  tmuxAsync(...args) {
    return new Promise((resolve) => execFile('tmux', ['-L', this.socket, '-f', '/dev/null', ...args],
      { encoding: 'utf8', env: this._env(), maxBuffer: 16 << 20 }, (err, out) => resolve(err ? null : out)));
  }

  /** The argv a pane runs: env -i, the allow-list, TERM, the session's env, then its command. */
  launcher(spec) {
    const kv = [];
    for (const k of this.envAllow) if (process.env[k] != null) kv.push(`${k}=${process.env[k]}`);
    kv.push(`TERM=${this.term}`);
    if (!spec.env || spec.env.COLORTERM == null) kv.push('COLORTERM=truecolor');
    for (const [k, v] of Object.entries(spec.env || {})) kv.push(`${k}=${v}`);
    const cmd = spec.cmd == null ? [process.env.SHELL || '/bin/sh'] : Array.isArray(spec.cmd) ? spec.cmd : ['/bin/sh', '-c', spec.cmd];
    return ['env', '-i', ...kv, ...cmd];
  }

  async _boot() {
    fs.mkdirSync(this.dir, { recursive: true });
    try { this.tmux('has-session'); throw new TakeError(`tmux server "${this.socket}" is already running: pick another socket`); } catch (e) { if (e instanceof TakeError) throw e; }
    // the helper session first: it starts the server, which then takes our options before any pane exists
    this.tmux('new-session', '-d', '-s', '_keys', '-x', '20', '-y', '5', 'sleep 1000000');
    for (const o of [['status', 'off'], ['window-size', 'manual'], ['remain-on-exit', 'on'], ['history-limit', '5000'], ['escape-time', '10']]) this.tmux('set-option', '-g', ...o);
    try { this.tmux('set-option', '-g', 'remain-on-exit-format', ''); } catch { /* tmux < 3.3 */ }
    for (const [name, spec] of Object.entries(this.specs)) {
      if (!/^[\w-]+$/.test(name) || name === '_keys') throw new TakeError(`session name "${name}": letters, digits, - and _ only`);
      const [cols, rows] = String(spec.size || '120x36').split('x').map(Number);
      if (!(cols > 0 && rows > 0)) throw new TakeError(`session ${name}: size "${spec.size}" is not COLSxROWS`);
      const cwd = spec.cwd ? path.resolve(spec.cwd) : process.cwd();
      this.tmux('new-session', '-d', '-s', name, '-x', String(cols), '-y', String(rows), '-c', cwd, ...this.launcher(spec));
      this.tmux('resize-window', '-t', `${name}:`, '-x', String(cols), '-y', String(rows));
      this.sizes[name] = { cols, rows };
    }
    await this._helperClient();
  }

  /**
   * A writable client: tmux may refuse send-keys while only read-only clients exist, so keys go through a client
   * attached to a tiny helper session. script(1) gives it a tty; its stdin is a pipe that never sends a byte.
   */
  async _helperClient() {
    const sock = this.socket.replace(/[^\w-]/g, '');
    const child = spawn('sh', ['-c', `sleep 1000000 | script -q /dev/null tmux -L ${sock} -f /dev/null attach -t _keys >/dev/null 2>&1`],
      { detached: true, stdio: 'ignore', env: this._env() });
    child.unref();
    this.helperPid = child.pid;
    for (let i = 0; i < 50; i++) {
      try {
        const c = this.tmux('list-clients', '-t', '_keys', '-F', '#{client_name} #{client_readonly}').split('\n').map((l) => l.trim().split(' ')).find(([n, ro]) => n && ro === '0');
        if (c) { this.helper = c[0]; return; }
      } catch { /* not yet */ }
      await sleep(100);
    }
    throw new TakeError('could not attach the helper client (is script(1) on PATH?)');
  }

  // ---- the clock and the log

  /** Start recording: the clock's zero, the meta line, the poller. */
  record() {
    if (this.t0 != null) return;
    this.t0 = now();
    this.started = new Date().toISOString();
    fs.writeFileSync(this.file, line({ t: 0, kind: 'meta', version: 1, sessions: this.sizes, interval: this.interval, started: this.started }));
    writeJson(path.join(this.dir, '.active.json'), { pid: process.pid, t0: String(this.t0), file: this.file });
    this.timer = setInterval(() => { this._poll().catch(() => {}); }, this.interval);
    return this._poll();
  }
  /** ms since recording started (null before). */
  t() { return this.t0 == null ? null : Number((now() - this.t0) / 1_000_000n); }
  _log(o) {
    const t = this.t();
    if (t == null || this.stopped) return;
    fs.appendFileSync(this.file, line({ t, ...o }));
  }

  async _poll() {
    if (this.busy || this.t0 == null) return;
    this.busy = true;
    try {
      const t = this.t();
      const names = Object.keys(this.specs);
      // one tmux call a pane: the screen, then its cursor (shown or hidden) on the last line
      const panes = await Promise.all(names.map((n) => this.tmuxAsync('capture-pane', '-e', '-p', '-t', `${n}:`, ';',
        'display-message', '-p', '-t', `${n}:`, '#{cursor_flag} #{cursor_x} #{cursor_y}')));
      let out = '';
      names.forEach((n, i) => {
        const p = panes[i];
        if (p == null) return;
        const body = p.replace(/\n$/, '');
        const cut = body.lastIndexOf('\n');
        const [flag, x, y] = body.slice(cut + 1).split(' ').map(Number);
        const ansi = body.slice(0, Math.max(0, cut));
        const cursor = flag === 1 ? [x, y] : null;
        const key = ansi + '\0' + cursor;
        if (this.last.get(n) === key) return;
        this.last.set(n, key);
        this.counts.frames++;
        out += line({ t, kind: 'frame', session: n, ansi, ...(cursor ? { cursor } : {}) });
      });
      if (out && !this.stopped) fs.appendFileSync(this.file, out);
    } finally { this.busy = false; }
  }

  // ---- input

  _target(name) {
    if (!this.specs[name]) throw new TakeError(`no session "${name}"`);
    return `${name}:`;
  }
  _send(name, key, literal, extra = {}) {
    const args = ['send-keys', '-c', this.helper, '-t', this._target(name)];
    this.tmux(...args, ...(literal ? ['-l', '--', key] : [key]));
    this.counts.keys++;
    this._log({ kind: 'key', session: name, key, ...extra });
  }
  /** A named key, alias resolved; throws on an unknown one. */
  _key(raw) {
    const k = ALIASES[raw] || raw;
    if (!KEY_NAMES.has(k) && !/^[CM]-.$/.test(k) && [...k].length !== 1) throw new TakeError(`unknown key "${raw}"`);
    return k;
  }

  /**
   * Type text a key at a time, timed by the rhythm model (rhythm.mjs: preset, m, seed, typos, thinking…). '\n' is
   * Enter, so it submits. Typo episodes (the preset's rate; typos: 0 turns them off) send their slips and BSpaces
   * for real. The first key waits the rhythm's lead-in. Pass rhythm: false for an even 40 ms a key.
   */
  async type(name, text, rhythm = {}) {
    const d = rhythm === false ? { keys: [...text], gaps: [...text].map(() => 40) } : delays(text, rhythm);
    for (let i = 0; i < d.keys.length; i++) {
      await sleep(d.gaps[i]);
      const k = d.keys[i];
      if (k === '\n') this._send(name, 'Enter', false);
      else if (k === '\b') this._send(name, 'BSpace', false);
      else this._send(name, k, true);
    }
  }

  /** Paste text at once (a person's ⌘V): one key line "⌘V". bracketed (true) sends paste markers if the app asked. */
  async paste(name, text, { bracketed = true } = {}) {
    const buf = `take-${process.pid}-${(this._buf = (this._buf || 0) + 1)}`;
    this.tmux('set-buffer', '-b', buf, '--', text);
    this.tmux('paste-buffer', '-r', '-d', ...(bracketed ? ['-p'] : []), '-b', buf, '-t', this._target(name));
    this.counts.keys++;
    this._log({ kind: 'key', session: name, key: '⌘V' });
  }

  /**
   * Press named keys: Enter Escape Tab BTab BSpace Space Up Down Left Right Home End PageUp PageDown, C-x / M-x
   * chords, or a single character. An optional last argument { gap } sets the pause after each (120 ms); a lone
   * Escape always waits 400 ms so it never merges with the next key into an escape sequence.
   */
  async keys(name, ...list) {
    const o = typeof list.at(-1) === 'object' ? list.pop() : {};
    const gap = o.gap ?? 120;
    for (const raw of list) {
      const k = this._key(raw);
      this._send(name, k, false);
      await sleep(k === 'Escape' ? 400 : gap);
    }
  }

  /**
   * Navigate a TUI with named keys, timed by the rhythm model's navDelays(): taps to a near target (~150 ms), a run
   * of 6+ of one arrow held (one press, the OS repeat, a release ~220 ms past the target, corrective taps back), a
   * verify pause before Enter, a dismiss pause before Escape, chords at 2.3m. An optional last argument takes
   * navDelays' options (seed, scan, hold, holdFrom, overshoot, repeatDelay, repeatRate, fromTyping, read, preset).
   * Each press is logged with its `hold` ms and a hold's repeats with `repeat: true`, so keystrokes() sounds one
   * press and one release for a hold. A key after Escape still waits at least 400 ms.
   */
  async nav(name, ...list) {
    const o = typeof list.at(-1) === 'object' ? list.pop() : {};
    const d = navDelays(list.map((raw) => this._key(raw)), o);
    for (let i = 0; i < d.keys.length; i++) {
      await sleep(i > 0 && d.keys[i - 1] === 'Escape' ? Math.max(400, d.gaps[i]) : d.gaps[i]);
      this._send(name, d.keys[i], false, d.held[i] ? { repeat: true } : { hold: d.dwell[i] });
    }
  }

  /** A marker line: a beat the edit can cut on. */
  mark(beat, caption) {
    checkBeat(beat);
    const t = this.t();
    if (t == null) throw new TakeError('mark: not recording yet (call take.record())');
    this.markers.push({ beat, t, ...(caption ? { caption } : {}) });
    this.counts.markers++;
    this._log({ kind: 'marker', beat, ...(caption ? { caption } : {}) });
  }

  // ---- reading the screen and waiting

  /** A pane's plain text now (wrapped lines joined). */
  text(name) { return stripAnsi(this.tmux('capture-pane', '-p', '-J', '-t', this._target(name))); }
  /** The pane's process has exited. */
  dead(name) { return this.tmux('display-message', '-p', '-t', this._target(name), '#{pane_dead}').trim() === '1'; }
  sleep(ms) { return sleep(ms); }

  /** Poll fn until it returns a truthy value, or abort the take after timeout seconds. */
  async until(what, fn, { timeout = 30, session } = {}) {
    checkSeconds('timeout', timeout);
    const t0 = Date.now();
    for (;;) {
      let v;
      try { v = fn(); } catch { v = false; }
      if (v) {
        this.counts.waits++;
        this._log({ kind: 'wait', ...(session ? { session } : {}), what, ok: true, ms: Date.now() - t0 });
        return v;
      }
      if (Date.now() - t0 > timeout * 1000) {
        this._log({ kind: 'wait', ...(session ? { session } : {}), what, ok: false, ms: Date.now() - t0 });
        const tail = session ? `\n--- ${session} now:\n${this.text(session).replace(/\s+$/, '')}` : '';
        throw new TakeError(`timed out after ${timeout}s waiting for ${what}${tail}`);
      }
      await sleep(100);
    }
  }

  /**
   * Wait until the pane matches re. new: only a match that was not on screen when the wait began (counts each
   * distinct match text); absent: until it no longer matches; below: only the text under the last line matching
   * this regex. Returns the match.
   */
  async waitFor(name, re, { new: fresh = false, absent = false, below, timeout = 30, what } = {}) {
    const rx = typeof re === 'string' ? new RegExp(re, 'm') : new RegExp(re.source, re.flags.replace('g', ''));
    const view = () => paneBelow(this.text(name), below);
    const before = fresh ? view() : '';
    const label = what || `${name} ${absent ? '!~' : '~'} ${rx}${fresh ? ' (new)' : ''}`;
    return this.until(label, () => {
      const s = view();
      if (absent) return !rx.test(s);
      if (fresh) return newMatches(rx, before, s)[0] || false;
      const m = rx.exec(s);
      return m ? m[0] || true : false;
    }, { timeout, session: name });
  }

  /** Wait until the pane has text and is unchanged for quiet seconds (spinners and timers ignored). */
  waitPaint(name, { quiet = 1, timeout = 30, what } = {}) {
    checkSeconds('quiet', quiet);
    let last = null, since = 0;
    return this.until(what || `${name} painted`, () => {
      const body = paintBody(this.text(name));
      if (!body.trim() || body !== last) { last = body; since = Date.now(); return false; }
      return Date.now() - since >= quiet * 1000;
    }, { timeout, session: name });
  }

  /** Wait until the pane is unchanged for quietSec and `busy` (a regex, e.g. /esc to interrupt/) is not on it. */
  waitIdle(name, quietSec = 3, { busy, timeout = 120, what } = {}) {
    checkSeconds('quietSec', quietSec);
    let last = null, since = 0;
    return this.until(what || `${name} idle`, () => {
      const p = this.text(name);
      const body = paintBody(p);
      if ((busy && busy.test(p)) || body !== last) { last = body; since = Date.now(); return false; }
      return Date.now() - since >= quietSec * 1000;
    }, { timeout, session: name });
  }

  /** Wait until the pane's program has exited. */
  waitExit(name, { timeout = 30 } = {}) { return this.until(`${name} exited`, () => this.dead(name), { timeout, session: name }); }

  // ---- the end

  /** Stop: a last poll, the file finalised (meta first, lines by t), run.json written, the tmux server killed. */
  async stop({ status = 'ok', error, keep = false } = {}) {
    if (this.stopped) return this.summary;
    clearInterval(this.timer);
    while (this.busy) await sleep(10);
    if (this.t0 != null) await this._poll();
    const durationMs = this.t();
    this.stopped = true;
    let counts = this.counts;
    if (this.t0 != null) {
      counts = finalise(this.file, { sessions: this.sizes, interval: this.interval, started: this.started, version: 1 });
      fs.rmSync(path.join(this.dir, '.active.json'), { force: true });
    }
    this.summary = {
      take: this.name, started: this.started ?? null, ended: new Date().toISOString(), durationMs, status,
      ...(error ? { error: String(error) } : {}), socket: this.socket, sessions: this.sizes, markers: this.markers, counts,
    };
    writeJson(path.join(this.dir, 'run.json'), this.summary);
    if (!keep) {
      let sock = null;
      try { sock = this.tmux('display-message', '-p', '#{socket_path}').trim(); } catch { /* no server */ }
      try { this.tmux('kill-server'); } catch { /* gone */ }
      if (sock) fs.rmSync(sock, { force: true }); // tmux leaves the socket file behind
    }
    if (this.helperPid) { try { process.kill(-this.helperPid, 'SIGTERM'); } catch { /* gone */ } }
    return this.summary;
  }
}

/** The text below the last line matching `below` ('' when none matches), or all of it. */
export function paneBelow(text, below) {
  if (!below) return text;
  const re = typeof below === 'string' ? new RegExp(below) : below;
  const lines = text.split('\n');
  let i = -1;
  lines.forEach((l, n) => { if (re.test(l)) i = n; });
  return i < 0 ? '' : lines.slice(i + 1).join('\n');
}

/** The match texts of re in now that were not in before (counted: a second copy of the same text is new). */
export function newMatches(re, before, now) {
  const g = new RegExp(re.source, re.flags.includes('g') ? re.flags : re.flags + 'g');
  const all = (s) => [...s.matchAll(g)].map((m) => m[0]);
  const left = new Map();
  for (const m of all(before)) left.set(m, (left.get(m) || 0) + 1);
  const out = [];
  for (const m of all(now)) {
    const n = left.get(m) || 0;
    if (n > 0) left.set(m, n - 1); else out.push(m);
  }
  return out;
}

/** Each line of a file, read in 1 MB chunks (a long take is more than one JS string holds). */
function* fileLines(file) {
  const fd = fs.openSync(file, 'r');
  const buf = Buffer.alloc(1 << 20);
  let rest = Buffer.alloc(0), n;
  try {
    while ((n = fs.readSync(fd, buf, 0, buf.length, null)) > 0) {
      let chunk = Buffer.concat([rest, buf.subarray(0, n)]), i;
      while ((i = chunk.indexOf(10)) >= 0) { yield chunk.subarray(0, i).toString('utf8'); chunk = chunk.subarray(i + 1); }
      rest = Buffer.from(chunk);
    }
    if (rest.length) yield rest.toString('utf8');
  } finally { fs.closeSync(fd); }
}

/**
 * Rewrite a capture file: one meta line first (t 0, merged with `meta`), then every other line sorted by t
 * (stable: equal t keep their order). Torn lines are dropped. Streams in and out, keeping only [t, offset] pairs.
 */
export function finalise(file, meta = {}) {
  const kept = [];
  let prev = {};
  const counts = { frames: 0, keys: 0, markers: 0, waits: 0 };
  let idx = 0;
  const raws = [];
  for (const l of fileLines(file)) {
    if (!l) continue;
    let o;
    try { o = JSON.parse(l); } catch { continue; }
    if (o.kind === 'meta') { prev = o; continue; }
    kept.push([Number(o.t) || 0, idx++]);
    raws.push(l);
    if (o.kind === 'frame') counts.frames++; else if (o.kind === 'key') counts.keys++;
    else if (o.kind === 'marker') counts.markers++; else if (o.kind === 'wait') counts.waits++;
  }
  kept.sort((a, b) => a[0] - b[0] || a[1] - b[1]);
  const m = { ...prev, ...meta, t: 0, kind: 'meta', sessions: { ...(prev.sessions || {}), ...(meta.sessions || {}) } };
  const head = { t: 0, kind: 'meta', ...m };
  const fd = fs.openSync(file + '.tmp', 'w');
  try {
    fs.writeSync(fd, line(head));
    for (const [, i] of kept) fs.writeSync(fd, raws[i] + '\n');
  } finally { fs.closeSync(fd); }
  fs.renameSync(file + '.tmp', file);
  return counts;
}

// ---- CLI

/** A script's --help: its header comment, unwrapped. */
export const helpText = (url) => fs.readFileSync(new URL(url), 'utf8').split('*/')[0]
  .replace(/^#!.*\n/, '').replace(/^\/\*\*\n|^ \* ?/gm, '').trimEnd() + '\n';

function opts(argv) {
  const o = { _: [] };
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a === '--keep') o.keep = true;
    else if (a.startsWith('--')) o[a.slice(2)] = argv[++i];
    else o._.push(a);
  }
  return o;
}

/** The skill's helpers `run` hands a story, so a story file never needs to know where the skill is installed. */
export async function storyHelpers() {
  const [cc, ex, rhythm] = await Promise.all([import('./claude-code.mjs'), import('./explore.mjs'), import('./rhythm.mjs')]);
  return Object.freeze({ cc, explore: ex.explore, rhythm, skillDir: path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..') });
}

async function run(o) {
  const storyFile = o._[0];
  if (!storyFile) throw new TakeError('usage: take.mjs run story.mjs [--dir out/takes/NAME] [--keep]');
  const mod = await import(pathToFileURL(path.resolve(storyFile)).href);
  if (typeof mod.default !== 'function') throw new TakeError(`${storyFile}: default-export async (take, helpers) => {…}`);
  const helpers = await storyHelpers();
  const cfg = typeof mod.config === 'function' ? await mod.config(helpers) : mod.config;
  if (!cfg || !cfg.sessions) throw new TakeError(`${storyFile}: export config = { sessions: {…} }`);
  const dir = o.dir || path.join('out', 'takes', path.basename(storyFile).replace(/\.m?js$/, ''));
  const take = await Take.start({ ...cfg, dir });
  let finishing = null;
  const finish = (status, error) => (finishing ||= take.stop({ status, error, keep: !!o.keep }).then((s) => {
    const c = s.counts;
    process.stderr.write(`take ${status}: ${c.frames} frames, ${c.keys} keys, ${c.markers} markers, ${((s.durationMs ?? 0) / 1000).toFixed(1)} s -> ${path.relative(process.cwd(), take.file)}\n`);
    if (error) process.stderr.write(`take: ${error instanceof Error ? error.message : error}\n`);
    return s;
  }));
  // An interrupted take still runs the story's cleanup (temp dirs, processes it started), once.
  let cleaned = null;
  const cleanup = () => (cleaned ||= Promise.resolve(typeof cfg.cleanup === 'function' ? cfg.cleanup() : undefined).catch((e) => {
    process.stderr.write(`take: cleanup failed: ${e instanceof Error ? e.message : e}\n`);
  }));
  for (const sig of ['SIGINT', 'SIGTERM', 'SIGHUP']) process.on(sig, () => { finish('interrupted').then(cleanup).then(() => process.exit(130)); });
  try {
    await mod.default(take, helpers);
    await finish('ok');
    await cleanup();
    return 0;
  } catch (e) {
    await finish('aborted', e instanceof Error ? e.message : String(e));
    await cleanup();
    return 1;
  }
}

function mark(o) {
  const [dir, beat, ...cap] = o._;
  if (!dir || !beat) throw new TakeError('usage: take.mjs mark <dir> <beat> [caption…]');
  checkBeat(beat);
  let a;
  try { a = JSON.parse(fs.readFileSync(path.join(dir, '.active.json'), 'utf8')); } catch { return 0; } // none active
  const t = Number((now() - BigInt(a.t0)) / 1_000_000n);
  fs.appendFileSync(a.file, line({ t, kind: 'marker', beat, ...(cap.length ? { caption: cap.join(' ') } : {}) }));
  return 0;
}

const isMain = process.argv[1] && pathToFileURL(fs.realpathSync(process.argv[1])).href === import.meta.url;
if (isMain) {
  const [cmd, ...rest] = process.argv.slice(2);
  if (['--help', '-h', 'help'].includes(cmd) || rest.includes('--help')) {
    process.stdout.write(helpText(import.meta.url));
    process.exit(0);
  }
  const fn = { run, mark }[cmd];
  if (!fn) { process.stderr.write('usage: take.mjs run story.mjs [--dir DIR] [--keep] | take.mjs mark <dir> <beat> [caption…]\n'); process.exit(2); }
  Promise.resolve().then(() => fn(opts(rest))).then((c) => process.exit(c), (e) => { process.stderr.write(`take: ${e.message}\n`); process.exit(2); });
}

