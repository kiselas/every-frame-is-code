// The check before a render: each mistake in a small page of its own, and a clean page that must stay clean. Also the font cache, and raw capture at half size.
// Usage: node render/test/preflight.check.mjs        (needs Chrome; the network is not needed)
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { cachedFont, finish, launchBrowser, leave, openTab } from '../browser.mjs';
import { preflight } from '../preflight.mjs';
import { pageURL } from '../page-url.mjs';
import { openRawCapture } from '../raw-capture.mjs';

const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'preflight-'));
process.env.MOTION_KIT_CACHE = dir;                                      // an empty cache: nothing from this machine helps the test
const page = (name, draw, head = '') => { const f = path.join(dir, name + '.html'); fs.writeFileSync(f, `<!doctype html>${head}<style>body{margin:0}canvas{display:block}</style><canvas width="270" height="480"></canvas><script>
const x=document.querySelector('canvas').getContext('2d'),bg=()=>{x.fillStyle='#e9e1cd';x.fillRect(0,0,270,480);},bar=(k)=>{x.fillStyle='#b3261e';x.fillRect(20,60,230*k,180);};
window.__meta={W:270,H:480,FPS:30,DURATION:4};window.__draw=t=>{${draw}};window.__draw(0);window.__ready=true;</script>`); return f; };
const moving = 'bg();bar(.2+t/5);';
const cases = [
  ['clean', page('clean', moving), []],
  ['held opening', page('held', 'bg();bar(t<1?.2:t/4);'), ['warn opening']],
  ['blank frames', page('blank', `bg();if(t<1.4||t>2.6)bar(.2+t/5);`), ['error blank']],
  ['throws while loading', page('throws', 'nothing.here;'), ['error page']],
  ['throws later', page('later', `${moving}if(t>2)nothing.here;`), ['error page']],
  ['a font that does not exist', page('font', moving, '<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=No+Such+Font+Here&display=block">'), ['error font']],
  ['a text that did not fit', page('fit', `${moving}if(t>1&&!window.w){window.w=1;console.warn('the statement did not fit');}`), ['warn fit']],
];
const browser = await launchBrowser(['--hide-scrollbars']);
try {
  await Promise.all(cases.map(async ([name, file, want]) => {
    const got = [...new Set((await preflight(browser, file)).map(f => `${f.level} ${f.rule}`))].sort();
    assert.deepEqual(got, want, name); console.log(`  ok  ${name}`);
  }));
  // the cache: one answer from the network, then the disk; a failure is tried again and is not kept
  let calls = 0; const get = async () => { calls++; return { type: 'font/woff2', body: Buffer.from('font') }; }, fonts = path.join(dir, 'f');
  await cachedFont('https://fonts.gstatic.com/a', { dir: fonts, get }); const again = await cachedFont('https://fonts.gstatic.com/a', { dir: fonts, get });
  assert.equal(calls, 1); assert.equal(String(again.body), 'font'); assert.equal(again.type, 'font/woff2');
  let tries = 0; assert.equal(await cachedFont('https://fonts.gstatic.com/b', { dir: fonts, get: async () => { tries++; throw new Error('offline'); } }), null); assert.equal(tries, 2);
  assert.equal(await cachedFont('https://fonts.gstatic.com/b', { dir: fonts, get }).then(f => String(f.body)), 'font', 'a failure is not remembered'); console.log('  ok  the font cache');
  // raw capture at half size: the size, and the colours of the two flat areas
  const p = await openTab(browser); await p.setViewportSize({ width: 270, height: 480 }); await p.goto(pageURL(cases[0][1])); const raw = await openRawCapture(p, 270, 480, .5);
  const { data } = await raw.capture(1, 0), at = (x, y) => [...data.subarray((y * 135 + x) * 4, (y * 135 + x) * 4 + 4)]; raw.close();
  assert.equal(data.length, 135 * 240 * 4); assert.deepEqual(at(20, 60), [0xb3, 0x26, 0x1e, 255]); assert.deepEqual(at(130, 230), [0xe9, 0xe1, 0xcd, 255]); console.log('  ok  raw capture at half size');
  console.log('\npreflight checks passed');
} catch (e) { console.error(e.message); process.exitCode = 1; } finally { await leave([browser]); fs.rmSync(dir, { recursive: true, force: true }); }
finish();
