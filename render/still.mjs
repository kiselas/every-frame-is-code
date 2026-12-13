// Full-resolution stills of a page at given timecodes, without rendering a video.
// For checking composition, text size and detail at 1:1 while iterating.
// Usage: node still.mjs <page.html> <outdir> [--sheet] [t1 t2 ...]    seconds or shot ids (runtime/film.js)
//        a shot id takes the frame at 70% of the shot; id@0.3 takes it at 30%
import { chromium } from 'playwright-core';
import { pageURL } from './page-url.mjs';
import fs from 'node:fs';
import path from 'node:path';

const args = process.argv.slice(2);
const sheet = args.includes('--sheet');
const [input, outdir, ...times] = args.filter(a => a !== '--sheet');
if (!input || !outdir || (!sheet && !times.length)) {
  console.error('usage: node still.mjs <page.html> <outdir> [--sheet] [t|shot[@p] ...]');
  process.exit(1);
}
fs.mkdirSync(outdir, { recursive: true });
const launchOpts = process.env.CHROME_PATH ? { executablePath: process.env.CHROME_PATH } : { channel: 'chrome' };
const browser = await chromium.launch({ ...launchOpts, args: ['--force-color-profile=srgb', '--hide-scrollbars'] });
try {
  const page = await browser.newPage();
  await capture(page);
} finally {
  await browser.close();
}

async function capture(page) {
  page.on('pageerror', e => console.error('[page]', e.message));
  page.on('console', m => { if (m.type() === 'error') console.error('[page]', m.text()); });
  await page.goto(pageURL(input));
  await page.waitForFunction(() => window.__ready === true, null, { timeout: 120000 });
  const meta = await page.evaluate(() => window.__meta);
  await page.setViewportSize({ width: meta.W, height: meta.H });
  const shots = await page.evaluate(() => window.__shots || []);
  const frames = times.map(spec => {
    if (/^(?:\d+\.?\d*|\.\d+)$/.test(spec)) return { spec, t: Number(spec) };
    const [id, p = '0.7'] = spec.split('@');
    const s = shots.find(x => x.id === id);
    if (!s || !Number.isFinite(Number(p))) throw new Error('invalid time or shot: ' + spec);
    return { spec, t: s.start + (s.end - s.start) * Number(p) };
  });
  if (sheet) await writeSheet(page, frames, meta);
  else await writeStills(page, frames);
}

async function writeSheet(page, frames, meta) {
  if (!frames.length) {
    const count = Math.ceil(meta.DURATION * meta.FPS);
    const n = Math.min(12, count);
    for (let i = 0; i < n; i++) frames.push({ t: Math.round(i * (count - 1) / Math.max(1, n - 1)) / meta.FPS });
  }
  if (!frames.length || frames.length > 64) throw new RangeError('a sheet needs 1–64 frames');
  // Composite inside the page. Only the small finished sheet crosses the protocol.
  const png = await page.evaluate(async frames => {
    const src = document.querySelector('canvas'), dst = document.createElement('canvas');
    const scale = 320 / Math.max(src.width, src.height);
    const w = Math.round(src.width * scale), h = Math.round(src.height * scale);
    const cols = Math.min(4, frames.length);
    dst.width = cols * w;
    dst.height = Math.ceil(frames.length / cols) * (h + 22);
    const g = dst.getContext('2d');
    g.imageSmoothingQuality = 'high';
    g.fillStyle = '#171717';
    g.fillRect(0, 0, dst.width, dst.height);
    g.fillStyle = 'white';
    g.font = '13px monospace';
    for (let i = 0; i < frames.length; ++i) {
      const { t } = frames[i], x = i % cols * w, y = Math.floor(i / cols) * (h + 22);
      await window.__draw(t);
      g.drawImage(src, x, y, w, h);
      g.fillText(t.toFixed(3) + ' s', x + 5, y + h + 15);
    }
    return dst.toDataURL().split(',')[1];
  }, frames);
  const file = path.join(outdir, 'sheet.png');
  fs.writeFileSync(file, Buffer.from(png, 'base64'));
  console.log(`${file}  (${frames.length} frames)`);
}

async function writeStills(page, frames) {
  const canvas = page.locator('canvas');
  const cdp = await page.context().newCDPSession(page);
  for (const { spec, t } of frames) {
    const full = await page.evaluate(async t => {
      await window.__draw(t);
      const r = document.querySelector('canvas').getBoundingClientRect();
      return r.x === 0 && r.y === 0 && r.width === innerWidth && r.height === innerHeight;
    }, t);
    const file = path.join(outdir, `still-${spec.replace(/[^\w.@-]/g, '_')}.png`);
    if (full) {
      const { data } = await cdp.send('Page.captureScreenshot', { format: 'png', optimizeForSpeed: true });
      fs.writeFileSync(file, Buffer.from(data, 'base64'));
    } else await canvas.screenshot({ path: file });
    console.log(`${file}  (t = ${t.toFixed(2)} s)`);
  }
}
