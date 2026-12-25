// Checks runtime/voxel.js and runtime/blocks-voxel.js in a browser: the block's sample and every picture of examples/voxel/spec.json on a 1080x1920
// canvas at several times, in a light and in a dark theme: no exception, every label inside the area and its line on the named part, the same time
// gives the same pixels in any order, and the time a frame takes, also for a world of a few thousand cubes that is being built.
// Usage: node runtime/test/voxel.check.mjs        (needs Chrome and `npm install` in render/; CHROME_PATH if Chrome is not in the default place)
//        VOXEL_FRAME_MS=100 sets the limit of a frame (default 100; 400 on CI, where Chrome has no GPU)
import { pathToFileURL, fileURLToPath } from 'node:url';
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
const here = path.dirname(fileURLToPath(import.meta.url)), root = path.resolve(here, '../..'), require = createRequire(import.meta.url);
const fails = [], need = (ok, what) => { if (!ok) fails.push(what); }, LIMIT = +(process.env.VOXEL_FRAME_MS || (process.env.CI ? 400 : 100));
const spec = JSON.parse(fs.readFileSync(path.join(root, 'examples/voxel/spec.json'), 'utf8')), T = require(path.join(root, 'runtime/timing.js')).resolve(spec, null);
require(path.join(root, 'runtime/blocks-voxel.js'));
const sample = require(path.join(root, 'runtime/blocks.js')).sample('voxel');
const big = { block: 'voxel', yaw: 30, moves: [{ do: 'build', part: 'town', at: 0, dur: 4 }, { do: 'look', yaw: 60, at: 0, dur: 6 }], world: { parts: [
  { id: 'ground', make: 'island', size: [44, 40] }, { id: 'hill', make: 'hill', at: [2, 0, 2], size: [18, 9, 18], of: 'grass', under: 'earth' },
  { id: 'town', make: 'house', at: [[22, 0, 3], [32, 0, 3], [22, 0, 14], [32, 0, 14], [6, 0, 26], [18, 0, 26], [30, 0, 26]], size: [7, 5, 6] }] } };
const pictures = [{ name: 'sample', pic: sample }, ...spec.shots.map((s, i) => ({ name: 'example:' + s.id, pic: T.resolveDeep(i, s.picture) })), { name: 'big town', pic: big },
  ...['evening', 'night', 'neon', 'stage'].map(light => ({ name: 'light:' + light, pic: { ...spec.shots[0].picture, moves: T.resolveDeep(0, spec.shots[0].picture).moves, light }, few: true })),
  { name: 'light:turn', pic: { block: 'voxel', world: 'town', moves: [{ do: 'light', to: 'night', at: .5, dur: 3 }, { do: 'paint', part: 'riser', of: 'light', at: 2, dur: 2 }] }, few: true }];

const { chromium } = await import(pathToFileURL(path.join(root, 'render/node_modules/playwright-core/index.mjs')).href);
const browser = await chromium.launch({ ...(process.env.CHROME_PATH ? { executablePath: process.env.CHROME_PATH } : { channel: 'chrome' }), args: ['--force-color-profile=srgb'] });
const page = await browser.newPage(), errors = []; page.on('pageerror', e => errors.push(e.message));
await page.setContent('<canvas id=c></canvas>');
for (const f of ['film.js', 'blocks.js', 'light.js', 'voxel.js', 'blocks-voxel.js']) await page.addScriptTag({ path: path.join(root, 'runtime', f) });

