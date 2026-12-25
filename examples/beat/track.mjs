// The track of examples/beat, written by the kit's own generator (runtime/compose.js) and played by runtime/chip.js in a headless Chrome, so nobody
// else's music is in it. It speeds up on purpose: 108 beats a minute for five bars, then up to 124.6 where the drop comes. No constant tempo fits it.
// Usage: node examples/beat/track.mjs [out.mp3]        needs Chrome, ffmpeg and `npm ci` in render/. Same plan and seed, same notes.
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { createRequire } from 'node:module';
import { fileURLToPath, pathToFileURL } from 'node:url';

export const TEMPO = [{ bar: 0, bpm: 108 }, { bar: 5, bpm: 108, ramp: true }, { bar: 8, bpm: 124.6 }];
export const PLAN = {
  title: 'Cut here', seed: 12, bpm: 108, key: 'E minor', style: 'drive',
  sections: [
    { name: 'intro', bars: 4, energy: .3 },
    { name: 'build', bars: 4, energy: .55 },
    { name: 'drop', bars: 8, energy: .95, breakBefore: true },          // the last beat of the build is silent
    { name: 'out', bars: 2, energy: .4 },
  ],
};

const here = path.dirname(fileURLToPath(import.meta.url)), root = path.resolve(here, '../..');
if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const out = path.resolve(process.argv[2] || path.join(here, 'track.mp3'));
  const score = createRequire(import.meta.url)('../../runtime/compose.js').generate(PLAN);
  const { chromium } = await import(pathToFileURL(path.join(root, 'render/node_modules/playwright-core/index.mjs')).href);
  const browser = await chromium.launch(process.env.CHROME_PATH ? { executablePath: process.env.CHROME_PATH } : { channel: 'chrome' });
  let wav;
  try {
    const page = await browser.newPage();
    await page.setContent('<canvas></canvas>');
    for (const f of ['film.js', 'chip.js']) await page.addScriptTag({ path: path.join(root, 'runtime', f) });
    wav = Buffer.from(await page.evaluate(async ({ score, tempo }) => {
      const tm = Film.tempoMap(tempo, 4), sr = 48000, seconds = tm.time(score.length) + .8, ac = new OfflineAudioContext(2, Math.ceil(seconds * sr), sr);
      Chip.playScore(ac, 0, ac.destination, score, { timeOf: b => tm.time(b), from: 0, gain: .7 });
      const buf = await ac.startRendering(), n = buf.length, L = buf.getChannelData(0), R = buf.getChannelData(1), pcm = new Int16Array(n * 2);
      for (let i = 0; i < n; i++) { pcm[2 * i] = Math.max(-1, Math.min(1, L[i])) * 32767; pcm[2 * i + 1] = Math.max(-1, Math.min(1, R[i])) * 32767; }
      const bytes = new Uint8Array(pcm.buffer); let s = ''; for (let i = 0; i < bytes.length; i += 32768) s += String.fromCharCode(...bytes.subarray(i, i + 32768));
      return btoa(s);
    }, { score, tempo: TEMPO }), 'base64');
  } finally { await browser.close(); }
  const tmp = path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'track-')), 'track.pcm');
  fs.writeFileSync(tmp, wav);
  const r = spawnSync('ffmpeg', ['-y', '-v', 'error', '-f', 's16le', '-ar', '48000', '-ac', '2', '-i', tmp, '-b:a', '112k', '-map_metadata', '-1', '-metadata', `title=${PLAN.title}`, out], { stdio: 'inherit' });
  fs.rmSync(path.dirname(tmp), { recursive: true, force: true });
  if (r.status) process.exit(2);
  console.log(`${out}: ${(wav.length / 4 / 48000).toFixed(1)} s, ${(fs.statSync(out).size / 1024).toFixed(0)} KB`);
}
