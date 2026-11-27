#!/usr/bin/env node
/**
 * scrub: take identity and secrets out of a take before it ships, then audit what is left. Node built-ins only.
 *
 *   node scrub.mjs <take-dir | capture.jsonl> [--config scrub.json] [--out FILE]
 *       writes <dir>/capture.jsonl.gz with every frame and caption scrubbed (wait lines dropped), then audits it
 *   node scrub.mjs audit <take-dir | file> [--config scrub.json] [--lines]
 *       audits only (a dir: its capture.jsonl.gz, else capture.jsonl); --lines prints every distinct line too
 *   node scrub.mjs --help
 * Exit codes (both): 0 written / audited clean; 1 the audit found a hit (fix the rules and scrub again);
 *   2 usage error, an unreadable take or a bad scrub.json.
 * The config defaults to <dir>/scrub.json when there is one.
 *
 * scrub.json (every field optional):
 *   { "hostname": "devbox",              what this machine's name (and *.local / *.ts.net hosts) become
 *     "with": "you",                     what the OS username and `words` become
 *     "words": ["jess-laptop"],          more literal words to replace with `with`
 *     "replace": [["/private/tmp/x/app", "~/app"], ["/inv-[a-z0-9]+/g", "inv-…"]],   first, in order
 *     "blankRows": ["regex", …],         rows whose plain text matches are blanked in place
 *     "dropRows": ["substring", …],      rows containing this are removed (blank rows added at the bottom)
 *     "allow": ["noreply@anthropic.com"],   text the audit ignores
 *     "preset": "claude-code",           or null for none
 *     "claudeCode": { "tips": true, "login": true, "updateNag": true, "suggestion": true, "menus": false,
 *                     "modelPlan": false } }
 */
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import zlib from 'node:zlib';
import readline from 'node:readline';
import { pathToFileURL } from 'node:url';

