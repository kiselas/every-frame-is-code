// Checks runtime/blocks-teardown.js in a browser: the sample, every picture of examples/teardown/spec.json and an object with every shape, on a
// 1080x1920 canvas in a light and a dark theme, at several times: no exception, every label inside the area, no two labels on each other, no pixel
// outside the area, and the same time gives the same pixels, also when the frames are drawn out of order.
// Usage: node runtime/test/teardown.check.mjs        (needs Chrome and `npm install` in render/; CHROME_PATH if Chrome is not in the default place)
import { createRequire } from 'node:module';
import { pathToFileURL, fileURLToPath } from 'node:url';
import fs from 'node:fs';
import path from 'node:path';
import { blockFiles } from '../../render/spec-lib.mjs';
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..'), require = createRequire(import.meta.url);
const fails = [], need = (ok, what) => { if (!ok) fails.push(what); };
const Timing = require('../timing.js'), { SHAPES } = require('../blocks-teardown.js'), Blocks = require('../blocks.js');

const spec = JSON.parse(fs.readFileSync(path.join(root, 'examples/teardown/spec.json'), 'utf8')), T = Timing.resolve(spec, null);
const rect = a => Array.isArray(a) ? { x: a[0], y: a[1], w: a[2], h: a[3] } : a;
const pictures = [{ name: 'sample', pic: Blocks.sample('teardown') }];
// the example as it is, in a lit scene, and the same pictures as a drawing
spec.shots.forEach((s, i) => { const pic = { ...T.resolveDeep(i, s.picture), area: rect(s.picture.area) }; pictures.push({ name: 'example:' + s.id, pic: { ...pic, light: undefined, real: undefined } }, { name: 'example:' + s.id + ' lit', pic }); });
const shapes = Object.keys(SHAPES).filter(s => s !== 'tube'), half = Math.ceil(shapes.length / 2);
for (const [k, list] of [shapes.slice(0, half), shapes.slice(half)].entries()) pictures.push({ name: 'shapes:' + (k + 1), pic: { block: 'teardown', dur: 1, open: .2, close: 13, parts: [...list, 'tube'].map((shape, i) => ({ id: shape, shape, d: 40, h: 14, name: 'A LONG NAME ' + shape.toUpperCase(), job: 'a job that takes three lines to say', grip: i % 2 === 0, button: true })) } });
for (const light of ['evening', 'night', 'neon', 'stage']) pictures.push({ name: 'light:' + light, pic: { ...pictures.find(p => p.name === 'shapes:' + (light === 'night' || light === 'stage' ? 2 : 1)).pic, light } });
pictures.push({ name: 'cup', pic: { block: 'teardown', dur: 1, parts: [{ id: 'a', shape: 'disc', d: 20, h: 6, inside: 'b', name: 'IN' }, { id: 'b', shape: 'cap', flip: true, round: 1, d: 40, h: 20, name: 'CUP' }] } });

