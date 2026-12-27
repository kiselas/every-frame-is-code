// Checks the card table (63-hands.md) in a browser: through an open mouth nobody sees clothes, whoever sits there, and the same moment gives the same picture.
// The clothes are green; what is not green with the mouth shut must not become green when it opens. Usage: node runtime/test/cardtable.check.mjs        (needs Chrome, like the others)
import { fileURLToPath } from 'node:url'; import fs from 'node:fs'; import path from 'node:path'; import { finish, launchBrowser, leave } from '../../render/browser.mjs';
const dir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..'), src = fs.readFileSync(path.join(dir, 'blocks-cardtable.js'), 'utf8'), needs = /^\/\/ needs: (.+)$/m.exec(src)[1].split(', ');
const browser = await launchBrowser(), page = await browser.newPage(), fails = []; page.on('pageerror', e => fails.push('page error: ' + e.message)); page.on('console', m => { if (m.type() === 'error') fails.push('error: ' + m.text()); });
await page.setContent('<body></body>'); for (const f of ['blocks.js', ...needs, 'blocks-cardtable.js'].filter((f, i, a) => a.indexOf(f) === i)) await page.addScriptTag({ path: path.join(dir, f) });
const res = await page.evaluate(() => {
  const W = 540, H = 960, R = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true }), c = Object.assign(document.createElement('canvas'), { width: W, height: H }), g = c.getContext('2d', { willReadFrequently: true }), out = [];
  for (const who of Table.WHO().filter(n => n !== 'guest')) { // the guest wears a helmet: its chin guard goes down and the neck behind it is there to be seen
    const o = { who, look: 'ink', sign: 'WC', colors: { jacket: '#00c800', knit: '#00c800' } }, S = Table.stage(THREE, R, o), s = CardTable.stateAt({ ...o, door: [], cam: 'face', shutter: 1, clock: 'shot', tricks: ['rest'] }, .9, .9, W, H);
    const shot = (face, head) => { S.pose({ ...s, face: { ...s.face, ...face }, head: { ...s.head, ...head } }); S.render(W, H); g.drawImage(R.domElement, 0, 0, W, H); return g.getImageData(0, 0, W, H).data; }, green = (d, i) => d[i + 1] > 1.5 * d[i] && d[i + 1] > 1.5 * d[i + 2] && d[i + 1] > 30;
    let seen = 0, cloth = 0; for (const [face, head] of [[{ mouth: 1 }, {}], [{ mouth: .9, round: 1 }, { yaw: .5, pitch: .12 }]]) { const a = shot({ mouth: 0 }, head), b = shot(face, head); for (let i = 0; i < a.length; i += 4) { if (green(a, i)) cloth++; else if (green(b, i)) seen++; } }
    const a = shot({ mouth: 1 }, {}), b = shot({ mouth: 1 }, {}); let other = 0; for (let i = 0; i < a.length; i++) if (a[i] !== b[i]) other++; out.push({ who, seen, cloth, other });
  } return out;
});
for (const r of res) { const bad = [r.seen > 12 && `${r.seen} pixels of clothes are seen through the mouth`, r.cloth < 5000 && 'the clothes are not green: the check sees nothing', r.other && 'the same moment gives another picture'].filter(Boolean); console.log(`${bad.length ? 'FAIL' : 'ok  '} ${r.who.padEnd(13)} ${bad.join('; ') || `clothes ${r.cloth}, through the mouth ${r.seen}`}`); fails.push(...bad.map(b => `${r.who}: ${b}`)); }
for (const f of fails) console.error('  ' + f); console.log(fails.length ? `cardtable check: ${fails.length} failure(s)` : 'cardtable check: ok'); await leave([browser]); finish(fails.length ? 1 : 0);
