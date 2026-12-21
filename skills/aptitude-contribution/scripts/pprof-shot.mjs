#!/usr/bin/env node
/**
 * pprof-shot: screenshot pprof's own diff flame graph, with the root box hovered so the top-right
 * corner shows "base → new" totals instead of pprof's combined-width total (e.g. 176.8%).
 *
 *   node pprof-shot.mjs --base main.pb.gz --new pr.pb.gz --out diff.png [--height 240]
 *                       [--sample tokens] [--width 1400] [-- <extra go tool pprof flags>]
 *
 * --height is the page height in CSS pixels: raise it until the deepest row shows, lower it to
 * crop empty space. Output is at deviceScaleFactor 2. Prints the hovered corner text, e.g.
 * "27002 (100%) 🠆 20739 (76.8%)" (totals over all sessions in each profile).
 * Needs `go` (for `go tool pprof`) and Chrome; set CHROME to its binary if it is not at the macOS
 * default path. Uses Chrome's DevTools protocol over the WebSocket built into Node 22+.
 */
import { spawn } from 'node:child_process';
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';

const argv = process.argv.slice(2);
if (argv.includes('--help') || argv.length === 0) {
  console.log((await import('node:fs')).readFileSync(new URL(import.meta.url), 'utf8').split('*/')[0]);
  process.exit(0);
}
const dash = argv.indexOf('--');
const extra = dash >= 0 ? argv.slice(dash + 1) : [];
const opts = { sample: 'tokens', height: '240', width: '1400' };
for (let i = 0; i < (dash >= 0 ? dash : argv.length); i += 2) opts[argv[i].replace(/^--/, '')] = argv[i + 1];
if (!opts.new || !opts.out) {
  console.error('pprof-shot: --new and --out are required (see --help)');
  process.exit(2);
}

const chromeBin = process.env.CHROME || '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const port = 18000 + Math.floor(Math.random() * 1000);
const cdpPort = port + 1000;
const profileDir = mkdtempSync(path.join(tmpdir(), 'pprof-shot-'));

const pprofArgs = ['tool', 'pprof', '-no_browser', `-http=127.0.0.1:${port}`, `-sample_index=${opts.sample}`, ...extra];
if (opts.base) pprofArgs.push(`-diff_base=${opts.base}`);
pprofArgs.push(opts.new);
const pprof = spawn('go', pprofArgs, { stdio: 'ignore' });
const chrome = spawn(chromeBin, ['--headless', '--disable-gpu', '--hide-scrollbars',
  `--remote-debugging-port=${cdpPort}`, `--user-data-dir=${profileDir}`, 'about:blank'], { stdio: 'ignore' });
const done = async (code) => {
  pprof.kill();
  chrome.kill();
  await sleep(500); // let Chrome let go of its profile dir
  try { rmSync(profileDir, { recursive: true, force: true }); } catch {}
  process.exit(code);
};

try {
  const url = `http://127.0.0.1:${port}/ui/flamegraph`;
  for (let i = 0; ; i++) {
    try { if ((await fetch(url)).ok) break; } catch {}
    if (i > 80) throw new Error('pprof did not start (check the profile paths and flags)');
    await sleep(250);
  }
  let ws;
  for (let i = 0; !ws; i++) {
    try {
      const page = (await (await fetch(`http://127.0.0.1:${cdpPort}/json`)).json()).find((t) => t.type === 'page');
      if (page) ws = new WebSocket(page.webSocketDebuggerUrl);
    } catch {}
    if (!ws) { if (i > 80) throw new Error(`Chrome did not start (${chromeBin})`); await sleep(250); }
  }
  await new Promise((r) => (ws.onopen = r));
  let id = 0;
  const pending = new Map();
  ws.onmessage = (m) => { const d = JSON.parse(m.data); pending.get(d.id)?.(d.result); pending.delete(d.id); };
  const cmd = (method, params = {}) => new Promise((r) => { pending.set(++id, r); ws.send(JSON.stringify({ id, method, params })); });

  await cmd('Emulation.setDeviceMetricsOverride', { width: Number(opts.width), height: Number(opts.height), deviceScaleFactor: 2, mobile: false });
  await cmd('Page.enable');
  await cmd('Page.navigate', { url });
  await sleep(2500);
  // pprof fills its corner on `mouseenter` of a box; fire its own handler on the root (top, widest).
  const hovered = await cmd('Runtime.evaluate', {
    returnByValue: true,
    expression: `(() => {
      const boxes = [...document.querySelectorAll('.boxbg')];
      const r = (e) => e.getBoundingClientRect();
      boxes.sort((a, b) => r(a).top - r(b).top || r(b).width - r(a).width);
      boxes[0]?.dispatchEvent(new MouseEvent('mouseenter'));
      return document.getElementById('current-details-right')?.innerText || '';
    })()`,
  });
  await sleep(300);
  const shot = await cmd('Page.captureScreenshot', { format: 'png' });
  writeFileSync(opts.out, Buffer.from(shot.data, 'base64'));
  ws.close();
  console.log(hovered?.result?.value || '(no corner text)');
  await done(0);
} catch (e) {
  console.error(`pprof-shot: ${e.message}`);
  await done(1);
}
