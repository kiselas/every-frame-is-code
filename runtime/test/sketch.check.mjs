// Checks runtime/blocks-sketch.js in a browser: the block's sample and every picture of examples/sketch/spec.json, each at several times and in a
// light and a dark theme: no page error and no console warning, every text box inside the text zone and clear of the heads, the same pixels at the
// same time (also out of order), and a picture that is not frozen. One more picture is drawn into an area of its own.
// Usage: node runtime/test/sketch.check.mjs        (needs Chrome and `npm install` in render/; CHROME_PATH if Chrome is not in the default place)
import { pathToFileURL, fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';
import fs from 'node:fs';
import path from 'node:path';
import { blockFiles } from '../../render/spec-lib.mjs';
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..'), require = createRequire(import.meta.url);
const recipe = blockFiles().find(r => r.file === 'blocks-sketch.js'), Blocks = require('../blocks.js'), Timing = require('../timing.js');
const spec = JSON.parse(fs.readFileSync(path.join(root, 'examples/sketch/spec.json'), 'utf8')), T = Timing.resolve(spec, null);
const sample = Blocks.list().find(b => b.name === 'sketch').sample;
const pictures = [{ name: 'sample', pic: sample, dur: 10 }, ...['door', 'cafe', 'plain'].map(set => ({ name: 'set:' + set, pic: { ...sample, set, on: true, prop: 'cup' }, dur: 10 })),
  ...['evening', 'night', 'neon', 'stage'].map(light => ({ name: 'light:' + light, pic: { ...sample, set: 'plain', prop: undefined, light }, dur: 10, wall: true })),
  // every place and every finish: one theme each, two moments, the moving part on; the statement has to be readable over the place in the wide frame
  ...Object.keys(require('../sets.js').SETS).filter(k => !['plain', 'door', 'cafe', 'office'].includes(k)).map((set, i) => ({ name: 'place:' + set, pic: { ...sample, set, on: true, frame: 'wide', prop: undefined }, dur: 10, only: i % 2 ? 'dark' : 'light' })),
  ...Object.keys(require('../finish.js').FINISHES).filter(k => k !== 'blocks').map((finish, i) => ({ name: 'finish:' + finish, pic: { ...sample, set: 'plain', finish, weather: ['rain', 'snow', 'leaves', 'dust'][i % 4] }, dur: 10, only: i % 2 ? 'light' : 'dark' })),
  { name: 'area', pic: { ...sample, area: { x: 119, y: 760, w: 842, h: 720 } }, dur: 10 },
  ...spec.shots.map((s, i) => ({ name: 'example:' + s.id, pic: T.resolveDeep(i, s.picture), dur: T.shots[i].dur }))];

const { chromium } = await import(pathToFileURL(path.join(root, 'render/node_modules/playwright-core/index.mjs')).href);
const browser = await chromium.launch({ ...(process.env.CHROME_PATH ? { executablePath: process.env.CHROME_PATH } : { channel: 'chrome' }), args: ['--force-color-profile=srgb'] });
const page = await browser.newPage(), fails = [], need = (ok, what) => { if (!ok) fails.push(what); };
page.on('pageerror', e => fails.push('page error: ' + e.message));
page.on('console', m => { if (['warning', 'error'].includes(m.type()) && !/GPU stall due to ReadPixels|willReadFrequently/.test(m.text())) fails.push(`${m.type()}: ${m.text()}`); });   // reading pixels back is this test's doing
await page.setContent('<canvas></canvas>');
for (const f of ['film.js', 'blocks.js', ...recipe.needs, recipe.file]) await page.addScriptTag({ path: path.join(root, 'runtime', f) });
const res = await page.evaluate(pictures => {
  const themes = { light: { bg: '#e9e1cd', ink: '#17150f', muted: '#756d5b', accent: '#b3261e', card: '#f7f2e4', ok: '#1d6b4b', texture: 'none' }, dark: { bg: '#06140c', ink: '#8dffbf', muted: '#4fa377', accent: '#ff7a1a', card: '#06140c', ok: '#8dffbf', texture: 'none' } };
  const cv = document.createElement('canvas'); cv.width = 1080; cv.height = 1920; const ctx = cv.getContext('2d', { willReadFrequently: true });
  const hash = () => { const d = new Uint32Array(ctx.getImageData(0, 0, 1080, 1920).data.buffer); let h = 2166136261; for (let i = 0; i < d.length; i += 3) h = Math.imul(h ^ d[i], 16777619); return h >>> 0; };
  return pictures.map(({ name, pic, dur, wall, only }) => {
    const f = Film.create({ W: 1080, H: 1920, FPS: 30, tempo: 120, canvas: document.createElement('canvas'), themes, shots: [{ id: 'a', beats: dur * 2 }] }), sh = f.shots[0];
    const r = { name, bad: [], texts: new Set(), hashes: {} }, cast = Sketch.castOf(pic.cast), lines = Sketch.plan(pic, dur), Z = pic.area ? { x: pic.area.x, y: pic.area.y, w: pic.area.w, h: pic.area.h } : { x: f.margin.x, y: f.margin.y, w: 1080 - 2 * f.margin.x, h: 1920 };
    const frame = (th, t) => { f.boxes.length = 0; const s = f.state(sh, t, themes[th]); ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.fillStyle = themes[th].bg; ctx.fillRect(0, 0, 1080, 1920); Blocks.draw(ctx, s, f, pic); return hash(); };
    const every = [0, ...lines.flatMap(l => [l.at + .1, (l.at + l.end) / 2]), dur - .1], times = only ? [0, dur / 2] : wall ? [0, every[Math.floor(every.length / 2)], dur - .1] : every;   // the places do not depend on the light: three moments are enough for a mood
    for (const th of only ? [only] : ['light', 'dark']) {
      for (const t of times) {
        r.hashes[th + t] = frame(th, t);
        // the wall behind the statement, as it was drawn: the ink of the theme has to be readable on it
        if (wall || only) for (const x of [90, 330, 540, 750, 980]) { const d = ctx.getImageData(x, f.margin.y + 40, 1, 1).data, hex = '#' + [...d].slice(0, 3).map(v => v.toString(16).padStart(2, '0')).join(''), c = Light.contrast(themes[th].ink, hex); if (c < 4.5) r.bad.push(`${th} at ${t.toFixed(2)}: ink on the lit wall ${hex} is ${c.toFixed(1)}:1`); }
        const st = Sketch.frameOf(f, pic, pic.area || f.band, sh, cast, lines, t, dur);
        for (const b of f.boxes) {
          r.texts.add(b.text);
          if (b.x0 < Z.x - 2 || b.x1 > Z.x + Z.w + 2 || b.y0 < Z.y - 2 || b.y1 > Z.y + Z.h) r.bad.push(`"${b.text}" at ${t.toFixed(2)} leaves the zone`);
          if (st.heads.some(h => b.y1 > h.y0)) r.bad.push(`"${b.text}" at ${t.toFixed(2)} covers a head`);
        }
      }
      for (const t of [...times].reverse()) if (frame(th, t) !== r.hashes[th + t]) r.bad.push(`${th} at ${t.toFixed(2)}: other pixels the second time`);
    }
    const seen = [...r.texts].join(' ').split(' ').length, want = lines.map(l => l.text).join(' ').split(' ').length;
    if (!wall && !only && seen < want) r.bad.push(`${seen} of ${want} words were drawn`);
    if (new Set(Object.values(r.hashes)).size < times.length * (only ? 1 : 2)) r.bad.push('some frames are identical');
    return { name, bad: r.bad, frames: times.length * (only ? 1 : 2) };
  });
}, pictures).catch(e => { fails.push(e.message); return []; });
await browser.close();
for (const r of res) { r.bad.forEach(b => need(false, `${r.name}: ${b}`)); console.log(`${r.name.padEnd(22)} ${r.bad.length ? 'FAILED' : 'ok'}  ${r.frames} frames`); }
need(res.length === pictures.length, 'every picture was drawn');
if (fails.length) { console.error('\nFAILED:\n - ' + [...new Set(fails)].join('\n - ')); process.exit(1); }
console.log('\nsketch checks passed');
