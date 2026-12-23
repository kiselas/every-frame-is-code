// Run from the repository root. --previews also generates the four gallery thumbnails.
import { chromium } from 'playwright-core';
import assert from 'node:assert/strict';
import { writeFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';
import { execFileSync } from 'node:child_process';
import { pageURL } from '../page-url.mjs';

const browser = await chromium.launch(process.env.CHROME_PATH ?
  { executablePath: process.env.CHROME_PATH } : { channel: 'chrome' });
const page = await browser.newPage({ viewport: { width: 1360, height: 850 } });
const errors = [];
page.on('pageerror', e => errors.push(e.message));
try {
  for (const [id, t] of [['anatomy',5], ['diorama',3.9], ['paint',9.2], ['craft',4]]) {
    await page.goto(pageURL('examples/' + id + '/film.html'));
    await page.waitForFunction(() => window.__ready);
    const shot = await page.evaluate(async t => {
      const c = document.querySelector('canvas'), sample = document.createElement('canvas');
      sample.width = 640; sample.height = 360;
      const g = sample.getContext('2d');
      async function draw(time) {
        await window.__draw(time);
        g.clearRect(0,0,640,360);
        g.drawImage(c,0,0,640,360);
        return sample.toDataURL();
      }
      const a = await draw(t), b = await draw(1.2), again = await draw(t);
      return { same: a === again, changes: a !== b, jpeg: sample.toDataURL('image/jpeg',.92).split(',')[1] };
    }, t);
    assert.ok(shot.same && shot.changes, id + ' seek');
    if (process.argv.includes('--previews'))
      writeFileSync('examples/' + id + '/preview.jpg', Buffer.from(shot.jpeg, 'base64'));
    console.log(id, 'seek OK');
  }
  await page.goto(pathToFileURL('examples/index.html').href);
  await page.waitForFunction(() => [...document.images].every(img => img.naturalWidth > 0));
  const frame = page.frameLocator('iframe');
  await frame.locator('#seek').waitFor();
  await frame.locator('#seek').evaluate(input => {
    input.value = '5';
    input.dispatchEvent(new Event('input'));
  });
  const scene = () => page.frames().find(f => f.parentFrame());
  await scene().waitForFunction(() => window.__film?.t === 5 && !window.__film.preview.playing);
  if (process.env.MK_GALLERY_IMAGE) await page.screenshot({path:process.env.MK_GALLERY_IMAGE});
  await page.locator('a[href="#craft"]').click();
  await scene().waitForFunction(() => window.__film?.preview && location.pathname.includes('craft'));
  await scene().evaluate(() => {
    window.__film.preview.pause();
    window.__film.preview.seek(4);
  });
  await scene().waitForFunction(() => window.__film.t === 4);
  const frames = new Set();
  for (const mode of ['wood','paper','clay','felt','gingerbread','pixel','ascii']) {
    await frame.locator('button[value="'+mode+'"]').click();
    frames.add(await scene().evaluate(async () => {
      await new Promise(requestAnimationFrame);
      if (window.__film.t !== 4) throw Error('Material switch moved the playhead');
      return document.querySelector('canvas').toDataURL();
    }));
  }
  assert.equal(frames.size,7);
  console.log('Gallery, preview clock and seven distinct treatments OK');

  await page.locator('header a').click();
  const buffer = execFileSync('ffmpeg',['-v','error','-f','lavfi','-i','testsrc2=s=160x90:r=30:d=2',
    '-vcodec','libvpx-vp9','-f','webm','-'], {windowsHide:true});
  await page.setInputFiles('#film',{name:'test.webm',mimeType:'video/webm',buffer});
  await page.waitForFunction(() => document.querySelector('video').readyState >= 2);
  // the piped WebM has no duration in its header: for a moment the page sees Infinity, and seeking must work then too
  assert.equal(await page.evaluate(() => {
    const v = document.querySelector('video');
    Object.defineProperty(v, 'duration', { value: Infinity, configurable: true });
    seek(.5);
    const t = v.currentTime;
    delete v.duration; seek(0);
    return t;
  }), .5);
  await page.setInputFiles('#map',{name:'cue.json',mimeType:'application/json',
    buffer:Buffer.from(JSON.stringify({offset:.25,beats:[0,.5,1,1.5],downbeats:[0]}))});
  await page.selectOption('#alignment','full');
  await page.click('#snap');
  await page.fill('#note','Adjust motion');
  await page.press('#note','Enter');
  assert.match(await page.textContent('#notes'),/0.250 sAdjust motion/);
  const download=page.waitForEvent('download');
  await page.click('#save');
  assert.equal((await download).suggestedFilename(),'review.json');
  assert.deepEqual(errors,[]);
  console.log('Review, music alignment, notes and export OK');
} finally { await browser.close(); }
