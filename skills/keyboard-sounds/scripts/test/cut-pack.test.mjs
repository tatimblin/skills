import test from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const SCRIPT = fileURLToPath(new URL('../cut-pack.mjs', import.meta.url));
const MIX = fileURLToPath(new URL('../mix-keys.mjs', import.meta.url));
const hasFfmpeg = spawnSync('ffmpeg', ['-version']).status === 0;

// A synthetic pack: 1 s of audio, a 1 kHz tone from 0 to 0.3 s and from 0.55 to 0.75 s, silence elsewhere.
//   KeyA       press [0, 80], release [100, 180]   both loud
//   ArrowDown  press [200, 280], release [400, 410] the release is an empty 10 ms clip (as matcha's was)
//   KeyB       press [600, 610]                     loud but 10 ms: short; press only, so a made-up silent release
//   KeyJ       press [20, 100], release [120, 200]  the fallback
test('cut-pack warns about silent and short clips and records them in keys.json', { skip: !hasFfmpeg && 'needs ffmpeg' }, () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'ks-cut-'));
  const src = path.join(dir, 'src');
  fs.mkdirSync(src);
  const gen = spawnSync('ffmpeg', ['-loglevel', 'error', '-y', '-f', 'lavfi', '-i', 'sine=f=1000:d=1:r=48000',
    '-af', "volume='if(lt(t,0.3)+between(t,0.55,0.75),0.5,0)':eval=frame", path.join(src, 'audio.wav')]);
  assert.equal(gen.status, 0, String(gen.stderr));
  fs.writeFileSync(path.join(src, 'config.json'), JSON.stringify({
    name: 'Synthetic', audio_file: 'audio.wav', definition_method: 'single',
    defines: {}, definitions: { KeyA: { timing: [[0, 80], [100, 180]] }, ArrowDown: { timing: [[200, 280], [400, 410]] }, KeyB: { timing: [[600, 610]] }, KeyJ: { timing: [[20, 100], [120, 200]] } },
  }));
  const out = path.join(dir, 'out');
  const r = spawnSync(process.execPath, [SCRIPT, '--dir', src, 'synth', '--out', out], { encoding: 'utf8' });
  assert.equal(r.status, 0, r.stderr);
  assert.match(r.stderr, /ArrowDown-up is silent/);
  assert.match(r.stderr, /KeyB-down is only 10\.\d ms/);
  assert.doesNotMatch(r.stderr, /KeyA|KeyJ|KeyB-up/, 'loud clips and a press-only key\'s release do not warn');
  const meta = JSON.parse(fs.readFileSync(path.join(out, 'synth', 'keys.json'), 'utf8'));
  assert.deepEqual(meta.silent.sort(), ['ArrowDown-up', 'KeyB-up']);
  assert.deepEqual(meta.short, ['KeyB-down']);

  // mix-keys reads `silent`: ArrowDown plays its press and no release
  const strokes = path.join(dir, 'strokes.json');
  fs.writeFileSync(strokes, JSON.stringify({ strokes: [{ t: 0, code: 'ArrowDown' }, { t: 0.5, code: 'KeyA' }] }));
  const m = spawnSync(process.execPath, [MIX, '--pack', path.join(out, 'synth'), '--strokes', strokes, '--out', path.join(dir, 'k.wav'), '--dry-run'], { encoding: 'utf8' });
  assert.equal(m.status, 0, m.stderr);
  assert.match(m.stdout, /ArrowDown-down\.wav/);
  assert.doesNotMatch(m.stdout, /ArrowDown-up\.wav/);
  assert.match(m.stdout, /KeyA-up\.wav/);
  fs.rmSync(dir, { recursive: true, force: true });
});
