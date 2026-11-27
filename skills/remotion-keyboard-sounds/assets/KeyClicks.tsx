import React from 'react';
import { Audio } from '@remotion/media';
import { Sequence, random, staticFile, useVideoConfig } from 'remotion';

const NAMED: Record<string, string> = {
  ' ': 'Space', '\n': 'Enter', '\t': 'Tab', '/': 'Slash', '\\': 'Backslash', '.': 'Period', ',': 'Comma',
  ';': 'Semicolon', ':': 'Semicolon', "'": 'Quote', '"': 'Quote', '-': 'Minus', '_': 'Minus', '=': 'Equal',
  '+': 'Equal', '[': 'BracketLeft', ']': 'BracketRight', '{': 'BracketLeft', '}': 'BracketRight',
  '`': 'Backquote', '~': 'Backquote', '!': 'Digit1', '@': 'Digit2', '#': 'Digit3', '$': 'Digit4', '%': 'Digit5',
  '^': 'Digit6', '&': 'Digit7', '*': 'Digit8', '(': 'Digit9', ')': 'Digit0', '?': 'Slash', '<': 'Comma',
  '>': 'Period', '|': 'Backslash', '\b': 'Backspace',
  // Named keys, as remotion-terminal-replay's keystrokes() writes them: TUI films are mostly these.
  '↑': 'ArrowUp', '↓': 'ArrowDown', '←': 'ArrowLeft', '→': 'ArrowRight', '⎋': 'Escape', '⇱': 'Home',
  '⇲': 'End', '⇞': 'PageUp', '⇟': 'PageDown', '⌦': 'Delete',
};

/** The physical key a character is typed on (a shifted symbol shares its key; '\b' is backspace). */
export function keyCode(ch: string): string {
  if (/^[a-z]$/i.test(ch)) return `Key${ch.toUpperCase()}`;
  if (/^[0-9]$/.test(ch)) return `Digit${ch}`;
  return NAMED[ch] ?? 'KeyJ';
}

type Props = {
  /** The frame each keystroke lands (e.g. from typingFrames), one per character of `text`. */
  at: number[];
  /** What was typed: picks each stroke's key, so a space gets the spacebar and '\n' the return key. */
  text: string;
  /** The folder cut-pack.mjs wrote, under public/: e.g. 'sfx/keys/topre-purple-hybrid-pbt'. */
  pack: string;
  /** Mix level of the strokes, 0–1. */
  volume?: number;
  /** Press-to-release time in ms, [min, max]. */
  hold?: [number, number];
  seed?: string;
};

/**
 * Recorded mechanical key sounds, frame-exact: each keystroke plays its own key's press on its frame and the key's
 * release a moment later, so typing has a real keyboard's press/release rhythm and never repeats one sample.
 * Hold times and levels vary a little from `random(seed)`, so every render is the same.
 */
export const KeyClicks: React.FC<Props> = ({ at, text, pack, volume = 0.7, hold = [60, 100], seed = 'keys' }) => {
  const { fps } = useVideoConfig();
  const chars = [...text];
  const clips: { frame: number; src: string; volume: number }[] = [];
  at.forEach((frame, i) => {
    const code = keyCode(chars[i] ?? 'j');
    const r = (k: string) => random(`${seed}-${i}-${k}`);
    const level = volume * (code === 'Space' || code === 'Enter' ? 1 : 0.8 + r('level') * 0.2);
    const held = Math.max(1, Math.round(((hold[0] + r('hold') * (hold[1] - hold[0])) / 1000) * fps));
    clips.push({ frame, src: `${pack}/${code}-down.wav`, volume: level });
    clips.push({ frame: frame + held, src: `${pack}/${code}-up.wav`, volume: level * 0.8 });
  });
  return (
    <>
      {clips.map((c, i) => (
        <Sequence key={i} from={c.frame} durationInFrames={Math.ceil(fps / 3)} name={`key ${i + 1}`} layout="none">
          <Audio src={staticFile(c.src)} volume={c.volume} />
        </Sequence>
      ))}
    </>
  );
};
