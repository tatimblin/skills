#!/usr/bin/env node
/**
 * Renders the primary-colour guide strips into references/primitives/img/<slug>.webp.
 *
 * Rendering happens in a scratch Remotion project, never inside the skill (no node_modules here):
 *
 *   mkdir -p /tmp/guides && cd /tmp/guides && npm init -y >/dev/null
 *   npm i remotion@4 @remotion/cli@4 @remotion/renderer@4 @remotion/bundler@4 @remotion/media@4 react react-dom
 *   node "$SKILL_DIR/guides/render.mjs" --project /tmp/guides            # every guide
 *   node "$SKILL_DIR/guides/render.mjs" --project /tmp/guides --only whip,end-card
 *   node "$SKILL_DIR/guides/render.mjs" --project /tmp/guides --studio   # copy only, then `npx remotion studio src/guides/index.ts`
 *
 * It copies assets/ (the kit and its shots, assets/shots/<slug>.tsx) and guides/ into <project>/src (the guides
 * import the shots themselves, so a strip shows exactly what the shot does), bundles once, renders one still per primitive at 1/6 scale (three 1920 x 1080 panels -> 972 x 180, or
 * three 1080 x 1920 -> 552 x 320 for a vertical one), converts it to WebP at quality 70 (Pillow; Remotion's own
 * WebP when Pillow is missing) and writes it into the skill. The PNGs stay in <project>/out.
 * Look at every strip before keeping it. It chdirs into <project> before rendering, so Remotion's browser download
 * lands in <project>/node_modules/.remotion, never in the skill, whatever directory you run it from.
 */
import { cpSync, mkdirSync, readdirSync, rmSync, statSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import { createRequire } from 'node:module';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const SKILL = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const args = process.argv.slice(2);
const flag = (name) => {
  const i = args.indexOf(name);
  return i === -1 ? undefined : args[i + 1];
};
const project = flag('--project') && path.resolve(flag('--project'));
if (!project) {
  console.error('usage: render.mjs --project <scratch remotion project> [--only slug,slug] [--studio] [--quality 70]');
  process.exit(2);
}
const only = flag('--only')?.split(',');
const quality = Number(flag('--quality') ?? 70);
const src = path.join(project, 'src');

// 1. Copy the kit (with its shots) and the guides; a stale copy is replaced whole.
mkdirSync(src, { recursive: true });
for (const dir of ['assets', 'guides', 'snippets']) rmSync(path.join(src, dir), { recursive: true, force: true });
cpSync(path.join(SKILL, 'assets'), path.join(src, 'assets'), { recursive: true });
cpSync(path.join(SKILL, 'guides'), path.join(src, 'guides'), { recursive: true });
const prims = path.join(SKILL, 'references', 'primitives');
const entry = path.join(src, 'guides', 'index.ts');
if (args.includes('--studio')) {
  console.log(`copied; run: cd ${project} && npx remotion studio ${path.relative(project, entry)}`);
  process.exit(0);
}

// 2. Bundle once and render one strip per guide with the project's own Remotion. Work from inside the project:
// Remotion caches its browser under the cwd's nearest package.json (node_modules/.remotion), or in <cwd>/.remotion
// when there is none, so running this from the skill would download Chrome into the skill.
process.chdir(project);
const req = createRequire(path.join(project, 'package.json'));
const load = (name) => import(pathToFileURL(req.resolve(name)).href);
const { bundle } = await load('@remotion/bundler');
const { renderStill, selectComposition, ensureBrowser } = await load('@remotion/renderer');
await ensureBrowser();
const serveUrl = await bundle({ entryPoint: entry });
const outDir = path.join(prims, 'img');
mkdirSync(outDir, { recursive: true });
// One guide per primitive file; GuideRoot registers a composition under each slug.
const ids = readdirSync(prims).filter((f) => f.endsWith('.md')).map((f) => f.replace(/\.md$/, ''));
// Remotion's WebP has no quality knob, so prefer PNG -> Pillow WebP at `quality`; without Pillow, Remotion's WebP.
const pillow = spawnSync('python3', ['-c', 'from PIL import features; assert features.check("webp")']).status === 0;
const TO_WEBP = 'import sys; from PIL import Image; Image.open(sys.argv[1]).save(sys.argv[2], "WEBP", quality=int(sys.argv[3]), method=6)';
const tmp = path.join(project, 'out');
mkdirSync(tmp, { recursive: true });
let total = 0;
for (const id of ids.filter((x) => !only || only.includes(x))) {
  const composition = await selectComposition({ serveUrl, id, inputProps: { id } });
  const output = path.join(outDir, `${id}.webp`);
  const still = pillow ? path.join(tmp, `${id}.png`) : output;
  await renderStill({ composition, serveUrl, output: still, inputProps: { id }, imageFormat: pillow ? 'png' : 'webp', scale: 1 / 6, overwrite: true });
  if (pillow) spawnSync('python3', ['-c', TO_WEBP, still, output, String(quality)], { stdio: 'inherit' });
  const kb = statSync(output).size / 1024;
  total += kb;
  console.log(`${id}: ${Math.round(composition.width / 6)}x${Math.round(composition.height / 6)}, ${kb.toFixed(1)} KB`);
}
console.log(`total ${(total / 1024).toFixed(2)} MB -> ${path.relative(SKILL, outDir)}/`);
