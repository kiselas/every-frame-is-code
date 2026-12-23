// Style packs (39-style-packs.md): list them, check them, and show one film in all of them.
// Usage: node styles.mjs                                    the packs: id, fonts, what each is for
//        node styles.mjs lint [id ...] [--fonts]            check the packs (all by default); --fonts also asks Google Fonts whether both
//                                                           families have the weights the runtime draws with and the scripts the pack declares
//        node styles.mjs matrix <out/film.html> [--styles a,b,c] [--at hook,2.5,end] [--out DIR]
//                                                           one finished short (a page written by make.mjs) in every pack: stills of a few shots,
//                                                           a gallery page (DIR/index.html, default <film dir>/styles) and one image (DIR/matrix.jpg)
// Exit code: 0 fine, 1 a pack has errors, 2 the tool failed. Chrome: CHROME_PATH or the installed Chrome.
import { fileURLToPath, pathToFileURL } from 'node:url';
import { createRequire } from 'node:module';
import fs from 'node:fs';
import path from 'node:path';

const here = path.dirname(fileURLToPath(import.meta.url)), root = path.resolve(here, '..');
const Styles = createRequire(import.meta.url)('../runtime/styles.js');
function fail(msg) { console.error(msg); process.exit(2); }

/** The packs of the kit, and those in `extra` (a styles/ folder next to a spec): { id: pack }. */
export function loadPacks(extra) {
  const packs = {};
  for (const d of [path.join(root, 'styles'), extra].filter(d => d && fs.existsSync(d)))
    for (const f of fs.readdirSync(d).filter(f => f.endsWith('.json')).sort()) {
      let p; try { p = JSON.parse(fs.readFileSync(path.join(d, f), 'utf8')); } catch (e) { throw new Error(`${path.join(d, f)}: ${e.message}`); }
      packs[p.id || f.slice(0, -5)] = Object.assign(p, { __file: f.slice(0, -5) });
    }
  return packs;
}

