// Checks runtime/blocks-stage.js in a browser: every place with its own staging, every staging, every camera shot, both overlays, bubbles, a landscape
// frame, every cat and dog, every ready joke and every shot of the example scenes: no page error and no console warning, the words inside the text zone, the same pixels at the same time
// (also out of order), a picture that is not frozen and not one flat colour.
// Usage: node runtime/test/scene.check.mjs [1/3]   (a part of the pictures, so that three can run side by side; needs Chrome and `npm install` in render/; CHROME_PATH if Chrome is not in the default place)
import { pathToFileURL, fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';
import fs from 'node:fs';
import path from 'node:path';
import { blockFiles } from '../../render/spec-lib.mjs';
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..'), require = createRequire(import.meta.url);
const recipe = blockFiles().find(r => r.file === 'blocks-stage.js'), Timing = require('../timing.js'), Stage = require('../blocks-stage.js'), { STAGINGS } = require('../staging.js'), { SETS } = require('../sets.js'), { CAST } = require('../cast.js'), { PETS } = require('../pets.js'), { GAGS } = require('../gags.js'), { THINGS } = require('../things.js');
const names = Object.keys(CAST), examples = ['wet-floor', 'cat-vase', 'same-me'].flatMap(id => {
  const spec = Timing.staged(JSON.parse(fs.readFileSync(path.join(root, `examples/${id}/spec.json`), 'utf8'))), T = Timing.resolve(spec, null), filmed = Timing.follow(spec.shots.map((s, i) => T.resolveDeep(i, s.picture)), T.shots.map(s => s.dur));
  return filmed.map((pic, i) => ({ name: `${id}:${spec.shots[i].id}`, W: 1080, H: 1920, dark: false, dur: T.shots[i].dur, times: [.3, T.shots[i].dur * .6, T.shots[i].dur - .1], pic }));
});
const acts = [{ who: 'a', say: 'Is anybody here?', at: .4 }, { who: 'b', do: 'slip', at: 2, cue: 'on' }];
const one = (name, more, i, W = 1080, H = 1920) => ({ name, W, H, dark: i % 2 === 1, dur: 5, times: [.9, 2.7], pic: { block: 'scene', cast: { a: names[i % names.length], b: names[(i * 3 + 1) % names.length] }, acts, camera: 'wide', ...more } });
const [part, parts] = (process.argv[2] || '1/1').split('/').map(Number), pictures = [
  ...Object.keys(SETS).map((set, i) => one('place:' + set, { set }, i)), ...Object.keys(STAGINGS).map((staging, i) => one('staging:' + staging, { staging, set: 'plain' }, i + 1)),
  ...Object.keys(Stage.SHOTS).map((shot, i) => one('shot:' + shot, { set: 'supermarket', camera: { shot, on: 'b' } }, i)), ...Object.keys(Stage.CAMERA_MOVES).map((move, i) => one('move:' + move, { set: 'yard', camera: { shot: 'two', move } }, i)),
  ...['street', 'forest', 'fishing', 'gas', 'yard'].map((set, i) => one('snow:' + set, { set, weather: 'snow' }, i)), one('bubbles', { talk: 'bubbles', set: 'cafe' }, 0), one('cctv', { overlay: 'cctv', camera: 'cctv', set: 'supermarket' }, 0), one('replay', { overlay: 'replay', from: 1.5, speed: .4, set: 'yard' }, 1), one('landscape', { set: 'metro', overlay: 'cctv' }, 2, 1920, 1080), one('four', { cast: { a: 'nurse', b: 'plumber', c: 'granny', d: 'courier' }, set: 'clinic' }, 1),
  ...Object.keys(PETS).map((pet, i) => one('pet:' + pet, { cast: { a: pet, b: 'granny' }, set: 'yard', acts: [{ who: 'a', do: 'run', to: 'centre', at: .3 }, { who: 'a', say: 'Dinner?' }] }, i)),
  ...Object.entries(GAGS).map(([gag, g], i) => one('gag:' + gag, { cast: g.who === 'pet' ? { a: 'cat', b: 'granny' } : { a: 'guard', b: gag === 'fetch' ? 'dog' : 'postie' }, staging: 'stand', set: 'plain', acts: [{ gag, who: 'a', ...(g.to ? { to: 'b' } : {}) }] }, i)),
  ...Object.keys(THINGS).filter((_, i) => i % 3 === 0).map((what, i) => one('thing:' + what, { staging: 'stand', set: 'plain', acts: [{ who: 'a', do: 'give', what, to: 'b' }] }, i)), ...examples].filter((_, i) => i % parts === part - 1);

const { chromium } = await import(pathToFileURL(path.join(root, 'render/node_modules/playwright-core/index.mjs')).href);
const browser = await chromium.launch({ ...(process.env.CHROME_PATH ? { executablePath: process.env.CHROME_PATH } : { channel: 'chrome' }), args: ['--force-color-profile=srgb'] });
const page = await browser.newPage(), fails = [], need = (ok, what) => { if (!ok) fails.push(what); };
page.on('pageerror', e => fails.push('page error: ' + e.message));
page.on('console', m => { if (['warning', 'error'].includes(m.type()) && !/GPU stall due to ReadPixels|willReadFrequently/.test(m.text())) fails.push(`${m.type()}: ${m.text()}`); });
await page.setContent('<canvas></canvas>');
for (const f of ['film.js', 'blocks.js', ...recipe.needs, recipe.file]) await page.addScriptTag({ path: path.join(root, 'runtime', f) });
const res = await page.evaluate(pictures => {
  const themes = { light: { bg: '#e9e1cd', ink: '#17150f', muted: '#756d5b', accent: '#b3261e', card: '#f7f2e4', ok: '#1d6b4b', texture: 'none' }, dark: { bg: '#06140c', ink: '#8dffbf', muted: '#4fa377', accent: '#ff7a1a', card: '#06140c', ok: '#8dffbf', texture: 'none' } };
  return pictures.map(({ name, W, H, dark, dur, times, pic }) => {
    const cv = document.createElement('canvas'); cv.width = W; cv.height = H; const ctx = cv.getContext('2d', { willReadFrequently: true }), bad = [], th = dark ? 'dark' : 'light';
    const f = Film.create({ W, H, FPS: 30, tempo: 120, canvas: document.createElement('canvas'), themes, shots: [{ id: 'a', beats: dur * 2 }] }), sh = f.shots[0], words = new Set(); let colours = 0;
    const frame = t => {
      f.boxes.length = 0; const s = f.state(sh, t, themes[th]); ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.fillStyle = themes[th].bg; ctx.fillRect(0, 0, W, H); Blocks.draw(ctx, s, f, pic);
      for (const b of f.boxes) { words.add(b.text); if (b.x0 < f.margin.x - 2 || b.x1 > W - f.margin.x + 2 || b.y0 < f.margin.y - 2 || b.y1 > H - (f.margin.yb || f.margin.y) + 2) bad.push(`"${b.text}" at ${t.toFixed(2)} leaves the zone`); }
      const d = new Uint32Array(ctx.getImageData(0, 0, W, H).data.buffer), seen = new Set(); let h = 2166136261; for (let i = 0; i < d.length; i += 3) h = Math.imul(h ^ d[i], 16777619); for (let i = 0; i < d.length; i += 4999) seen.add(d[i]); colours = Math.max(colours, seen.size); return h >>> 0;
    };
    const first = times.map(frame); [...times].reverse().forEach((t, i) => { if (frame(t) !== first[times.length - 1 - i]) bad.push(`at ${t.toFixed(2)}: other pixels the second time`); });
    if (new Set(first).size < times.length) bad.push('some frames are identical'); if (colours < 40) bad.push(`only ${colours} colours: an empty picture`);
    return { name, bad, words: words.size };
  });
}, pictures).catch(e => { fails.push(e.message); return []; });
await browser.close();
for (const r of res) { r.bad.forEach(b => need(false, `${r.name}: ${b}`)); console.log(`${r.name.padEnd(22)} ${r.bad.length ? 'FAILED' : 'ok'}`); }
need(res.length === pictures.length, 'every picture was drawn'); need(res.some(r => r.words), 'no words were drawn at all');
if (fails.length) { console.error('\nFAILED:\n - ' + [...new Set(fails)].join('\n - ')); process.exit(1); }
console.log(`\nscene checks passed (${res.length} pictures)`);
