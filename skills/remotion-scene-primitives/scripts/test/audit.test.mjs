import { test } from 'node:test';
import assert from 'node:assert/strict';
import { asset } from './ts-assets.mjs';

const { motionReport } = await asset('audit.ts');
const { approach, shotTime } = await asset('path.ts');

const cam = (t) => ({ x: 100 + 40 * t, y: 0, zoom: 1, tilt: 20, turn: -10, yaw: 0 });
const run = (view, lead = 1) => motionReport(view, { frames: 90, fps: 30, lead });
const checks = (r) => r.findings.map((f) => f.check).sort();

test('shotTime puts frame 0 a second into the action', () => {
  assert.equal(shotTime(0, 30), 1);
  assert.equal(shotTime(30, 30, 0), 1);
});

test('a scene in motion at the cut passes', () => {
  const r = run((t) => ({ pose: cam(t), layers: [{ id: 'win', x: 300 * approach(t, 0, 0.6), y: 10 * t }] }));
  assert.ok(r.ok, r.findings.map((f) => f.detail).join('\n'));
});

test('the paused-scene bug: a window that waits for the camera fails', () => {
  const r = run((t) => ({ pose: cam(t), layers: [{ id: 'win', x: 0, y: 0 }] }));
  assert.deepEqual(checks(r), ['static']);
});

test('an object eased from rest at frame 0 fails start-at-rest', () => {
  const r = run((t) => ({ layers: [{ id: 'win', x: 100 * (t - 1) ** 2, y: 0 }] }));
  assert.ok(checks(r).includes('start-at-rest'));
});

test('a reversal, a second move and a rigid pair are each caught', () => {
  assert.ok(checks(run((t) => ({ layers: [{ id: 'a', x: Math.sin(t * 2), y: t }] }))).includes('reversal'));
  const twoMoves = (t) => ({ layers: [{ id: 'a', x: t < 2 ? t : t > 2.5 ? t - 0.5 : 2, y: 0 }] });
  assert.ok(checks(run(twoMoves)).includes('moves'));
  const rigid = run((t) => ({ layers: [{ id: 'a', x: t * 9, y: 0 }, { id: 'b', x: 50 + t * 9, y: 4 }] }));
  assert.deepEqual(rigid.rigid, [['a', 'b']]);
});

test('reveals may rest, but one must be in flight at the cut', () => {
  const rows = (start) => (t) => ({ layers: [0, 1, 2].map((i) => ({ id: `r${i}`, x: 0, y: 8 * (1 - approach(t, start + i * 0.3, 0.1)), opacity: approach(t, start + i * 0.3, 0.1), kind: 'reveal' })) });
  assert.ok(run(rows(0.5)).ok);
  assert.deepEqual(checks(run(rows(3))), ['content-paused']);
});

test('a camera key on a beat is check 7', () => {
  const kinked = (t) => ({ pose: { ...cam(t), x: t < 2 ? 40 * t : 80 + 120 * (t - 2) }, layers: [] });
  assert.ok(checks(motionReport(kinked, { frames: 90, fps: 30, lead: 1, beats: [2] })).includes('camera-on-beat'));
  assert.ok(motionReport(kinked, { frames: 90, fps: 30, lead: 1 }).kinks.length > 0);
});

// A recorded screen: a 30 Hz take shown at 60 fps, x = the index of the capture frame on screen.
const screen = (ticks, opts = {}) => (t) => ({ pose: cam(t), layers: [{ id: 'screen', kind: 'stepped', x: ticks(t), y: 0, ...opts }] });
const at60 = (view, more = {}) => motionReport(view, { frames: 180, fps: 60, lead: 1, ...more });

test('a 30 Hz screen at 60 fps is many moves as a reveal, but passes as stepped', () => {
  const ticks = (t) => Math.floor(t * 30 + 1e-9);
  // a missed capture tick (a 66 ms hold) splits the run of motion, as on a real take
  const missed = (t) => { const k = ticks(t); return k >= 50 && k < 52 ? 50 : k; };
  assert.ok(checks(at60((t) => ({ pose: cam(t), layers: [{ id: 'screen', kind: 'reveal', x: missed(t), y: 0 }] }))).includes('moves'));
  const r = at60(screen(missed));
  assert.ok(r.ok, r.findings.map((f) => f.detail).join('\n'));
  const s = r.layers[0];
  assert.equal(s.kind, 'stepped');
  assert.ok(Math.abs(s.hold - 66.7) < 1, `longest hold ${s.hold}`);
});

test('a stepped layer that holds past maxHold fails hold; the limit is configurable', () => {
  // the screen freezes on capture frame 60 from 2 s to 2.25 s (a 250 ms hold)
  const ticks = (t) => (t >= 2 && t < 2.25 ? 30 : Math.floor(t * 30) - (t >= 2.25 ? 7 : 0));
  const r = at60(screen(ticks));
  assert.deepEqual(checks(r), ['hold']);
  assert.ok(r.findings[0].detail.includes('limit 120 ms'));
  assert.ok(at60(screen(ticks), { maxHold: 300 }).ok);
  assert.ok(at60(screen(ticks, { maxHold: 300 })).ok, 'a per-layer maxHold overrides the default');
  assert.deepEqual(checks(at60(screen(ticks, { maxHold: 300 }), { maxHold: 50 })), [], 'the layer wins over the option');
});

test('a stepped screen that waits for the cut fails content-paused and hold', () => {
  const late = (t) => (t < 1.5 ? 0 : Math.floor((t - 1.5) * 30) + 1);
  assert.deepEqual(checks(at60(screen(late))), ['content-paused', 'hold']);
  assert.deepEqual(checks(at60(screen(late), { maxHold: 1000 })), ['content-paused']);
});

test('stepped layers are left out of the rigid check', () => {
  const ticks = (t) => Math.floor(t * 30);
  const r = at60((t) => ({ pose: cam(t), layers: [{ id: 'a', kind: 'stepped', x: ticks(t), y: 0 }, { id: 'b', kind: 'stepped', x: ticks(t) + 5, y: 0 }] }));
  assert.deepEqual(r.rigid, []);
  assert.ok(r.ok);
});

test('audit.ts imports only ./path, so it resolves when copied into a kit folder next to path.ts', async () => {
  const { readFileSync } = await import('node:fs');
  const src = readFileSync(new URL('../../assets/audit.ts', import.meta.url), 'utf8');
  const specs = [...src.matchAll(/^import[^'"]*['"]([^'"]+)['"]/gm)].map((m) => m[1]);
  assert.deepEqual(specs, ['./path']);
});