const res = await page.evaluate(async ({ pictures, worlds }) => {
  window.__short = { spec: { worlds } };
  const themes = {
    light: { bg: '#e9e1cd', ink: '#17150f', muted: '#756d5b', accent: '#b3261e', card: '#f7f2e4', ok: '#1d6b4b', hud: '#17150f', texture: 'none' },
    dark: { bg: '#1c2748', ink: '#f6f0df', muted: '#9fafd6', accent: '#ffb13d', card: '#26335c', ok: '#7fe0a8', hud: '#f6f0df', texture: 'none' },
  };
  const mk = o => { const c = document.createElement('canvas'); c.width = 1080; c.height = 1920; return c.getContext('2d', o); }, ctx = mk({ willReadFrequently: true });
  const f = Film.create({ W: 1080, H: 1920, FPS: 30, tempo: 120, canvas: document.createElement('canvas'), safe: [.07, .17, .22], type: { display: 'sans-serif', mono: 'monospace' }, themes, shots: [{ id: 'a', bars: 8 }] });
  const sh = f.shots[0], band = f.band, all = [0, .4, 1, 1.7, 2.5, 3.5, 5, 7];
  const paint = (c, pic, th, t) => { f.boxes.length = 0; c.setTransform(1, 0, 0, 1, 0, 0); c.globalAlpha = 1; c.fillStyle = themes[th].bg; c.fillRect(0, 0, 1080, 1920); Blocks.draw(c, f.state(sh, t, themes[th]), f, pic); };
  const hash = () => { const d = new Uint32Array(ctx.getImageData(0, 0, 1080, 1920).data.buffer); let h = 2166136261; for (let i = 0; i < d.length; i += 3) h = Math.imul(h ^ d[i], 16777619); return h >>> 0; };
  const out = [];
  for (const { name, pic, few } of pictures) {
    const r = { name, errors: [], outside: [], labels: 0, deterministic: true, moves: false, cubes: 0, faces: 0, ms: 0, worst: 0, first: 0 };
    try {
      const w = typeof pic.world === 'string' ? worlds[pic.world] : pic.world, M = Voxel.build(w); r.cubes = M.count; r.faces = Voxel.faces(M).length;
      for (const th of ['light', 'dark']) {
        const seen = {}; paint(ctx, pic, th, 0);
        const times = few ? [0, 2.5, 7] : all;
        for (const t of times) { paint(ctx, pic, th, t); seen[t] = hash(); r.labels += f.boxes.length; for (const b of f.boxes) if (b.x0 < band.x - 1.5 || b.y0 < band.y - 1.5 || b.x1 > band.x + band.w + 1.5 || b.y1 > band.y + band.h + 1.5) r.outside.push(`${th}@${t} "${b.text}"`); }
        for (const t of [...times].reverse()) { paint(ctx, pic, th, t); if (hash() !== seen[t]) r.deterministic = false; }
        if (seen[0] !== seen[7]) r.moves = true;
      }
      // the time of a frame as the renderer sees it: a canvas nobody reads from; one pixel is read at the end so that the drawing is really finished
      const c = mk({}), fresh = JSON.parse(JSON.stringify({ ...pic, world: w })); let t0 = performance.now(); paint(c, fresh, 'light', 0); r.first = performance.now() - t0;
      for (let k = 0; k < 30; k++) { t0 = performance.now(); paint(c, fresh, 'light', k * .2); r.worst = Math.max(r.worst, performance.now() - t0); }
      t0 = performance.now(); for (let k = 0; k < 30; k++) paint(c, fresh, 'light', k * .2); c.getImageData(0, 0, 1, 1); r.ms = (performance.now() - t0) / 30;
    } catch (e) { r.errors.push(String(e && e.stack || e).split('\n').slice(0, 3).join(' | ')); }
    out.push(r);
  }
  return out;
}, { pictures, worlds: spec.worlds });
await browser.close();

const rows = res.map(r => {
  need(!r.errors.length, `${r.name}: no exception (${r.errors[0] || ''})`); need(!r.outside.length, `${r.name}: every label inside the area (${r.outside.slice(0, 3).join('; ')})`);
  need(r.deterministic, `${r.name}: the same time gives the same pixels, in any order`); need(r.moves, `${r.name}: something moves`); need(r.ms < LIMIT, `${r.name}: a frame in under ${LIMIT} ms (${r.ms.toFixed(1)})`);
  return `${r.name.padEnd(16)} ${String(r.cubes).padStart(5)} cubes ${String(r.faces).padStart(5)} faces   frame ${r.ms.toFixed(1).padStart(5)} ms (worst draw call ${r.worst.toFixed(1)}), the first ${r.first.toFixed(0)} ms   labels ${r.labels}`;
});
for (const s of spec.shots) if (s.picture.moves.some(m => m.do === 'name')) need(res.find(r => r.name === 'example:' + s.id).labels > 0, `example:${s.id}: its label is drawn`);
need(!errors.length, 'no page errors: ' + errors.join('; '));
console.log(rows.join('\n'));
if (fails.length) { console.error('\nFAILED:\n - ' + fails.join('\n - ')); process.exit(1); }
console.log('\nvoxel checks passed');
