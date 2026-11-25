/**
 * The guide palette: pure primaries by role on the films' black ground, chosen once for every thumbnail.
 * blue = the subject (what the shot is about), red = what moves or changes in this primitive,
 * yellow = text placeholders, greys = chrome and containers.
 */
export const G = {
  blue: '#1f5cff',
  red: '#ff2a2a',
  yellow: '#ffd400',
  black: '#000000',
  chrome: '#1c1c1e',
  chrome2: '#2d2d2f',
  chrome3: '#6b6b70',
} as const;

/** A guide frame: 16:9 panels are 1920 x 1080, vertical ones 1080 x 1920; strips render at 1/6 scale. */
export const PANEL = { w: 1920, h: 1080 } as const;
export const VPANEL = { w: 1080, h: 1920 } as const;
export const GAP = 36;
export const SCALE = 1 / 6;
