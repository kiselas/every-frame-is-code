// The browser of the render tools: one place that starts Chrome, gives a page its web fonts from a cache on the disk, and leaves without waiting for Chrome to go away.
//
//   const browser = await launchBrowser(['--hide-scrollbars'])
//   const page = await openTab(browser)            a page with the font cache
//   await leave([browser])                         close, but never wait longer than a moment
//   finish(code)                                   end the process now; Chrome goes away on its own, a small process of its own clears its folder
//
// Fonts: a film names its fonts on Google Fonts. Without a cache every browser of every render fetches them again, and one slow answer stops the
// render (page.goto: Timeout) or, worse, leaves the film in a fallback font. The first render fetches a file once; the next ones are offline.
// MOTION_KIT_GPU=high draws on the strong graphics card of a laptop with two: Chrome takes the weak one by itself, and a heavy 3D scene is several times slower on it.
// The cache is ~/.cache/motion-kit/fonts (MOTION_KIT_CACHE names another folder; delete it to fetch again).
import { chromium } from 'playwright-core';
import { spawn } from 'node:child_process';
import { createHash } from 'node:crypto';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

export const launchOpts = process.env.CHROME_PATH ? { executablePath: process.env.CHROME_PATH } : { channel: 'chrome' };
const TEMP = ['TEMP', 'TMP', 'TMPDIR'], own = path.join(os.tmpdir(), `motion-kit-chrome-${process.pid}`);     // the profiles of this process's browsers
let starting = 0, before = null;
/** Start Chrome. Its profile goes to a folder of this process, so that finish() can hand the folder over instead of waiting for it. */
export async function launchBrowser(args = []) {
  if (!starting++) { fs.mkdirSync(own, { recursive: true }); before = TEMP.map(k => process.env[k]); TEMP.forEach(k => { process.env[k] = own; }); }
  try { return await chromium.launch({ ...launchOpts, args: ['--force-color-profile=srgb', ...(process.env.MOTION_KIT_GPU === 'high' ? ['--force_high_performance_gpu'] : []), ...args] }); }
  finally { if (!--starting) TEMP.forEach((k, i) => { if (before[i] === undefined) delete process.env[k]; else process.env[k] = before[i]; }); }
}

export const fontCacheDir = () => path.join(process.env.MOTION_KIT_CACHE || path.join(os.homedir(), '.cache', 'motion-kit'), 'fonts');

/** One font file or stylesheet: from the disk, else from the network (twice, 8 s each) and then kept. -> { type, body } or null. */
export async function cachedFont(url, { dir = fontCacheDir(), get, tries = 2 } = {}) {
  const file = path.join(dir, createHash('sha256').update(url).digest('hex').slice(0, 32));
  try { const type = fs.readFileSync(file + '.type', 'utf8'); return { type, body: fs.readFileSync(file) }; } catch { /* not kept yet */ }
  for (let i = 0; i < tries; i++) {
    try {
      const got = await get(url);
      if (!got) continue;
      try {                                                       // several workers may write the same file: each writes its own and renames it
        fs.mkdirSync(dir, { recursive: true });
        const tmp = `${file}.${process.pid}.${Math.random().toString(36).slice(2)}`;
        fs.writeFileSync(tmp, got.body); fs.renameSync(tmp, file);
        fs.writeFileSync(tmp, got.type); fs.renameSync(tmp, file + '.type');                 // last: it says that the body is whole
      } catch { /* a folder that cannot be written: the font still loads, it is only not kept */ }
      return got;
    } catch { /* the next try */ }
  }
  return null;
}

/** A new page whose requests to Google Fonts are answered from the cache. A font that cannot be had is named once, on stderr. */
export async function openTab(browser, options) {
  const page = await browser.newPage(options); let named = false;
  page.setDefaultNavigationTimeout(120000);                      // the usual 30 s is not enough on a machine that is busy with something else
  // Fetch.enable with patterns, not page.route(): a route pauses every request of the page, and raw capture sends each frame (8 MB) as one: 300 to 500 ms a frame
  const cdp = await page.context().newCDPSession(page), send = (m, o) => cdp.send(m, o).catch(() => {});                  // the page may have gone
  cdp.on('Fetch.requestPaused', async ({ requestId, request: { url, headers }, responseStatusCode, responseErrorReason, responseHeaders = [] }) => {
    if (responseStatusCode === undefined && !responseErrorReason) {
      const font = await cachedFont(url, { get: async () => { const r = await fetch(url, { headers: { 'user-agent': headers['User-Agent'] || '' }, signal: AbortSignal.timeout(8000) }); return r.ok ? { type: r.headers.get('content-type') || 'application/octet-stream', body: Buffer.from(await r.arrayBuffer()) } : null; } });
      if (font) return send('Fetch.fulfillRequest', { requestId, responseCode: 200, responseHeaders: [{ name: 'content-type', value: font.type }, { name: 'access-control-allow-origin', value: '*' }], body: font.body.toString('base64') });
      return send('Fetch.continueRequest', { requestId, interceptResponse: true });                                       // Chrome knows the proxy of the system, Node does not
    }
    if (responseStatusCode === 200) {
      const got = await cdp.send('Fetch.getResponseBody', { requestId }).catch(() => null), type = responseHeaders.find(h => h.name.toLowerCase() === 'content-type');
      if (got) await cachedFont(url, { get: async () => ({ type: type ? type.value : 'application/octet-stream', body: Buffer.from(got.body, got.base64Encoded ? 'base64' : 'utf8') }) });
      return send('Fetch.continueRequest', { requestId });
    }
    if (!named) { named = true; console.error(`[fonts] could not fetch ${url.slice(0, 110)}: the film is drawn in a fallback font`); }
    return send('Fetch.failRequest', { requestId, errorReason: 'Failed' });
  });
  await cdp.send('Fetch.enable', { patterns: ['https://fonts.googleapis.com/*', 'https://fonts.gstatic.com/*'].map(urlPattern => ({ urlPattern })) });
  return page;
}

/** Ask the browsers to close and give them a moment. On some machines Chrome takes tens of seconds to go away, and the work is already done. */
export const leave = (browsers, ms = 400) => Promise.race([Promise.all(browsers.map(b => b.close().catch(() => {}))), new Promise(r => setTimeout(r, ms))]);

/**
 * End the process now. Left alone, Playwright would first run taskkill for every browser and then retry the removal of its profile, all of it blocking:
 * over a minute was measured on a busy Windows machine. Call leave() first: Chrome has been asked to close, and it also closes when its pipe breaks.
 */
export function finish(code = process.exitCode || 0) {
  const end = () => {
    process.removeAllListeners('exit');
    try { fs.rmSync(own, { recursive: true, force: true }); } catch { /* Chrome still holds it */ }
    if (fs.existsSync(own)) {
      const job = `const fs=require('fs'),d=process.argv[1];let n=0;const go=()=>{try{fs.rmSync(d,{recursive:true,force:true})}catch{}if(fs.existsSync(d)&&n++<60)setTimeout(go,2000)};go()`;
      spawn(process.execPath, ['-e', job, own], { detached: true, stdio: 'ignore', windowsHide: true, cwd: os.homedir() }).unref();
    }
    process.exit(code);
  };
  // a pipe takes what was printed before it closes
  process.stdout.write('', () => process.stderr.write('', end));
}
