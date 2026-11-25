/**
 * claude-code: the Claude Code layer over take.mjs, for stories that record `claude` in a pane. Node built-ins only.
 *
 *   import { ready, slash, quit, BUSY } from './claude-code.mjs';
 *   await ready(take, 'main');            // answers "trust this folder" with Yes, waits for the prompt
 *   await slash(take, 'main', '/help');   // types it (rhythm), Enter, and Enter again if the menu took the first
 *   await take.waitIdle('main', 2, { busy: BUSY });
 *   await quit(take, 'main');             // /exit, then Ctrl-C twice if it is still running
 *
 * The pane runs the person's own `claude` with their normal config. Never pass --model from a story.
 */

/** Claude Code is working (a model turn or a tool): the status row says so. */
export const BUSY = /esc to interrupt/i;
/** The prompt is up: the input caret and one of the footer hints. */
export const READY = /(\? for shortcuts|for shortcuts|shift\+tab|mode on|Try ")/i;
const TRUST = /trust (?:this|the files in this) folder/i;
const TRUST_YES = /Yes, I trust (?:this folder|the files)/;
const CARET = /^\s*❯/;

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