// eslint-disable-next-line no-control-regex
const ESC = /\x1b(?:\[[0-9;:<=>?]*[ -/]*[@-~]|\][^\x07\x1b]*(?:\x07|\x1b\\)|[()*+#].|.)/g;
export const stripAnsi = (s) => s.replace(ESC, '');
const MASK = ''; // stands in for an escape sequence while the text rules run: never a word character
const PLACEHOLDER_EMAIL = 'you@example.com'; // what emails become; the audit allows it
const reEsc = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

/** The Claude Code preset's rules, each switchable in scrub.json's claudeCode. */
export const CLAUDE_CODE = {
  tips: true, // the rotating "Tip: …" rows
  login: true, // "Your login expires…", "run /login"
  updateNag: true, // "Update available! Run: …"
  suggestion: true, // the dim prompt suggestion after an empty ❯: it reads as if the person typed it
  menus: false, // "/" and "@" completion menus (the machine's own commands, skills, agents, files)
  modelPlan: false, // the banner's model and plan, e.g. "Opus 5.5 (1M context) · Claude Max"
};

const CC_ROWS = {
  tips: [/^\s*⎿\s+Tip: /, /^\s*Tip: /],
  login: [/Your login expires|run \/login to renew|Run \/login|\/login to sign in/],
  updateNag: [/Update available! Run:|update available/i],
  menus: [/^ {2,6}[+*◇] \S/, /^ {2}(?:❯ | {2})@"[^"]+" +message session/, /^ {2}(?:❯ | {2})\/[\w:.-]+(?: \([^)]*\))? {2,}\S/],
};
/** A "/" menu entry's description runs on, deeply indented, below it. */
const MENU_CONTINUATION = /^ {40,}\S/;
/** The prompt suggestion: dim text after an empty "❯ " (with or without a drawn cursor cell before it). */
// eslint-disable-next-line no-control-regex
const SUGGESTION_HEAD = /^((?:\x1b\[[0-9;]*m)*❯[  ])((?:\x1b\[[0-9;]*m)*)(.*)$/;

/** True when an SGR parameter list turns dim on: a standalone 2, never the 2 of a 38;2;r;g;b or 48;2;r;g;b colour. */
export function setsDim(params) {
  const p = params.split(';').map(Number);
  for (let i = 0; i < p.length; i++) {
    if (p[i] === 38 || p[i] === 48 || p[i] === 58) {
      i += p[i + 1] === 2 ? 4 : p[i + 1] === 5 ? 2 : 0;
      continue;
    }
    if (p[i] === 2) return true;
  }
  return false;
}

/** The dim suggestion after an empty "❯ ": its SGR codes right after the caret turn dim on (not a colour's 2). */
export function isSuggestion(line) {
  const m = SUGGESTION_HEAD.exec(line);
  if (!m || !m[3]) return false;
  const codes = [...m[2].matchAll(/\x1b\[([0-9;]*)m/g)].map((x) => x[1]);
  return codes.some(setsDim);
}
const MODEL = '(?:Opus|Sonnet|Haiku|Fable|Mythos)(?: \\d+(?:\\.\\d+)*)?(?: \\([^)\\n]*\\))?';
const BANNER_PLAN = new RegExp(`${MODEL}(?: · [^\\n${MASK}]*?(?:Claude (?:Max|Pro|Team|Enterprise|Ultra)|API Usage Billing|Claude API))?`, 'g');
export const MODEL_WORDS = /\b(?:Opus|Sonnet|Haiku|Fable|Mythos)\b|Claude (?:Max|Pro|Team|Enterprise|Ultra)|API Usage Billing/;

/** "/re/flags" -> RegExp, anything else -> a global literal match. */
function pattern(s) {
  const m = /^\/(.+)\/([gimsuy]*)$/s.exec(s);
  return m ? new RegExp(m[1], m[2].includes('g') ? m[2] : m[2] + 'g') : new RegExp(reEsc(s), 'g');
}

/** This machine's identity: the OS username and the hostname (full and short). */
export function identity() {
  const user = os.userInfo().username;
  const host = os.hostname();
  return { user, hosts: [...new Set([host, host.replace(/\.(local|lan|home)$/i, '')])].filter((h) => h && h !== 'localhost') };
}

/** The config with defaults filled in. */
export function resolveConfig(cfg = {}, id = identity()) {
  const preset = cfg.preset === undefined ? 'claude-code' : cfg.preset;
  return {
    hostname: cfg.hostname ?? 'devbox',
    with: cfg.with ?? 'you',
    words: cfg.words ?? [],
    replace: (cfg.replace ?? []).map(([from, to]) => [pattern(from), to]),
    blankRows: (cfg.blankRows ?? []).map((s) => new RegExp(s)),
    dropRows: cfg.dropRows ?? [],
    allow: cfg.allow ?? [],
    cc: preset === 'claude-code' ? { ...CLAUDE_CODE, ...(cfg.claudeCode ?? {}) } : null,
    id,
  };
}

/** A word on its own: no letter or digit either side (so `-Users-name-` slugs count, `names` does not). */
const word = (w) => new RegExp(`(?<![A-Za-z0-9])${reEsc(w)}(?![A-Za-z0-9])`, 'gi');

/** The text rules, in order: the take's own replacements, then the generic identity rules. */
function textRules(s, c) {
  for (const [re, to] of c.replace) s = s.replace(re, to);
  if (c.cc?.modelPlan) s = s.replace(BANNER_PLAN, '');
  s = s
    // macOS per-user temp dirs: /var/folders/xx/yyyy/T/… -> /tmp/…
    .replace(/(?:\/private)?\/var\/folders\/[^/\s\uE000]+\/[^/\s\uE000]+\/T(?=\/|\b)/g, '/tmp')
    // home directories
    .replace(/\/(?:Users|home)\/[^/\s\uE000'"`)\]]+/g, '~')
    // emails, then *.local / *.ts.net hosts
    .replace(/\b[\w.+-]+@[\w-]+(?:\.[\w-]+)*\.[a-z]{2,}\b/gi, (m) => (c.allow.includes(m) ? m : PLACEHOLDER_EMAIL))
    .replace(/\b[\w-]+(?:\.[\w-]+)*\.(?:ts\.net|local)\b/gi, c.hostname);
  for (const h of c.id.hosts) s = s.replace(word(h), c.hostname);
  for (const w of [c.id.user, ...c.words]) if (w) s = s.replace(word(w), c.with);
  return s;
}

/**
 * The text rules over one string (a frame or a caption). Escape sequences are masked so no rule can break one;
 * an OSC sequence's body (a hyperlink's URL, a window title) goes through the rules on its own.
 */
export function scrubText(ansi, c) {
  const escs = [];
  const s = textRules(ansi.replace(ESC, (m) => { escs.push(m); return MASK; }), c);
  let i = 0;
  return s.replace(/\uE000/g, () => {
    const m = escs[i++] ?? '';
    // eslint-disable-next-line no-control-regex
    return m.startsWith('\x1b]') ? m.replace(/^(\x1b\])([\s\S]*?)(\x07|\x1b\\)$/, (_, a, b, z) => a + textRules(b, c) + z) : m;
  });
}

/** Row rules: blank matching rows in place, clear the prompt suggestion, drop rows (padding at the bottom). */
export function scrubRows(ansi, c) {
  const lines = ansi.split('\n');
  const rules = [...c.blankRows];
  if (c.cc) for (const k of ['tips', 'login', 'updateNag', 'menus']) if (c.cc[k]) rules.push(...CC_ROWS[k]);
  let prevMenu = false;
  for (let i = 0; i < lines.length; i++) {
    if (c.cc?.suggestion && isSuggestion(lines[i])) lines[i] = SUGGESTION_HEAD.exec(lines[i])[1] + '\x1b[0m';
    const text = stripAnsi(lines[i]);
    const menu = !!c.cc?.menus && (CC_ROWS.menus.some((re) => re.test(text)) || (prevMenu && MENU_CONTINUATION.test(text)));
    if (menu || rules.some((re) => re.test(text))) lines[i] = '';
    prevMenu = menu;
  }
  if (!c.dropRows.length) return lines.join('\n');
  const kept = lines.filter((l) => !c.dropRows.some((p) => stripAnsi(l).includes(p)));
  while (kept.length < lines.length) kept.push('');
  return kept.join('\n');
}

/** One capture line, scrubbed; null to leave it out (wait lines: debug only, and they quote the screen). */
export function scrubLine(o, c) {
  if (o.kind === 'frame') return { ...o, ansi: scrubRows(scrubText(o.ansi, c), c) };
  if (o.kind === 'marker' && o.caption) return { ...o, caption: scrubText(o.caption, c) };
  if (o.kind === 'wait') return null;
  return o;
}

/** Audit checks: [what, regex], built for this machine. Model names only when the modelPlan rule is on. */
export function checks(c) {
  const out = [
    ['home path', /\/(?:Users|home)\/[^/\s]|\/var\/folders\//],
    ['email', /\b[\w.+-]+@[\w-]+(?:\.[\w-]+)*\.[a-z]{2,}\b/i],
    ['host', /\b[\w-]+\.(?:ts\.net|local)\b/i],
  ];
  const once = (w) => new RegExp(word(w).source, 'i');
  if (c.id.user) out.push(['username', once(c.id.user)]);
  for (const h of c.id.hosts) out.push(['hostname', once(h)]);
  for (const w of c.words) if (w) out.push(['word', once(w)]);
  if (c.cc?.modelPlan) out.push(['model or plan', MODEL_WORDS]);
  return out;
}

/**
 * Every distinct plain line of the take's frames and captions, checked. Returns { lines, hits: [{what, where, line}] }
 * where `lines` is the distinct-line map (text -> "session@t").
 */
export function audit(objs, c) {
  const seen = new Map();
  for (const o of objs) {
    // a frame's rows, plus the bodies of its OSC sequences (hyperlinks, titles), which stripAnsi drops
    const osc = o.kind === 'frame' ? [...o.ansi.matchAll(/\x1b\]([^\x07\x1b]*)/g)].map((m) => m[1]) : [];
    const texts = o.kind === 'frame' ? [...stripAnsi(o.ansi).split('\n'), ...osc] : o.kind === 'marker' && o.caption ? [o.caption] : [];
    for (const l of texts) {
      const t = l.trimEnd();
      if (t && !seen.has(t)) seen.set(t, `${o.session ?? 'marker'}@${o.t}`);
    }
  }
  const hits = [];
  const rules = checks(c);
  for (const [l, where] of seen) {
    let s = l;
    for (const a of [...c.allow, PLACEHOLDER_EMAIL]) s = s.split(a).join('');
    for (const [what, re] of rules) if (re.test(s)) hits.push({ what, where, line: l.trim() });
  }
  return { lines: seen, hits };
}

// ---- files

async function* readLines(file) {
  const raw = fs.createReadStream(file);
  const input = file.endsWith('.gz') ? raw.pipe(zlib.createGunzip()) : raw;
  for await (const l of readline.createInterface({ input, crlfDelay: Infinity })) {
    if (!l.trim()) continue;
    try { yield JSON.parse(l); } catch { /* torn */ }
  }
}

function loadConfig(o, dir) {
  const f = o.config || (dir && path.join(dir, 'scrub.json'));
  return f && fs.existsSync(f) ? JSON.parse(fs.readFileSync(f, 'utf8')) : {};
}

function report(res, o) {
  for (const h of res.hits) console.log(`AUDIT ${h.what}: ${h.where}: ${h.line.slice(0, 160)}`);
  if (o.lines) for (const l of res.lines.keys()) console.log(l);
  console.log(`audit: ${res.lines.size} distinct lines, ${res.hits.length} hit(s)`);
  return res.hits.length ? 1 : 0;
}

async function scrubCmd(o) {
  const target = o._[0];
  if (!target) throw new Error('usage: scrub.mjs <take-dir | capture.jsonl> [--config scrub.json] [--out FILE]');
  const isDir = fs.statSync(target).isDirectory();
  const dir = isDir ? target : path.dirname(target);
  const src = isDir ? path.join(dir, 'capture.jsonl') : target;
  const out = o.out || path.join(dir, 'capture.jsonl.gz');
  if (path.resolve(src) === path.resolve(out)) throw new Error('--out must differ from the input');
  const c = resolveConfig(loadConfig(o, dir));
  const gz = zlib.createGzip({ level: 9 });
  const ws = fs.createWriteStream(out + '.tmp');
  gz.pipe(ws);
  const kept = [];
  let n = 0;
  for await (const obj of readLines(src)) {
    const s = scrubLine(obj, c);
    if (!s) continue;
    if (!gz.write(JSON.stringify(s) + '\n')) await new Promise((r) => gz.once('drain', r));
    if (s.kind === 'frame' || s.kind === 'marker') kept.push(s);
    n++;
  }
  gz.end();
  await new Promise((r, j) => { ws.on('finish', r); ws.on('error', j); });
  fs.renameSync(out + '.tmp', out);
  console.log(`wrote ${out} (${(fs.statSync(out).size / 1024).toFixed(0)} KB, ${n} lines)`);
  return report(audit(kept, c), o);
}

async function auditCmd(o) {
  const target = o._[0];
  if (!target) throw new Error('usage: scrub.mjs audit <take-dir | file> [--config scrub.json] [--lines]');
  const isDir = fs.statSync(target).isDirectory();
  const dir = isDir ? target : path.dirname(target);
  const file = isDir ? [path.join(dir, 'capture.jsonl.gz'), path.join(dir, 'capture.jsonl')].find((f) => fs.existsSync(f)) : target;
  if (!file) throw new Error(`${target}: no capture.jsonl(.gz)`);
  const c = resolveConfig(loadConfig(o, dir));
  const objs = [];
  for await (const obj of readLines(file)) if (obj.kind === 'frame' || obj.kind === 'marker') objs.push(obj);
  console.log(`auditing ${file}`);
  return report(audit(objs, c), o);
}

function opts(argv) {
  const o = { _: [] };
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a === '--lines') o.lines = true;
    else if (a.startsWith('--')) o[a.slice(2)] = argv[++i];
    else o._.push(a);
  }
  return o;
}

const isMain = process.argv[1] && pathToFileURL(fs.realpathSync(process.argv[1])).href === import.meta.url;
if (isMain) {
  if (process.argv.slice(2).some((a) => a === '--help' || a === '-h')) {
    process.stdout.write(fs.readFileSync(new URL(import.meta.url), 'utf8').split('*/')[0]
      .replace(/^#!.*\n/, '').replace(/^\/\*\*\n|^ \* ?/gm, '').trimEnd() + '\n');
    process.exit(0);
  }
  const argv = process.argv.slice(2);
  const run = argv[0] === 'audit' ? auditCmd(opts(argv.slice(1))) : scrubCmd(opts(argv));
  run.then((c) => process.exit(c), (e) => { console.error(`scrub: ${e.message}`); process.exit(2); });
}
