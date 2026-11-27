#!/usr/bin/env node
/**
 * explore: drive a take by hand before writing its story. The story sets the panes up, then hands them to explore(),
 * which runs each line of JavaScript appended to <dir>/cmd.txt and writes every pane's text to <dir>/<session>.txt
 * after each line (and every 300 ms between). One model turn of exploring finds pane sizes, menus, prompts and
 * flows that would otherwise cost a take each. Node built-ins only.
 *
 * In a story (run it with take.mjs as usual; the exploration is recorded, so at.mjs can read it after):
 *
 *   import { explore } from '/path/to/remotion-terminal-replay/scripts/explore.mjs';
 *   import { ready } from '/path/to/remotion-terminal-replay/scripts/claude-code.mjs';
 *   export const config = { sessions: { main: { size: '120x36', cwd, cmd: ['claude'] } } };
 *   export default async (take) => { await ready(take, 'main'); await explore(take, { dir: 'out/explore' }); };
 *
 * From another shell, one line at a time; each prints its result and every pane:
 *
 *   node explore.mjs send out/explore "await cc.slash(take, 'main', '/help'); await take.waitPaint('main')"
 *   node explore.mjs send out/explore "snap('help')"        # keeps every pane as help-<session>.txt (and .ansi)
 *   node explore.mjs end out/explore                         # ends the story; the take finalises
 *
 * In scope for each line: take, cc (claude-code.mjs), fs, dir, and snap(label).
 *
 * Usage:
 *   node explore.mjs send <dir> "<one line of JS>"   run it in the story; prints ok:/ERR, then every pane
 *   node explore.mjs end <dir>                        end the exploration (the story returns)
 *   node explore.mjs --help
 * Exit codes: 0 the line ran (its own error, if any, is printed as ERR); 1 no exploration running in <dir>, or no
 *   result within 300 s; 2 usage.
 */
import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import * as cc from './claude-code.mjs';

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const AsyncFunction = (async () => {}).constructor;

/** Run lines from <dir>/cmd.txt against the take until a line reads END. */
export async function explore(take, { dir, poll = 300 } = {}) {
  dir = path.resolve(dir);
  fs.mkdirSync(dir, { recursive: true });
  const names = Object.keys(take.specs);
  const cmdf = path.join(dir, 'cmd.txt');
  const logf = path.join(dir, 'log.txt');
  const dump = () => { for (const n of names) fs.writeFileSync(path.join(dir, n + '.txt'), take.text(n)); };
  const snap = (label) => {
    for (const n of names) {
      fs.writeFileSync(path.join(dir, `${label}-${n}.txt`), take.text(n));
      fs.writeFileSync(path.join(dir, `${label}-${n}.ansi`), take.tmux('capture-pane', '-e', '-p', '-t', take._target(n)));
    }
  };
  fs.writeFileSync(cmdf, '');
  fs.writeFileSync(logf, '');
  fs.writeFileSync(path.join(dir, 'sessions.json'), JSON.stringify(names) + '\n');
  dump();
  let done = 0;
  for (;;) {
    const lines = fs.readFileSync(cmdf, 'utf8').split('\n').filter(Boolean);
    while (done < lines.length) {
      const l = lines[done++];
      if (l === 'END') {
        fs.appendFileSync(logf, 'end\n');
        return;
      }
      try {
        const r = await new AsyncFunction('take', 'cc', 'fs', 'dir', 'snap', l)(take, cc, fs, dir, snap);
        fs.appendFileSync(logf, `ok: ${l}${r === undefined ? '' : ' => ' + JSON.stringify(r)}\n`);
      } catch (e) {
        fs.appendFileSync(logf, `ERR ${l}: ${e.message.split('\n')[0]}\n`);
      }
      dump();
    }
    await sleep(poll);
    dump();
  }
}

/** Append one line to cmd.txt and wait for its log entry. */
async function send(dir, line, timeout = 300) {
  const logf = path.join(dir, 'log.txt');
  if (!fs.existsSync(logf)) throw new Error(`${dir}: no exploration running (no log.txt)`);
  if (line.includes('\n')) throw new Error('one line per command');
  const before = fs.readFileSync(logf, 'utf8').split('\n').filter(Boolean).length;
  fs.appendFileSync(path.join(dir, 'cmd.txt'), line + '\n');
  const t0 = Date.now();
  for (;;) {
    const log = fs.readFileSync(logf, 'utf8').split('\n').filter(Boolean);
    if (log.length > before) return log.slice(before).join('\n');
    if (Date.now() - t0 > timeout * 1000) throw new Error(`no result after ${timeout}s`);
    await sleep(200);
  }
}

const isMain = process.argv[1] && pathToFileURL(fs.realpathSync(process.argv[1])).href === import.meta.url;
if (isMain) {
  if (process.argv.slice(2).some((a) => a === '--help' || a === '-h')) {
    process.stdout.write(fs.readFileSync(new URL(import.meta.url), 'utf8').split('*/')[0]
      .replace(/^#!.*\n/, '').replace(/^\/\*\*\n|^ \* ?/gm, '').trimEnd() + '\n');
    process.exit(0);
  }
  const [cmd, dir, ...rest] = process.argv.slice(2);
  const usage = 'usage: explore.mjs send <dir> "<one line of JS>" | explore.mjs end <dir>\n';
  if (!dir || !['send', 'end'].includes(cmd) || (cmd === 'send' && !rest.length)) {
    process.stderr.write(usage);
    process.exit(2);
  }
  send(path.resolve(dir), cmd === 'end' ? 'END' : rest.join(' ')).then((r) => {
    console.log(r);
    if (cmd === 'send') {
      for (const n of JSON.parse(fs.readFileSync(path.join(dir, 'sessions.json'), 'utf8'))) {
        console.log(`--- ${n}\n${fs.readFileSync(path.join(dir, n + '.txt'), 'utf8').replace(/\s+$/, '')}`);
      }
    }
  }, (e) => {
    process.stderr.write(`explore: ${e.message}\n`);
    process.exit(1);
  });
}
