// Checks runtime/look.js in a browser: every look and every backdrop draws without an error, gives the same pixels at the same time (also out of order),
// moves (paper and clay stand still), and keeps the text readable: the ink of the theme against what a backdrop drew, and the letters against their page after a look.
// Usage: node runtime/test/look.check.mjs        (needs Chrome and `npm install` in render/; CHROME_PATH if Chrome is not in the default place)
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';
import fs from 'node:fs';
import path from 'node:path';
import { finish, launchBrowser, leave } from '../../render/browser.mjs';
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..'), Look = createRequire(import.meta.url)('../look.js');
const theme = (p, m = 'main') => JSON.parse(fs.readFileSync(path.join(root, 'styles', p + '.json'), 'utf8')).themes[m], THEMES = { light: theme('newsprint'), dark: theme('terminal') };
const browser = await launchBrowser(), page = await browser.newPage(), fails = []; page.on('pageerror', e => fails.push('page error: ' + e.message));
page.on('console', m => { if (['warning', 'error'].includes(m.type()) && !/ReadPixels|willReadFrequently/.test(m.text())) fails.push(`${m.type()}: ${m.text()}`); });
await page.setContent('<canvas></canvas>'); await page.addScriptTag({ path: path.join(root, 'runtime/look.js') });
const res = await page.evaluate(({ looks, backs, THEMES }) => {
  const W = 540, H = 960, cv = Object.assign(document.createElement('canvas'), { width: W, height: H }), ctx = cv.getContext('2d', { willReadFrequently: true }), f = { frame: 0, t: 0, beat: t => t * 2 };
  let px = null; const hash = () => { px = ctx.getImageData(0, 0, W, H).data; const d = new Uint32Array(px.buffer); let h = 2166136261; for (const v of d) h = Math.imul(h ^ v, 16777619); return h >>> 0; }, hex = d => '#' + [...d].slice(0, 3).map(v => Math.round(v).toString(16).padStart(2, '0')).join('');
  const mean = (x, y, w, h) => { const s = [0, 0, 0]; for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) for (let k = 0; k < 3; k++) s[k] += px[((y + j) * W + x + i) * 4 + k] / (w * h); return s; };
  const page_ = T => { ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.fillStyle = T.bg; ctx.fillRect(0, 0, W, H); }, out = [];
  const run = (name, T, draw, look) => {
    const bad = [], seen = {}, times = [.2, 1.4, 3.1]; for (const t of times) { f.t = t; f.frame = Math.round(t * 30); draw(t); seen[t] = hash(); bad.push(...look(t)); }
    for (const t of [...times].reverse()) { f.t = t; f.frame = Math.round(t * 30); draw(t); if (hash() !== seen[t]) bad.push(`other pixels the second time at ${t}`); }
    if (!['print', 'clay'].includes(name.split(' ')[0]) && new Set(Object.values(seen)).size < times.length) bad.push('it does not move'); out.push({ name, bad });
  };
  for (const [tn, T] of Object.entries(THEMES)) {
    for (const b of backs) { const back = Look.backdrop(b); run(`${b} on ${tn}`, T, t => { page_(T); back(ctx, T, f, t); }, () => { let low = 99; for (let y = 8; y < H; y += 24) for (let x = 8; x < W; x += 24) low = Math.min(low, Look.contrast(hexRgb(T.ink), hexRgb(hex(mean(x, y, 3, 3))))); return low < 4.5 ? [`the ink has ${low.toFixed(1)} against it`] : []; }); }
    // a thick bar is a letter: after the look it still stands out from its page
    for (const l of looks) { const post = Look.post(l); run(`${l} on ${tn}`, T, () => { page_(T); ctx.fillStyle = T.ink; ctx.fillRect(200, 300, 140, 30); ctx.fillStyle = T.accent; ctx.fillRect(200, 500, 140, 30); post(ctx, T, f); }, () => { const c = Look.contrast(hexRgb(hex(mean(230, 308, 80, 14))), hexRgb(hex(mean(230, 360, 80, 40)))), e = Look.contrast(hexRgb(hex(mean(230, 508, 80, 14))), hexRgb(hex(mean(230, 560, 80, 40)))); return [...(c < 6 ? [`the ink has ${c.toFixed(1)} left`] : []), ...(e < 2.6 ? [`the accent has ${e.toFixed(1)} left`] : [])]; }); }
  }
  function hexRgb(h) { return [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16) / 255); }
  return out;
}, { looks: Object.keys(Look.LOOKS), backs: Object.keys(Look.BACKDROPS), THEMES }).catch(e => { fails.push(e.message); return []; });
for (const r of res) { r.bad.forEach(b => fails.push(`${r.name}: ${b}`)); console.log(`${r.name.padEnd(20)} ${r.bad.length ? 'FAILED' : 'ok'}`); }
if (res.length !== 22) fails.push(`${res.length} of 22 were drawn`);
await leave([browser]);
if (fails.length) { console.error('\nFAILED:\n - ' + [...new Set(fails)].join('\n - ')); finish(1); } else { console.log('\nlook checks passed'); finish(0); }
