import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { asset } from './ts-assets.mjs';

const { codeForChar } = await asset('keycodes.ts');

test('letters and digits', () => {
  assert.equal(codeForChar('a'), 'KeyA');
  assert.equal(codeForChar('Z'), 'KeyZ');
  assert.equal(codeForChar('7'), 'Digit7');
});

test('whitespace and control characters', () => {
  assert.equal(codeForChar(' '), 'Space');
  assert.equal(codeForChar('\n'), 'Enter');
  assert.equal(codeForChar('\t'), 'Tab');
  assert.equal(codeForChar('\b'), 'Backspace');
});

test('a shifted symbol shares its key', () => {
  const pairs = { '!': 'Digit1', '@': 'Digit2', ')': 'Digit0', '_': 'Minus', '+': 'Equal', '{': 'BracketLeft',
    '}': 'BracketRight', '|': 'Backslash', ':': 'Semicolon', '"': 'Quote', '<': 'Comma', '>': 'Period', '?': 'Slash',
    '~': 'Backquote', '/': 'Slash', '.': 'Period', ',': 'Comma', '-': 'Minus' };
  for (const [ch, code] of Object.entries(pairs)) assert.equal(codeForChar(ch), code, ch);
});

test('no key types it: null, and the 1.x glyphs are gone', () => {
  for (const ch of ['\u{1F600}', 'é', 'ab', '', '↑', '⎋', '⇱', '⌦']) assert.equal(codeForChar(ch), null, ch);
});

test('the KeyStroke block sits between its marker lines', () => {
  const src = readFileSync(new URL('../../assets/keycodes.ts', import.meta.url), 'utf8');
  const m = src.match(/^\/\/ <KeyStroke>\n([\s\S]*?)^\/\/ <\/KeyStroke>$/m);
  assert.ok(m, 'markers on their own lines');
  assert.match(m[1], /export type KeyStroke = \{ frame\?: number; t\?: number; code: string; key\?: string; hold\?: number \};/);
});
