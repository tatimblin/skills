// The prompt-suggestion rule clears Claude Code's dim placeholder, never text the person typed.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { isSuggestion, setsDim } from '../scrub.mjs';

const E = '\x1b';

test('dim placeholder after an empty caret is a suggestion', () => {
  assert.equal(isSuggestion(`${E}[39m❯ ${E}[2mTry "how do I log an error?"${E}[0m`), true);
  assert.equal(isSuggestion(`❯ ${E}[0;2mTry something`), true);
});

test('typed text in a truecolor or 256 colour is not a suggestion (the 2 of 38;2 is not dim)', () => {
  assert.equal(isSuggestion(`${E}[39m❯ ${E}[38;2;177;185;249m/room${E}[39m`), false);
  assert.equal(isSuggestion(`❯ ${E}[38;5;2m/room`), false);
  assert.equal(isSuggestion(`❯ /room`), false);
  assert.equal(isSuggestion(`❯ `), false);
});

test('setsDim reads parameters, not digits', () => {
  assert.equal(setsDim('2'), true);
  assert.equal(setsDim('1;2'), true);
  assert.equal(setsDim('38;2;177;185;249'), false);
  assert.equal(setsDim('48;5;2'), false);
  assert.equal(setsDim('38;2;2;2;2;2'), true);
});