const { chromium } = await import(pathToFileURL(path.join(root, 'render/node_modules/playwright-core/index.mjs')).href);
const browser = await chromium.launch({ ...(process.env.CHROME_PATH ? { executablePath: process.env.CHROME_PATH } : { channel: 'chrome' }), args: ['--force-color-profile=srgb'] });
const errors = []; let res;
try {
  const page = await browser.newPage(); page.on('pageerror', e => errors.push(e.message));
  await page.setContent('<canvas id=c></canvas>');
  for (const f of ['film.js', 'blocks.js', ...blockFiles().find(r => r.file === 'blocks-teardown.js').needs, 'blocks-teardown.js']) await page.addScriptTag({ path: path.join(root, 'runtime', f) });
  res = await page.evaluate(({ pictures }) => {
    const themes = {
      light: { bg: '#e9e1cd', ink: '#17150f', muted: '#756d5b', accent: '#b3261e', card: '#f7f2e4', ok: '#1d6b4b', hud: '#17150f', texture: 'none' },
      dark: { bg: '#1b4a8a', ink: '#eaf1fb', muted: '#93b3dd', accent: '#ff8a50', card: '#1b4a8a', ok: '#7be0a6', hud: '#eaf1fb', texture: 'none' },
    };
    const cv = document.createElement('canvas'); cv.width = 1080; cv.height = 1920; const ctx = cv.getContext('2d', { willReadFrequently: true });
    const f = Film.create({ W: 1080, H: 1920, FPS: 30, tempo: 120, canvas: document.createElement('canvas'), type: { display: 'sans-serif', mono: 'monospace' }, themes, shots: [{ id: 'a', bars: 10 }] });
    const all = [0, .4, 1, 1.7, 2.5, 3.4, 5, 7.3, 11, 14.2, 17.5], out = [];
    const frame = (pic, T, t) => {
      f.boxes.length = 0; const a = pic.area || f.band;
      ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.globalAlpha = 1; ctx.fillStyle = T.bg; ctx.fillRect(0, 0, 1080, 1920);
      Blocks.draw(ctx, f.state(f.shots[0], t, T), f, pic, a);
      const d = new Uint32Array(ctx.getImageData(0, 0, 1080, 1920).data.buffer), bg = d[0]; let h = 2166136261, spill = 0;
      for (let i = 0; i < d.length; i++) { h = Math.imul(h ^ d[i], 16777619); if (d[i] !== bg) { const x = i % 1080, y = (i - x) / 1080; if (x < a.x - 2 || x > a.x + a.w + 2 || y < a.y - 2 || y > a.y + a.h + 2) spill++; } }
      return { hash: h >>> 0, spill, boxes: f.boxes.map(b => ({ ...b })), area: a };
    };
    for (const { name, pic } of pictures) for (const [th, T] of Object.entries(themes)) {
      const lit = !!pic.light, times = lit ? [0, 1.7, 5, 14.2] : all, r = { name: `${name} ${th}`, lit, errors: [], outside: [], over: [], spill: 0, same: true, hashes: 0, boxes: 0 }; out.push(r);
      try {
        for (const t of times) frame(pic, T, t);
        const seen = new Map();
        for (const t of times) {
          const q = frame(pic, T, t), a = q.area; seen.set(t, q); r.spill = Math.max(r.spill, q.spill); r.boxes = Math.max(r.boxes, q.boxes.length);
          for (const b of q.boxes) if (b.x0 < a.x - 1.5 || b.y0 < a.y - 1.5 || b.x1 > a.x + a.w + 1.5 || b.y1 > a.y + a.h + 1.5) r.outside.push(`${t} "${b.text}"`);
          q.boxes.forEach((b, i) => q.boxes.slice(0, i).forEach(c => { if (Math.min(b.x1, c.x1) - Math.max(b.x0, c.x0) > 2 && Math.min(b.y1, c.y1) - Math.max(b.y0, c.y0) > 2) r.over.push(`${t} "${b.text}" / "${c.text}"`); }));
        }
        for (const t of [...times].reverse()) { const q = frame(pic, T, t), a = seen.get(t); if (q.hash !== a.hash || JSON.stringify(q.boxes) !== JSON.stringify(a.boxes)) r.same = false; }
        r.hashes = new Set([...seen.values()].map(q => q.hash)).size;
      } catch (e) { r.errors.push(String(e && e.stack || e).slice(0, 300)); }
    }
    return out;
  }, { pictures });
} finally { await browser.close(); }

for (const r of res) {
  need(!r.errors.length, `${r.name}: no exception (${r.errors[0]})`);
  need(!r.outside.length, `${r.name}: labels inside the area (${r.outside.slice(0, 3).join('; ')})`);
  need(!r.over.length, `${r.name}: no label on another (${r.over.slice(0, 3).join('; ')})`);
  need(r.lit || !r.spill, `${r.name}: ${r.spill} pixels outside the area`);
  need(r.same, `${r.name}: the same time gives the same pixels`);
  need(r.hashes > (r.lit ? 2 : 5), `${r.name}: it moves`);
  need(r.name.startsWith('example:hook') ? r.boxes === 0 : r.boxes > 0, `${r.name}: labels (${r.boxes})`);
  console.log(`${r.name.padEnd(22)} labels ${String(r.boxes).padStart(2)}  ${r.errors.length ? 'ERROR' : 'drawn'}`);
}
need(!errors.length, 'no page errors: ' + errors.join('; '));
if (fails.length) { console.error('\nFAILED:\n - ' + fails.join('\n - ')); process.exit(1); }
console.log('\nteardown checks passed');