/** What Google Fonts says about a family at these weights: { ok, subsets } (ok false: the family or a weight does not exist there). */
async function askFonts(family, weights) {
  const url = `https://fonts.googleapis.com/css2?family=${encodeURIComponent(family).replace(/%20/g, '+')}:wght@${weights}&display=block`;
  const r = await fetch(url, { headers: { 'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0 Safari/537.36' } });
  if (!r.ok) return { ok: false, subsets: [] };
  return { ok: true, subsets: [...new Set([...(await r.text()).matchAll(/\/\* ([a-z-]+) \*\//g)].map(m => m[1]))] };
}

async function lint(ids, fonts) {
  const packs = loadPacks();
  let errors = 0;
  for (const id of ids.length ? ids : Object.keys(packs)) {
    const p = packs[id];
    if (!p) fail(`no style pack "${id}": ${Object.keys(packs).join(', ')}`);
    const found = Styles.lint(p, p.__file);
    if (fonts && p.fonts) for (const [role, w] of [['display', '500;700'], ['mono', '500;600']]) {
      if (!p.fonts[role]) continue;
      const a = await askFonts(p.fonts[role], w).catch(e => ({ error: e.message }));
      if (a.error) found.push({ level: 'warn', message: `fonts.${role}: could not ask Google Fonts (${a.error})` });
      else if (!a.ok) found.push({ level: 'error', message: `fonts.${role} "${p.fonts[role]}" is not on Google Fonts with the weights ${w}` });
      else for (const s of (p.scripts || []).filter(s => !a.subsets.includes(s))) found.push({ level: 'error', message: `fonts.${role} "${p.fonts[role]}" has no ${s} letters, but "scripts" promises them` });
    }
    errors += found.filter(f => f.level === 'error').length;
    console.log(`${id.padEnd(16)} ${found.length ? '' : 'ok'}`);
    for (const f of found) console.log(`  ${f.level.padEnd(5)} ${f.message}`);
  }
  return errors ? 1 : 0;
}

function list() {
  const packs = loadPacks();
  for (const p of Object.values(packs)) console.log(`${p.id.padEnd(16)} ${p.title}  (${p.fonts.display} / ${p.fonts.mono})\n${''.padEnd(17)}${p.use}${p.avoid ? `\n${''.padEnd(17)}Not for: ${p.avoid}` : ''}`);
  console.log(`\n${Object.keys(packs).length} packs in styles/. In a spec: "style": { "pack": "riso" }. For one build: node render/make.mjs spec.json --style riso. A finished page: film.html?pack=riso`);
  return 0;
}

const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

async function matrix(film, { styles, at, out }) {
  if (!film || !fs.existsSync(film)) fail('usage: node styles.mjs matrix <out/film.html> [--styles a,b] [--at shot,seconds] [--out DIR]');
  const { chromium } = await import('playwright-core');
  const { pageURL, pageReady } = await import('./page-url.mjs');
  // the film is out/film.html next to its spec: a styles/ folder there holds the film's own packs
  const packs = loadPacks(path.join(path.dirname(path.resolve(film)), '..', 'styles')), ids = styles.length ? styles : Object.keys(packs);
  for (const id of ids) if (!packs[id]) fail(`no style pack "${id}": ${Object.keys(packs).join(', ')}`);
  const dir = path.resolve(out || path.join(path.dirname(film), 'styles'));
  fs.mkdirSync(dir, { recursive: true });
  const launch = process.env.CHROME_PATH ? { executablePath: process.env.CHROME_PATH } : { channel: 'chrome' };
  const browser = await chromium.launch({ ...launch, args: ['--force-color-profile=srgb', '--hide-scrollbars'] });
  const rows = [];
  let portrait = true;
  try {
    for (const id of ids) {
      const page = await browser.newPage(), logs = [];
      page.on('pageerror', e => logs.push(e.message));
      page.on('console', m => { if (m.type() === 'warning' || m.type() === 'error') logs.push(m.text()); });
      const ready = pageReady(page);
      await page.goto(pageURL(`${path.resolve(film)}?pack=${id}`));
      await ready();
      const meta = await page.evaluate(() => window.__meta), shots = await page.evaluate(() => (window.__shots || []).map(s => ({ id: s.id, start: s.start, end: s.end })));
      portrait = meta.H > meta.W;
      await page.setViewportSize({ width: meta.W, height: meta.H });
      // by default three shots: near the start, in the middle, near the end
      const picks = at.length ? at : shots.length >= 3 ? [shots[0].id, shots[Math.floor(shots.length / 2)].id, shots[shots.length - 1].id] : ['0.5'];
      const frames = [];
      for (const a of picks) {
        const s = shots.find(x => x.id === a.split('@')[0]);
        const t = s ? s.start + (s.end - s.start) * Number(a.split('@')[1] || .7) : Number(a);
        if (!Number.isFinite(t)) fail(`--at ${a}: not a shot of this film (${shots.map(x => x.id).join(', ')}) and not a number of seconds`);
        await page.evaluate(t => window.__draw(t), t);
        const name = `${id}-${String(a).replace(/[^a-z0-9.]+/gi, '_')}.jpg`;
        await page.locator('canvas').first().screenshot({ path: path.join(dir, name), type: 'jpeg', quality: 86 });
        frames.push({ name, label: s ? s.id : `${t} s` });
      }
      const fits = logs.filter(l => /fit|shrunk|wider/i.test(l)).length, errs = logs.filter(l => !/fit|shrunk|wider/i.test(l));
      rows.push({ pack: packs[id], frames, fits, errs });
      console.log(`${id.padEnd(16)} ${frames.length} still(s)${fits ? `, ${fits} text-fit warning(s)` : ''}${errs.length ? `, ${errs.length} page message(s): ${errs[0].slice(0, 120)}` : ''}`);
      await page.close();
    }
    const live = path.relative(dir, path.resolve(film)).replace(/\\/g, '/');
    const sw = T => ['bg', 'card', 'ink', 'muted', 'accent', 'ok'].map(k => `<i style="background:${T[k]}" title="${k} ${T[k]}"></i>`).join('');
    const html = `<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>One film, ${rows.length} style packs</title>
<style>
body{margin:0;background:#f4f2ec;color:#1b1c1d;font:15px/1.45 system-ui,-apple-system,"Segoe UI",sans-serif}
main{max-width:1500px;margin:0 auto;padding:28px 24px 64px}h1{font-size:24px;margin:0 0 4px}p{margin:4px 0;max-width:80ch}.muted{color:#6b6860}
section{display:grid;grid-template-columns:300px 1fr;gap:20px;padding:20px 0;border-top:1px solid #dcd7ca;align-items:start}
h2{font-size:18px;margin:0}code{font:13px ui-monospace,Consolas,monospace}
.sw{display:flex;margin:8px 0 2px}.sw i{width:30px;height:20px;border:1px solid rgba(0,0,0,.18);margin-right:-1px}
.shots{display:flex;gap:10px;flex-wrap:wrap}.shots figure{margin:0}.shots img{display:block;height:${portrait ? 420 : 200}px;border-radius:4px;border:1px solid rgba(0,0,0,.15)}
figcaption{font-size:12px;color:#6b6860;margin-top:3px}a{color:#b3261e}.warn{color:#a15c00;font-size:13px}
</style><main><h1>One film, ${rows.length} style packs</h1>
<p class="muted">The same spec and the same shots: only <code>style.pack</code> changes. Open a pack live by adding <code>?pack=id</code> to the film's address.</p>
${rows.map(r => `<section><div><h2>${esc(r.pack.title)}</h2><code>${esc(r.pack.id)}</code> · <a href="${live}?pack=${r.pack.id}">live</a>
<div class="sw">${sw(r.pack.themes.main)}</div><div class="sw">${sw(r.pack.themes.alt)}</div>
<p>${esc(r.pack.use)}</p>${r.pack.avoid ? `<p class="muted">Not for: ${esc(r.pack.avoid)}</p>` : ''}
<p class="muted">${esc(r.pack.fonts.display)} · ${esc(r.pack.fonts.mono)}</p>${r.fits ? `<p class="warn">${r.fits} text-fit warning(s) in the stills: run textcheck on this pack</p>` : ''}</div>
<div class="shots">${r.frames.map(f => `<figure><img src="${f.name}" alt="${esc(r.pack.title)}: ${esc(f.label)}"><figcaption>${esc(f.label)}</figcaption></figure>`).join('')}</div></section>`).join('\n')}
</main></html>`;
    fs.writeFileSync(path.join(dir, 'index.html'), html);
    const sheet = await browser.newPage({ viewport: { width: 1500, height: 900 } });
    await sheet.goto(pathToFileURL(path.join(dir, 'index.html')).href);
    await sheet.screenshot({ path: path.join(dir, 'matrix.jpg'), type: 'jpeg', quality: 84, fullPage: true });
  } finally { await browser.close(); }
  console.log(`gallery: ${path.join(dir, 'index.html')}\nimage:   ${path.join(dir, 'matrix.jpg')}`);
  return 0;
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const args = process.argv.slice(2);
  const flag = n => { const i = args.indexOf(n); if (i < 0) return false; args.splice(i, 1); return true; };
  const opt = (n, d) => { const i = args.indexOf(n); if (i < 0) return d; const v = args.splice(i, 2)[1]; if (v === undefined) fail(`${n} needs a value`); return v; };
  const csv = s => s ? s.split(',').map(x => x.trim()).filter(Boolean) : [];
  const fonts = flag('--fonts'), styles = csv(opt('--styles', '')), at = csv(opt('--at', '')), out = opt('--out', null);
  const [cmd, ...rest] = args;
  try {
    process.exitCode = !cmd || cmd === 'list' ? list() : cmd === 'lint' ? await lint(rest, fonts) : cmd === 'matrix' ? await matrix(rest[0], { styles, at, out })
      : fail('usage: node styles.mjs [list] | lint [id ...] [--fonts] | matrix <out/film.html> [--styles a,b] [--at shot,seconds] [--out DIR]');
  } catch (e) { fail(e.message); }
}
