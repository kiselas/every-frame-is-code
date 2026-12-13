// Compare exported stills or matched video frames. No readbacks on the render path.
import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';
import { resolve } from 'node:path';
import Studio from '../runtime/studio.js';

export function measure({ width, height, rgb }, crop = [0, 0, width, height]) {
  const [left, top, w, h] = crop;
  if (crop.length !== 4 || !crop.every(Number.isInteger) || left < 0 || top < 0 ||
      w < 3 || h < 3 || left + w > width || top + h > height || rgb.length !== width * height * 3)
    throw new RangeError('Check image size and crop x,y,width,height (minimum 3x3)');
  const n = w * h, y = new Float32Array(n), palette = new Float64Array(512);
  let mean = 0, square = 0;
  for (let row = 0; row < h; row++) {
    let k = ((top + row) * width + left) * 3;
    for (let col = 0; col < w; col++) {
      const r = rgb[k++], g = rgb[k++], b = rgb[k++];
      const l = (.2126 * r + .7152 * g + .0722 * b) / 255;
      y[row * w + col] = l;
      mean += l;
      square += l * l;
      // Trilinear splat so a small colour change across a bin edge stays small.
      const a = r * 7 / 255, d = g * 7 / 255, c = b * 7 / 255;
      const base = (a | 0) * 64 + (d | 0) * 8 + (c | 0);
      const u = a % 1, v = d % 1, z = c % 1;
      for (let i = 0; i < 8; i++) {
        const weight = (i & 4 ? u : 1 - u) * (i & 2 ? v : 1 - v) * (i & 1 ? z : 1 - z);
        if (weight) palette[base + (i & 4 ? 64 : 0) + (i & 2 ? 8 : 0) + (i & 1)] += weight / n;
      }
    }
  }
  mean /= n;
  let grain = 0, flat = 0, lines = 0, diagonal = 0;
  for (let row = 1; row < h - 1; row++) for (let i = row * w + 1; i < (row + 1) * w - 1; i++) {
    const l = y[i - 1], r = y[i + 1], t = y[i - w], b = y[i + w];
    const dx = Math.abs(r - l), dy = Math.abs(b - t);
    if (Math.max(l, r, t, b, y[i]) - Math.min(l, r, t, b, y[i]) < .14) {
      flat++;
      grain += Math.abs(y[i] - (l + r + t + b) / 4);
    } else {
      lines++;
      if (Math.min(dx, dy) > .4 * Math.max(dx, dy)) diagonal++;
    }
  }
  const area = (w - 2) * (h - 2);
  return { mean, contrast: Math.sqrt(Math.max(0, square / n - mean * mean)),
    grain: grain / Math.max(1, flat), lines: lines / area, diagonal: diagonal / area, palette };
}

export const defaults = { mean: .06, contrast: .05, grain: .012, lines: .035, diagonal: .02, palette: .2 };

export function compare(a, b, { crop, limits = {} } = {}) {
  if (a.width !== b.width || a.height !== b.height) throw new RangeError('Frame sizes differ');
  const ref = measure(a, crop), test = measure(b, crop);
  const delta = {}, failed = [];
  for (const [key, limit] of Object.entries({ ...defaults, ...limits })) {
    if (!Object.hasOwn(defaults, key) || !Number.isFinite(limit) || limit < 0)
      throw new TypeError('Invalid limit ' + key);
    const diff = key === 'palette'
      ? ref.palette.reduce((s, v, i) => s + Math.abs(v - test.palette[i]), 0) / 2
      : Math.abs(ref[key] - test[key]);
    delta[key] = +diff.toFixed(6);
    if (diff > limit) failed.push(key);
  }
  delete ref.palette;
  delete test.palette;
  return { reference: ref, candidate: test, delta, failed, ok: !failed.length };
}

function frame(file, time) {
  const data = execFileSync('ffmpeg', ['-v', 'error', '-nostdin', ...(time ? ['-ss', String(time)] : []),
    '-i', resolve(file), '-frames:v', '1', '-pix_fmt', 'rgb24', '-f', 'image2pipe', '-vcodec', 'ppm', '-'],
    { maxBuffer: 128 * 1024 * 1024, windowsHide: true });
  const match = /^P6\s+(\d+)\s+(\d+)\s+255\s/.exec(data.subarray(0, 64).toString('ascii'));
  if (!match) throw new Error('No frame at ' + time + 's in ' + file);
  return { width: +match[1], height: +match[2], rgb: data.subarray(match[0].length) };
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const [a, b, ...args] = process.argv.slice(2);
  if (!b) {
    console.error('node render/compare.mjs ref.png test.png [--crop x,y,w,h] [--limits limits.json] [seconds ...]\nnode render/compare.mjs --claims drawing.json');
    process.exitCode = 2;
  } else {
    const read = file => JSON.parse(readFileSync(file, 'utf8'));
    let results;
    if (a === '--claims') results = Studio.check(read(b));
    else {
      const options = {}, times = [];
      while (args.length) {
        const key = args.shift();
        if (key === '--crop') options.crop = args.shift().split(',').map(Number);
        else if (key === '--limits') options.limits = read(args.shift());
        else if (Number.isFinite(+key) && +key >= 0) times.push(+key);
        else throw new Error('Unexpected argument ' + key);
      }
      results = (times.length ? times : [0]).map(t => ({ t, ...compare(frame(a, t), frame(b, t), options) }));
    }
    console.log(JSON.stringify(results, null, 2));
    if (results.some(r => !r.ok)) process.exitCode = 1;
  }
}
