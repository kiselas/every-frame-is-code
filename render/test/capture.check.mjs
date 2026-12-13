// Run from the project root. Add --all to check every frame of the paper film.
// Both captures feed RGB24 SHA-256 frame hashes, before any lossy encoding.
import { chromium } from 'playwright-core';
import { spawn } from 'node:child_process';
import { once } from 'node:events';
import assert from 'node:assert/strict';
import { openRawCapture } from '../raw-capture.mjs';

function hashes(input) {
  const proc = spawn('ffmpeg', ['-v', 'error', ...input, '-i', 'pipe:0', '-pix_fmt', 'rgb24',
    '-f', 'framehash', '-hash', 'sha256', 'pipe:1'], { stdio: ['pipe', 'pipe', 'inherit'] });
  let report = '';
  proc.stdout.on('data', chunk => { report += chunk; });
  const done = once(proc, 'close');
  return {
    async write(data) {
      if (!proc.stdin.write(data)) await once(proc.stdin, 'drain');
    },
    async finish() {
      proc.stdin.end();
      const [code] = await done;
      assert.equal(code, 0);
      return report.split(/\r?\n/).filter(s => s.startsWith('0,')).map(s => s.split(',').pop().trim());
    },
    close() { proc.kill(); },
  };
}

const launch = process.env.CHROME_PATH ? { executablePath: process.env.CHROME_PATH } : { channel: 'chrome' };
const browser = await chromium.launch({ ...launch, args: ['--force-color-profile=srgb', '--hide-scrollbars'] });
let raw, a, b;
try {
  const page = await browser.newPage();
  await page.goto(new URL('../../examples/paper/film.html?render', import.meta.url).href);
  await page.waitForFunction(() => window.__ready);
  const { W, H, FPS, DURATION } = await page.evaluate(() => window.__meta);
  await page.setViewportSize({ width: W, height: H });
  const cdp = await page.context().newCDPSession(page);
  raw = await openRawCapture(page, W, H);
  a = hashes(['-f', 'rawvideo', '-pixel_format', 'rgba', '-video_size', W + 'x' + H]);
  b = hashes(['-f', 'image2pipe', '-c:v', 'png']);
  const frames = process.argv.includes('--all')
    ? Array.from({ length: Math.round(FPS * DURATION) }, (_, i) => i)
    : [0, 9, 29, 30, 120, 239, 9];
  for (const i of frames) {
    const { data } = await raw.capture(i / FPS, i);
    const png = await cdp.send('Page.captureScreenshot', { format: 'png', optimizeForSpeed: true,
      clip: { x: 0, y: 0, width: W, height: H, scale: 1 }, captureBeyondViewport: false, fromSurface: true });
    await Promise.all([a.write(data), b.write(Buffer.from(png.data, 'base64'))]);
  }
  const [canvas, screenshots] = await Promise.all([a.finish(), b.finish()]);
  assert.equal(canvas.length, frames.length);
  assert.equal(screenshots.length, frames.length);
  assert.ok(new Set(canvas).size > 1);
  frames.forEach((f, i) => assert.equal(canvas[i], screenshots[i], 'RGB mismatch at frame ' + f));
  console.log('Matching RGB frames:', frames.length);
} finally {
  a?.close();
  b?.close();
  raw?.close();
  await browser.close();
}
