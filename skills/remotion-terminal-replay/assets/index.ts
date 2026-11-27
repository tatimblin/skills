/**
 * remotion-terminal-replay's public surface: import from here (`./replay`), not from the files behind it. Everything
 * else in assets/ is internal and may change in a minor version. Signatures and the capture format are in
 * references/api.md.
 *
 * Needs react, remotion and @remotion/fonts. The pure pieces (capture, edl, keystrokes) import neither, so node
 * scripts and tests can load those files directly.
 */

// the take: parse a capture, load it, read a screen
export { parseTake, loadTake, fetchTakeText, frameAt, frameText } from './capture';
export type { Take, Meta, SessionMeta, Frame, Key, Marker } from './capture';
export { useTake } from './useTake';
export type { UseTakeOptions } from './useTake';

// the edit: which stretches play, how fast, and where things are on screen
export { resolveAnchor, resolveEdit, segmentAt, sourceTime, outputFrame, anchorFrame, findRow, rowAt, followRow } from './edl';
export type { Anchor, Segment, Edit, ResolvedSegment, ResolvedEdit, RowMatch, FollowRowOptions } from './edl';

// the keys, for key sounds
export { keystrokes, codeForKey, TMUX_CODE } from './keystrokes';
export type { KeyStroke, Keystrokes, KeystrokeOptions } from './keystrokes';

// drawing
export { TerminalScreen, gridFor, fitGrid, MONO_DEFAULT } from './TerminalScreen';
export type { TerminalScreenProps, Grid, Schedule } from './TerminalScreen';
export { SpeedBadge } from './SpeedBadge';
export type { SpeedBadgeColors } from './SpeedBadge';
export { THEME } from './ansi';
export type { Theme } from './ansi';
export { loadFonts, MONO, SANS } from './fonts/fonts';
