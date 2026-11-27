/**
 * claude-code: the Claude Code layer over take.mjs, for stories that record `claude` in a pane. Node built-ins only.
 *
 *   import { ready, slash, quit, BUSY } from './claude-code.mjs';
 *   await ready(take, 'main');            // answers "trust this folder" with Yes, waits for the prompt
 *   await slash(take, 'main', '/help');   // types it (rhythm), Enter, and Enter again if the menu took the first
 *   await take.waitIdle('main', 2, { busy: BUSY });
 *   await quit(take, 'main');             // /exit, then Ctrl-C twice if it is still running
 *   await caretTo(take, 'main', /Submit/); // move a card's ❯ onto a row by arrows
 *   await waitThrough(take, 'main', /Done/, { why: 'no need, read the code' });   // declining prompts on the way
 *
 * The pane runs the person's own `claude` with their normal config. Never pass --model from a story.
 *
 * A library, not a command: import it from a story. `node claude-code.mjs --help` prints this (exit 0); any other
 * invocation prints a one-line usage (exit 2).
 */
import fs from 'node:fs';
import { pathToFileURL } from 'node:url';

/** Claude Code is working (a model turn or a tool): the status row says so. */
export const BUSY = /esc to interrupt/i;
/** The prompt is up: the input caret and one of the footer hints. */
export const READY = /(\? for shortcuts|for shortcuts|shift\+tab|mode on|Try ")/i;
const TRUST = /trust (?:this|the files in this) folder/i;
const TRUST_YES = /Yes, I trust (?:this folder|the files)/;
const CARET = /^\s*❯/;
/** A tool permission prompt ("Do you want to proceed?", "Do you want to make this edit to x?"). */
export const ASKS = /Do you want to [^\n?]*\?/;
/** The row a card's caret is on: a numbered option or Submit. */
const CARD_CARET = /^\s*❯\s*(\d+\.|Submit)/;

/**
 * Wait until Claude Code shows its prompt. The trust dialog is answered "Yes, I trust this folder" explicitly (the
 * caret is moved onto that row first); any other first-run dialog is never answered blindly: the wait times out
 * and the take aborts with the screen in the error.
 */
export async function ready(take, name, { timeout = 90 } = {}) {
  let trusted = false;
  const t0 = Date.now();
  for (;;) {
    const p = take.text(name);
    if (TRUST.test(p) && TRUST_YES.test(p)) {
      const lines = p.split('\n');
      const cur = lines.findIndex((l) => CARET.test(l));
      const yes = lines.findIndex((l) => TRUST_YES.test(l));
      if (cur === yes) { await take.keys(name, 'Enter'); trusted = true; await take.sleep(1500); continue; }
      await take.keys(name, cur > yes ? 'Up' : 'Down');
      await take.sleep(300);
      continue;
    }
    if (/❯/.test(p) && READY.test(p) && !BUSY.test(p)) break;
    if (Date.now() - t0 > timeout * 1000) {
      throw new Error(`${name}: claude not ready after ${timeout}s\n--- ${name} now:\n${p.replace(/\s+$/, '')}`);
    }
    await take.sleep(300);
  }
  return { trusted };
}

/** The input line: the last ❯ row right under a ──── rule (submitted prompts also show as ❯ rows). */
export function inputLine(text) {
  const rows = text.split('\n');
  return rows.filter((l, i) => CARET.test(l) && i > 0 && /^\s*─{10,}/.test(rows[i - 1] ?? '')).at(-1) ?? '';
}

/**
 * Type a slash command with the rhythm model, then Enter. The "/" menu may take the first Enter as "accept the
 * completion"; if the command is still on the input line a moment later, Enter again.
 */
export async function slash(take, name, cmd, rhythm = {}) {
  await take.type(name, cmd, rhythm);
  await take.sleep(350);
  await take.keys(name, 'Enter');
  await take.sleep(900);
  const head = cmd.split(' ')[0].replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  if (new RegExp(`❯\\s*${head}`).test(inputLine(take.text(name)))) await take.keys(name, 'Enter');
}

/** Leave Claude Code: /exit, then Ctrl-C twice if the pane is still alive. */
export async function quit(take, name, { timeout = 15 } = {}) {
  await slash(take, name, '/exit');
  try {
    await take.waitExit(name, { timeout: Math.min(5, timeout) });
  } catch {
    await take.keys(name, 'C-c', 'C-c', { gap: 300 });
    await take.waitExit(name, { timeout });
  }
}

/**
 * Move a card's caret (❯) onto the last row matching `re`, by arrow keys. Throws, with the screen, when no row
 * matches or the caret never gets there.
 */
export async function caretTo(take, name, re, { gap = 260, tries = 12 } = {}) {
  for (let i = 0; i < tries; i++) {
    const rows = take.text(name).split('\n');
    const cur = rows.findLastIndex((l) => CARD_CARET.test(l));
    const want = rows.findLastIndex((l) => re.test(l));
    if (want < 0) throw new Error(`${name}: no row ${re}\n${take.text(name)}`);
    if (cur === want) return;
    await take.keys(name, cur < 0 || cur < want ? 'Down' : 'Up', { gap });
  }
  throw new Error(`${name}: caret never reached ${re}\n${take.text(name)}`);
}

/**
 * Decline a tool permission prompt; never allow it. With `why`, the caret goes onto "No", Tab opens the reason
 * field, the reason is typed and sent, so Claude carries on with it; without, Escape. Marks `declined-<name>`.
 */
export async function decline(take, name, why) {
  if (why) {
    await caretTo(take, name, /^\s*❯?\s*\d\.\s*No\b/);
    await take.keys(name, 'Tab');
    await take.sleep(500);
    await take.type(name, why, { thinking: 0 });
    await take.sleep(300);
    await take.keys(name, 'Enter');
  } else {
    await take.keys(name, 'Escape');
  }
  take.mark(`declined-${name}`, 'a tool prompt declined');
  await take.sleep(1500);
}

/** Wait for `re` on the pane, declining every permission prompt (ASKS) on the way. */
export async function waitThrough(take, name, re, { timeout = 300, why = 'no need, work from the code', asks = ASKS } = {}) {
  const t0 = Date.now();
  for (;;) {
    const p = take.text(name);
    if (re.test(p)) return;
    if (asks.test(p)) {
      await decline(take, name, why);
      continue;
    }
    if (Date.now() - t0 > timeout * 1000) throw new Error(`${name}: no ${re} after ${timeout}s\n${p}`);
    await take.sleep(400);
  }
}

const isMain = process.argv[1] && pathToFileURL(fs.realpathSync(process.argv[1])).href === import.meta.url;
if (isMain) {
  if (process.argv.slice(2).some((a) => a === '--help' || a === '-h')) {
    process.stdout.write(fs.readFileSync(new URL(import.meta.url), 'utf8').split('*/')[0]
      .replace(/^#!.*\n/, '').replace(/^\/\*\*\n|^ \* ?/gm, '').trimEnd() + '\n');
    process.exit(0);
  }
  process.stderr.write('claude-code.mjs is a library: import { ready, slash, quit, … } from it in a story (--help)\n');
  process.exit(2);
}
