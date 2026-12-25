// The mistakes that cost a whole render, found in the page before it: a few seconds instead of a few minutes. render/make.mjs runs it before every render.
// Usage: node preflight.mjs <page.html>          exit code 1: an error (do not render), 0: clean or warnings only
//
//   error    the page threw, a web font did not load (the film would be drawn in a fallback font), a frame is one flat colour in the middle of the film
//   warning  the opening does not move, a text did not fit and was shrunk, anything else the page logged
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { finish, launchBrowser, leave, openTab } from './browser.mjs';
import { pageReady, pageURL } from './page-url.mjs';
import { LIMITS } from './qa-lib.mjs';

/** -> [{ level: 'error' | 'warn', rule, message, fix? }] */
export async function preflight(browser, input, { step = .5 } = {}) {
  const page = await openTab(browser), found = new Map(), put = (level, rule, message, fix) => { if (!found.has(rule + message)) found.set(rule + message, { level, rule, message, fix }); };
  page.on('pageerror', e => put('error', 'page', e.message));
  // a font that could not be fetched is reported by name below
  page.on('console', m => { if (['warning', 'error'].includes(m.type()) && !/Failed to load resource|willReadFrequently|GPU stall/.test(m.text())) put('warn', m.type() === 'error' ? 'page' : 'fit', m.text()); });
  const ready = pageReady(page);
  try { await page.goto(pageURL(input)); await ready(); } catch (e) { put('error', 'page', e.message.split('\n')[0]); await page.close().catch(() => {}); return [...found.values()]; }
  const seen = await page.evaluate(async ({ step, lag }) => {
    const { W, H, DURATION: D } = window.__meta, src = document.querySelector('canvas'), w = 108, h = Math.max(1, Math.round(w * H / W));
    const small = Object.assign(document.createElement('canvas'), { width: w, height: h }).getContext('2d', { willReadFrequently: true, alpha: false }); small.imageSmoothingQuality = 'high';
    const frame = async t => { await window.__draw(t); small.drawImage(src, 0, 0, w, h); const d = small.getImageData(0, 0, w, h).data, g = new Float32Array(w * h); for (let i = 0; i < g.length; i++) g[i] = .299 * d[i * 4] + .587 * d[i * 4 + 1] + .114 * d[i * 4 + 2]; return g; };
    const first = await frame(0), later = await frame(Math.min(lag, D - 1e-3)); let opening = 0; for (let i = 0; i < first.length; i++) opening += Math.abs(first[i] - later[i]) / first.length;
    const flat = []; for (let t = step; t < D - .6; t += step) { const g = await frame(t); let lo = 255, hi = 0; for (const v of g) { if (v < lo) lo = v; if (v > hi) hi = v; } if (hi - lo < 3) flat.push(t); }
    const wanted = [...document.querySelectorAll('link[href*="fonts.googleapis.com/css"]')].flatMap(l => new URL(l.href).searchParams.getAll('family').map(f => f.split(':')[0]));
    const faces = [...document.fonts], name = f => f.family.replace(/["']/g, '');
    return { opening, flat, missing: [...new Set(wanted)].filter(n => { const own = faces.filter(f => name(f) === n); return !own.length || (own.some(f => f.status === 'error') && !own.some(f => f.status === 'loaded')); }) };
  }, { step, lag: LIMITS.frame0Lag }).catch(e => { put('error', 'page', e.message.split('\n')[0]); return null; });
  if (seen) {
    for (const f of seen.missing) put('error', 'font', `the font "${f}" did not load: the film would be drawn in a fallback font`, 'check the name on fonts.google.com and the connection; a font that was fetched once is kept in ~/.cache/motion-kit/fonts');
    if (seen.flat.length) put('error', 'blank', `the picture is one flat colour at ${seen.flat.slice(0, 5).map(t => t.toFixed(1)).join(', ')} s${seen.flat.length > 5 ? ' and later' : ''}`, 'a shot without a picture, or a picture that starts too late');
    if (seen.opening < LIMITS.frame0Min) put('warn', 'opening', `the opening does not move: frame 0 and the frame ${LIMITS.frame0Lag} s later differ by ${seen.opening.toFixed(2)} (at least ${LIMITS.frame0Min})`, 'start the first picture already in motion: a build that is halfway, a camera that travels (19-vertical.md)');
  }
  await page.close().catch(() => {});
  return [...found.values()];
}
export const print = list => { for (const f of list) console.log(`  ${f.level.padEnd(5)} [${f.rule}] ${f.message}${f.fix ? '\n        fix: ' + f.fix : ''}`); };

if (process.argv[1] && import.meta.url === pathToFileURL(path.resolve(process.argv[1])).href) {
  const [input] = process.argv.slice(2);
  if (!input) { console.error('usage: node preflight.mjs <page.html>'); process.exit(2); }
  const browser = await launchBrowser(), list = await preflight(browser, input); await leave([browser]);
  print(list); console.log(`${input}: ${list.filter(f => f.level === 'error').length} error(s), ${list.filter(f => f.level === 'warn').length} warning(s)`);
  finish(list.some(f => f.level === 'error') ? 1 : 0);
}
