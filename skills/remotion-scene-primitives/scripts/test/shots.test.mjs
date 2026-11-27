/**
 * Every shot in assets/shots must be in motion at the cut: motionReport() on its view() with default props passes.
 * end-card and title-card are exempt: their start is the beat (a card resolving out of black), so they begin at
 * rest on purpose. They are still sampled, to keep their view() honest about everything else.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readdirSync } from 'node:fs';
import { asset } from './ts-assets.mjs';

const { motionReport, formatReport } = await asset('audit.ts');
const EXEMPT = new Set(['end-card', 'title-card']); // their start is the beat
const FPS = 30;
const dir = new URL('../../assets/shots/', import.meta.url);
const views = readdirSync(dir).filter((f) => f.endsWith('.view.ts')).sort();

test('there are shots', () => assert.ok(views.length > 0));

for (const file of views) {
  const slug = file.replace(/\.view\.ts$/, '');
  test(`${slug} cuts into motion`, async () => {
    const m = await asset(`shots/${file}`);
    assert.equal(typeof m.view, 'function', `${file} exports view()`);
    assert.ok(m.defaults && m.defaults.seconds > 0 && typeof m.defaults.lead === 'number', `${file} exports defaults with seconds and lead`);
    const v0 = m.view(m.defaults.lead, m.defaults);
    assert.ok(Array.isArray(v0.layers), 'view() returns layers');
    const r = motionReport((t) => m.view(t, m.defaults), { frames: Math.round(m.defaults.seconds * FPS), fps: FPS, lead: m.defaults.lead });
    if (EXEMPT.has(slug)) return;
    assert.ok(m.defaults.lead > 0, `${slug} defaults to a lead`);
    assert.ok(r.ok, `${slug}\n${formatReport(r)}`);
  });
}
