/**
 * The key contract: which physical key a stroke is, as a W3C KeyboardEvent.code. Pure, no imports, no framework.
 * Anything that knows what was typed (a script, a recorder, a text reveal) hands keyboard-sounds `KeyStroke[]`.
 */

// <KeyStroke>
/** One key press. `code` is a W3C KeyboardEvent.code ('KeyA', 'Digit1', 'Space', 'Enter', 'Backspace', 'Tab', 'ArrowUp', 'Escape', 'Home', 'End', 'PageUp', 'PageDown', 'Delete', ...) or 'Unidentified'. `key` is the original name, for debugging. Give `frame` (with an fps) or `t` (seconds). `hold` is how long the key stayed down, press to release, in milliseconds (a held arrow's whole hold); without it the player picks a dwell. */
export type KeyStroke = { frame?: number; t?: number; code: string; key?: string; hold?: number };
// </KeyStroke>

/** Characters that are not a letter or digit, by the US-layout key they are typed on (a shifted symbol shares its key). */
export const CHAR_CODES: Readonly<Record<string, string>> = {
  ' ': 'Space', '\n': 'Enter', '\t': 'Tab', '\b': 'Backspace',
  '`': 'Backquote', '~': 'Backquote', '-': 'Minus', '_': 'Minus', '=': 'Equal', '+': 'Equal',
  '[': 'BracketLeft', '{': 'BracketLeft', ']': 'BracketRight', '}': 'BracketRight', '\\': 'Backslash', '|': 'Backslash',
  ';': 'Semicolon', ':': 'Semicolon', "'": 'Quote', '"': 'Quote', ',': 'Comma', '<': 'Comma', '.': 'Period',
  '>': 'Period', '/': 'Slash', '?': 'Slash',
  '!': 'Digit1', '@': 'Digit2', '#': 'Digit3', '$': 'Digit4', '%': 'Digit5', '^': 'Digit6', '&': 'Digit7',
  '*': 'Digit8', '(': 'Digit9', ')': 'Digit0',
};

/**
 * The KeyboardEvent.code a character is typed with on a US keyboard, or null when no key types it (an emoji, an
 * accented letter, more than one character). '\n' is Enter, '\t' Tab, '\b' Backspace, ' ' Space.
 */
export function codeForChar(ch: string): string | null {
  if (/^[a-z]$/i.test(ch)) return `Key${ch.toUpperCase()}`;
  if (/^[0-9]$/.test(ch)) return `Digit${ch}`;
  return CHAR_CODES[ch] ?? null;
}
