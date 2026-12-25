// Style packs (39-style-packs.md): list them, check them, and show one film in all of them.
// Usage: node styles.mjs                                    the packs: id, fonts, what each is for
//        node styles.mjs lint [id | file.json ...] [--fonts] check the packs (all of the kit by default); --fonts also asks Google Fonts whether both
//                                                           families have the weights the runtime draws with and the scripts the pack declares
//        node styles.mjs matrix <out/film.html> [--styles a,b,c] [--at hook,2.5,end] [--out DIR]
//                                                           one finished short (a page written by make.mjs) in every pack: stills of a few shots,
//                                                           a gallery page (DIR/index.html, default <film dir>/styles) and one image (DIR/matrix.jpg)
//        node styles.mjs variants <out/film.html> [--n 9] [--mixes a,b] [--at shot@0.6] [--out DIR]
//                                                           one film in the ready mixtures of pack, finish, light and material (46-looks.md): one image to choose by
//        node styles.mjs gallery <out/film.html> [--at shot@0.8] [--out DIR]
//                                                           the public gallery of examples/styles/: a small still per pack (DIR/stills/<id>.jpg), the page with
//                                                           one live player and a card per pack (DIR/index.html) and a share image (DIR/preview.jpg).
//                                                           DIR defaults to the folder of the spec. Run it after adding or changing a pack
//        node styles.mjs brand <brand.json> [--out DIR]     a pack made of a brand's own colours and fonts: written to styles/<id>.json next to brand.json,
//                                                           with a note for every colour that had to be shaded to stay readable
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
  for (let id of ids.length ? ids : Object.keys(packs)) {
    // a pack of the kit by its id, or any pack by its file: a film's own styles/acme.json
    if (id.endsWith('.json') && fs.existsSync(id)) {
      const file = id; id = path.basename(file, '.json');
      try { packs[id] = Object.assign(JSON.parse(fs.readFileSync(file, 'utf8')), { __file: id }); } catch (e) { fail(`${file}: ${e.message}`); }
    }
    const p = packs[id];
    if (!p) fail(`no style pack "${id}": ${Object.keys(packs).join(', ')}`);
    const found = Styles.lint(p, p.__file);
    if (fonts && p.fonts && !p.fonts.url) for (const [role, w] of [['display', '500;700'], ['mono', '500;600']]) {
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

// A pack from a brand's own colours and fonts: brand.json -> styles/<id>.json next to it, where make.mjs finds it for the specs of that folder.
async function brand(file, { out }) {
  if (!file || !fs.existsSync(file)) fail('usage: node styles.mjs brand <brand.json> [--out DIR]');
  let b, made;
  try { b = JSON.parse(fs.readFileSync(file, 'utf8')); } catch (e) { fail(`${file}: not valid JSON: ${e.message}`); }
  try { made = Styles.fromBrand(b); } catch (e) { console.error(`${file}: ${e.message}`); return 1; }
  const { pack, notes } = made, found = [], known = ['latin', 'cyrillic', 'greek', 'vietnamese'];
  if (!pack.fonts.url) {
    // Google Fonts knows which scripts each family has: the pack promises those both have, unless the brand says
    let both = known;
    for (const [role, w] of [['display', '500;700'], ['mono', '500;600']]) {
      const a = await askFonts(pack.fonts[role], w).catch(e => ({ error: e.message }));
      if (a.error) { found.push({ level: 'warn', message: `fonts.${role}: could not ask Google Fonts (${a.error}); "scripts" is left as ${JSON.stringify(pack.scripts)}` }); both = null; }
      else if (!a.ok) { found.push({ level: 'error', message: `fonts.${role} "${pack.fonts[role]}" is not on Google Fonts with the weights ${w}: choose another family, or give the brand's own stylesheet as fonts.url` }); both = null; }
      else {
        for (const s of (b.scripts || []).filter(s => !a.subsets.includes(s))) found.push({ level: 'error', message: `fonts.${role} "${pack.fonts[role]}" has no ${s} letters, but "scripts" promises them` });
        both = both && both.filter(s => a.subsets.includes(s));
      }
    }
    if (!b.scripts && both && both.includes('latin')) pack.scripts = both;
  }
  found.push(...Styles.lint(pack));
  const dir = path.resolve(out || path.join(path.dirname(file), 'styles')), target = path.join(dir, `${pack.id}.json`);
  const errors = found.filter(f => f.level === 'error').length;
  console.log(`${pack.id}: ${pack.title}`);
  for (const [role, T] of [['main', pack.themes.main], ['second', pack.themes.alt]]) console.log(`  ${role.padEnd(7)}field ${T.bg}, text ${T.ink}, accent ${T.accent}`);
  console.log(`  fonts  ${pack.fonts.display} and ${pack.fonts.mono}, for ${pack.scripts.join(', ')}`);
  for (const n of notes) console.log(`  note   ${n}`);
  for (const f of found) console.log(`  ${f.level.padEnd(6)} ${f.message}`);
  if (errors) return 1;
  fs.mkdirSync(dir, { recursive: true });
  fs.writeFileSync(target, JSON.stringify(pack, null, 2) + '\n');
  console.log(`\nwritten: ${target}\nin a spec of that folder:  "style": { "pack": "${pack.id}" }\nlook at it:  node render/make.mjs spec.json --no-render && node render/styles.mjs matrix out/film.html --styles ${pack.id}`);
  return 0;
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
  const { launchBrowser, leave, openTab } = await import('./browser.mjs');
  const { pageURL, pageReady } = await import('./page-url.mjs');
  // the film is out/film.html next to its spec: a styles/ folder there holds the film's own packs
  const packs = loadPacks(path.join(path.dirname(path.resolve(film)), '..', 'styles')), ids = styles.length ? styles : Object.keys(packs);
  for (const id of ids) if (!packs[id]) fail(`no style pack "${id}": ${Object.keys(packs).join(', ')}`);
  const dir = path.resolve(out || path.join(path.dirname(film), 'styles'));
  fs.mkdirSync(dir, { recursive: true });
  const browser = await launchBrowser(['--hide-scrollbars']);
  const rows = [];
  let portrait = true;
  try {
    for (const id of ids) {
      const page = await openTab(browser), logs = [];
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
      const fits = logs.filter(l => /widest line|did not fit|shrunk/i.test(l)).length, errs = logs.filter(l => !/widest line|did not fit|shrunk/i.test(l));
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
    const sheet = await openTab(browser, { viewport: { width: 1500, height: 900 } });
    await sheet.goto(pathToFileURL(path.join(dir, 'index.html')).href);
    await sheet.screenshot({ path: path.join(dir, 'matrix.jpg'), type: 'jpeg', quality: 84, fullPage: true });
  } finally { await leave([browser]); }
  console.log(`gallery: ${path.join(dir, 'index.html')}\nimage:   ${path.join(dir, 'matrix.jpg')}`);
  return 0;
}

/** The contact sheet of variants: the film in the ready mixtures of styles.js, one picture to choose by. */
async function variants(film, { mixes, at, out, n = 9 }) {
  if (!film || !fs.existsSync(film)) fail('usage: node styles.mjs variants <out/film.html> [--mixes a,b] [--at shot@0.6] [--n 9] [--out DIR]');
  const { launchBrowser, leave, openTab } = await import('./browser.mjs'), { pageURL, pageReady } = await import('./page-url.mjs');
  const ids = mixes.length ? mixes : Object.keys(Styles.MIXES).slice(0, n); for (const id of ids) if (!Styles.MIXES[id]) fail(`no mixture "${id}": ${Object.keys(Styles.MIXES).join(', ')}`);
  const dir = path.resolve(out || path.join(path.dirname(film), 'variants')), cards = []; fs.mkdirSync(dir, { recursive: true });
  const browser = await launchBrowser(['--hide-scrollbars']);
  let portrait = true;
  try {
    // two at a time: a page of blocks with light takes a second to start, and most of it is waiting
    const queue = [...ids], work = async () => {
      for (let id; (id = queue.shift());) {
        const page = await openTab(browser), errs = []; page.on('pageerror', e => errs.push(e.message));
        const ready = pageReady(page); await page.goto(pageURL(`${path.resolve(film)}?mix=${id}`)); await ready();
        const { meta, shots } = await page.evaluate(() => ({ meta: window.__meta, shots: (window.__shots || []).map(s => ({ id: s.id, start: s.start, end: s.end })) })); portrait = meta.H > meta.W; await page.setViewportSize({ width: meta.W, height: meta.H });
        const a = at[0] || shots[Math.floor(shots.length / 2)].id, s = shots.find(x => x.id === a.split('@')[0]), t = s ? s.start + (s.end - s.start) * Number(a.split('@')[1] || .6) : Number(a);
        if (!Number.isFinite(t)) fail(`--at ${a}: not a shot of this film (${shots.map(x => x.id).join(', ')}) and not a number of seconds`);
        await page.evaluate(t => window.__draw(t), t); await page.locator('canvas').first().screenshot({ path: path.join(dir, `${id}.jpg`), type: 'jpeg', quality: 88 }); await page.close();
        cards.push({ id, ...Styles.MIXES[id], errs }); console.log(`${id.padEnd(16)} ${errs.length ? 'ERROR ' + errs[0].slice(0, 160) : 'ok'}`);
      }
    };
    await Promise.all([work(), work()]); cards.sort((a, b) => ids.indexOf(a.id) - ids.indexOf(b.id));
    const live = path.relative(dir, path.resolve(film)).replace(/\\/g, '/'), word = v => typeof v === 'object' ? v.name : v, cols = portrait ? Math.min(5, Math.ceil(cards.length / 2)) : 3;
    fs.writeFileSync(path.join(dir, 'index.html'), `<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>One film, ${cards.length} variants</title><style>
body{margin:0;background:#17181b;color:#f1efe9;font:15px/1.4 system-ui,-apple-system,"Segoe UI",sans-serif}main{display:grid;grid-template-columns:repeat(${cols},1fr);gap:18px;padding:18px;max-width:1700px;margin:0 auto}
a{color:inherit;text-decoration:none;display:block}img{width:100%;display:block;border-radius:8px}h2{font-size:18px;margin:9px 0 0}code{color:#ffb86b;font:14px ui-monospace,Consolas,monospace}p{margin:3px 0 0;color:#a9a69d;font-size:13px}@media(max-width:800px){main{grid-template-columns:repeat(2,1fr)}}</style><main>
${cards.map((c, i) => `<a href="${live}?mix=${c.id}"><img src="${c.id}.jpg" alt="${esc(c.title)}"><h2>${i + 1}. ${esc(c.title)}</h2><code>--mix ${c.id}</code><p>${esc(c.use)}<br>${esc([c.pack, word(c.look), c.light, c.finish, word(c.backdrop)].filter(Boolean).join(' · '))}</p></a>`).join('\n')}
</main></html>`);
    const sheet = await openTab(browser, { viewport: { width: 1500, height: 900 } }); await sheet.goto(pathToFileURL(path.join(dir, 'index.html')).href); await sheet.screenshot({ path: path.join(dir, 'variants.jpg'), type: 'jpeg', quality: 86, fullPage: true });
  } finally { await leave([browser]); }
  console.log(`image:   ${path.join(dir, 'variants.jpg')}\nlive:    ${path.join(dir, 'index.html')}\nchosen?  "style": { "mix": "${ids[0]}" } in the spec, or make.mjs <spec> --mix ${ids[0]}`);
  return cards.some(c => c.errs.length) ? 1 : 0;
}

const REPO = 'https://github.com/kiselas/every-frame-is-code';
const TOKENS_SHOWN = ['bg', 'card', 'ink', 'muted', 'accent', 'ok'];

/** What the gallery page needs of a pack: no textures, no file names. */
export function galleryPacks(packs) {
  const theme = T => Object.fromEntries(TOKENS_SHOWN.map(k => [k, T[k]]));
  return Object.values(packs).map(p => ({
    id: p.id, title: p.title, use: p.use, avoid: p.avoid || '', fonts: { display: p.fonts.display, mono: p.fonts.mono },
    themes: { main: theme(p.themes.main), alt: theme(p.themes.alt) }, music: (p.sound && p.sound.music) || '',
  }));
}

/** The gallery page: one live player that plays `film` in the chosen pack, a still per pack to choose by. Pure: the same packs give the same page. */
export function galleryHtml(packs, { film = 'out/film.html', duration = 15, title = 'One film, ten looks' } = {}) {
  const list = galleryPacks(packs), first = list[0], T = first.themes.main;
  return `<!doctype html>
<html lang="en"><head><meta charset="utf-8">
<title>${esc(title)} · motion-kit style packs</title>
<meta name="viewport" content="width=device-width,initial-scale=1">
<!-- generated by: node render/styles.mjs gallery examples/styles/out/film.html   (edit render/styles.mjs and styles/*.json, not this file) -->
<link rel="preconnect" href="https://fonts.googleapis.com"><link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<style>
:root{--bg:${T.bg};--ink:${T.ink};--muted:${T.muted};--accent:${T.accent};--card:${T.card};--display:system-ui;--line:color-mix(in srgb,var(--ink) 22%,transparent)}
*{box-sizing:border-box}
html{background:var(--bg)}
body{margin:0;background:var(--bg);color:var(--ink);font:16px/1.5 system-ui,-apple-system,"Segoe UI",Roboto,sans-serif;transition:background-color .35s,color .35s}
a{color:inherit;text-underline-offset:3px}
.mono{font:500 12px/1.4 ui-monospace,"SF Mono",Consolas,monospace;letter-spacing:.08em;text-transform:uppercase}
.wrap{max-width:1180px;margin:0 auto;padding:0 24px}
header{display:flex;justify-content:space-between;align-items:baseline;gap:16px;padding-top:22px;padding-bottom:22px}
header a{text-decoration:none}header a:hover{text-decoration:underline}
.stage{display:grid;grid-template-columns:auto minmax(0,1fr);grid-template-areas:"player info" "packs packs" "how how";column-gap:56px;align-items:center;padding-top:8px}
.player{grid-area:player}.info{grid-area:info}.packs{grid-area:packs}.how{grid-area:how}
.phone{height:min(62vh,620px);aspect-ratio:9/16;border-radius:18px;overflow:hidden;border:1px solid var(--line);background:var(--card);box-shadow:0 18px 50px -24px color-mix(in srgb,var(--ink) 60%,transparent)}
.phone iframe{display:block;width:100%;height:100%;border:0}
.note{color:var(--muted);margin:10px 0 0;text-align:center}
.count{display:flex;align-items:center;gap:12px;color:var(--muted)}
.count button{font:inherit;color:var(--ink);background:none;border:1px solid var(--line);border-radius:999px;width:34px;height:34px;cursor:pointer}
.count button:hover{background:var(--card)}
h1{font-family:var(--display),system-ui,sans-serif;font-weight:700;font-size:clamp(36px,5.2vw,68px);line-height:1.02;margin:14px 0 16px;text-wrap:balance;overflow-wrap:anywhere}
.use{font-size:18px;max-width:50ch;margin:0 0 8px}.avoid{color:var(--muted);max-width:50ch;margin:0 0 22px}
.themes{display:flex;flex-wrap:wrap;gap:22px 34px;margin:0 0 20px}
.themes h2{margin:0 0 6px;color:var(--muted);font-weight:500}
.sw{display:flex;gap:6px;list-style:none;margin:0;padding:0}
.sw li{width:44px;color:var(--muted);text-align:center;font:500 10px/1.2 ui-monospace,Consolas,monospace}
.sw i{display:block;height:34px;border-radius:5px;border:1px solid var(--line);margin-bottom:4px}
.meta{color:var(--muted);margin:0 0 4px}.meta b{color:var(--ink);font-weight:500}
.code{display:flex;align-items:center;gap:10px;margin-top:20px;flex-wrap:wrap}
.code code{font:500 15px/1 ui-monospace,"SF Mono",Consolas,monospace;background:var(--card);border:1px solid var(--line);border-radius:8px;padding:12px 14px}
.code button{font:inherit;font-size:14px;color:var(--bg);background:var(--ink);border:0;border-radius:8px;padding:10px 14px;cursor:pointer}
.packs{display:grid;grid-template-columns:repeat(${list.length},minmax(0,1fr));gap:10px;padding:34px 0 40px}
.packs button{font:inherit;color:inherit;background:none;border:0;padding:0;cursor:pointer;text-align:left}
.packs img{display:block;width:100%;height:auto;border-radius:8px;border:1px solid var(--line)}
.packs span{display:block;margin-top:6px;color:var(--muted);overflow:hidden;text-overflow:ellipsis}
.packs button[aria-pressed=true] img{outline:3px solid var(--accent);outline-offset:2px}
.packs button[aria-pressed=true] span{color:var(--ink)}
:focus-visible{outline:2px solid var(--ink);outline-offset:3px}
.how{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:32px;border-top:1px solid var(--line);padding-top:28px;padding-bottom:56px}
.how h2{font-size:17px;margin:0 0 6px}.how p{margin:0;color:var(--muted)}.how p a{color:var(--ink)}
@media (max-width:860px){
  .stage{grid-template-columns:minmax(0,1fr);grid-template-areas:"player" "packs" "info" "how"}
  .player{justify-self:center}.phone{height:auto;width:min(70vw,300px)}
  .packs{display:flex;overflow-x:auto;scroll-snap-type:x proximity;margin:0 -24px;padding:22px 24px 26px;scroll-padding:0 24px}.packs button{flex:0 0 96px;scroll-snap-align:start}
  .info{padding-bottom:36px}.how{grid-template-columns:minmax(0,1fr);gap:20px}
}
@media (prefers-reduced-motion:reduce){body{transition:none}}
</style></head>
<body>
<header class="wrap mono"><a href="${REPO}">motion-kit</a><a href="${REPO}/blob/main/39-style-packs.md">Style packs: the guide</a></header>
<main class="wrap stage">
  <div class="player">
    <div class="phone"><iframe id="film" title="${esc(title)}: a short film drawn live in the chosen style pack" allow="autoplay"></iframe></div>
    <p class="note mono">Drawn live by code, in your browser</p>
  </div>
  <div class="info" aria-live="polite">
    <div class="count mono"><button id="prev" aria-label="Previous pack">&larr;</button><span id="count"></span><button id="next" aria-label="Next pack">&rarr;</button></div>
    <h1 id="title">${esc(first.title)}</h1>
    <p class="use" id="use">${esc(first.use)}</p>
    <p class="avoid" id="avoid"></p>
    <div class="themes">
      <div><h2 class="mono">Main theme</h2><ul class="sw" id="sw-main"></ul></div>
      <div><h2 class="mono">Second theme</h2><ul class="sw" id="sw-alt"></ul></div>
    </div>
    <p class="meta">Fonts: <b id="fonts"></b></p>
    <p class="meta">Music that suits it: <span id="music"></span></p>
    <div class="code"><code id="code"></code><button id="copy">Copy</button></div>
  </div>
<nav class="packs" aria-label="Style packs">
${list.map(p => `  <button data-id="${esc(p.id)}" aria-pressed="false"><img src="stills/${esc(p.id)}.jpg" width="360" height="640" loading="lazy" alt="${esc(p.title)}: the opening shot"><span class="mono">${esc(p.id)}</span></button>`).join('\n')}
</nav>
<section class="how">
  <div><h2>One film</h2><p>Every look here plays the same <a href="${REPO}/blob/main/examples/styles/spec.json">spec.json</a>: four shots, the same words, the same timing. Only one line of it changes.</p></div>
  <div><h2>A look is one file</h2><p>A style pack is a JSON file with two themes, two fonts and a texture. A check holds every pack to a text contrast of 7 to 1 and to fonts that have the letters.</p></div>
  <div><h2>Add your own</h2><p>Copy the nearest pack, change the colours, run the check and send a pull request. <a href="${REPO}/blob/main/39-style-packs.md#write-a-pack">How to write a pack</a>.</p></div>
</section>
</main>
<script>
const PACKS = ${JSON.stringify(list)};
const FILM = ${JSON.stringify(film)}, DURATION = ${Number(duration.toFixed(2))};
const $ = id => document.getElementById(id), root = document.documentElement, frame = $('film');
const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
let cur = -1, from = 0, started = performance.now();
frame.addEventListener('load', () => { started = performance.now(); });

function fonts(p) {
  if (document.getElementById('font-' + p.id)) return;
  const link = document.createElement('link');
  link.id = 'font-' + p.id; link.rel = 'stylesheet';
  link.href = 'https://fonts.googleapis.com/css2?family=' + encodeURIComponent(p.fonts.display).replace(/%20/g, '+') + ':wght@700&display=swap';
  document.head.append(link);
}
function swatches(el, T) {
  el.replaceChildren(...Object.keys(T).map(k => {
    const li = document.createElement('li'), i = document.createElement('i');
    i.style.background = T[k]; li.title = k + ' ' + T[k]; li.append(i, k);
    return li;
  }));
}
function show(n) {
  n = (n + PACKS.length) % PACKS.length;
  if (n === cur) return;
  // the film goes on from the moment it was at, so the change of look is the only change
  const t = cur < 0 ? 0 : (from + (performance.now() - started) / 1000) % DURATION;
  const p = PACKS[n], T = p.themes.main;
  cur = n; from = t; started = performance.now();
  for (const k of ['bg', 'ink', 'muted', 'accent', 'card']) root.style.setProperty('--' + k, T[k]);
  fonts(p); root.style.setProperty('--display', '"' + p.fonts.display + '"');
  $('count').textContent = 'Style pack ' + (n + 1) + ' of ' + PACKS.length;
  $('title').textContent = p.title; $('use').textContent = p.use;
  $('avoid').textContent = p.avoid ? 'Not for: ' + p.avoid : '';
  swatches($('sw-main'), p.themes.main); swatches($('sw-alt'), p.themes.alt);
  $('fonts').textContent = p.fonts.display === p.fonts.mono ? p.fonts.display : p.fonts.display + ' and ' + p.fonts.mono;
  $('music').textContent = p.music || 'any';
  $('code').textContent = '"style": { "pack": "' + p.id + '" }';
  const nav = document.querySelector('.packs');
  for (const b of nav.children) {
    b.setAttribute('aria-pressed', String(b.dataset.id === p.id));
    // on a narrow screen the packs are a strip: keep the chosen one in sight without moving the page
    if (b.dataset.id === p.id && nav.scrollWidth > nav.clientWidth) nav.scrollTo({ left: b.offsetLeft - nav.offsetLeft - (nav.clientWidth - b.offsetWidth) / 2, behavior: still ? 'auto' : 'smooth' });
  }
  const url = FILM + '?pack=' + p.id + '&nohint&t=' + (still ? Math.min(2.5, DURATION / 2) : t).toFixed(2) + (still ? '&paused' : '');
  // replace, so that ten looks are not ten steps of the Back button
  try { frame.contentWindow.location.replace(new URL(url, location.href).href); } catch (e) { frame.src = url; }
  if (location.hash.slice(1) !== p.id) history.replaceState(null, '', '#' + p.id);
}
const byHash = () => Math.max(0, PACKS.findIndex(p => p.id === location.hash.slice(1)));
document.querySelector('.packs').addEventListener('click', e => {
  const b = e.target.closest('button'); if (b) show(PACKS.findIndex(p => p.id === b.dataset.id));
});
$('prev').addEventListener('click', () => show(cur - 1));
$('next').addEventListener('click', () => show(cur + 1));
$('copy').addEventListener('click', async () => {
  try { await navigator.clipboard.writeText($('code').textContent); $('copy').textContent = 'Copied'; }
  catch (e) { getSelection().selectAllChildren($('code')); $('copy').textContent = 'Select and copy'; }
  setTimeout(() => { $('copy').textContent = 'Copy'; }, 1600);
});
addEventListener('hashchange', () => show(byHash()));
show(byHash());
</script>
</body></html>
`;
}

// The stills, the page and the share image of the public gallery. DIR defaults to the folder of the spec (the parent of out/).
async function gallery(film, { at, out }) {
  if (!film || !fs.existsSync(film)) fail('usage: node styles.mjs gallery <out/film.html> [--at shot@0.8] [--out DIR]');
  const { launchBrowser, leave, openTab } = await import('./browser.mjs');
  const { pageURL, pageReady } = await import('./page-url.mjs');
  const dir = path.resolve(out || path.join(path.dirname(film), '..')), stills = path.join(dir, 'stills');
  const packs = loadPacks(path.join(path.dirname(path.resolve(film)), '..', 'styles'));
  fs.mkdirSync(stills, { recursive: true });
  for (const f of fs.readdirSync(stills)) if (f.endsWith('.jpg') && !packs[f.slice(0, -4)]) fs.rmSync(path.join(stills, f));   // a pack that is gone
  const browser = await launchBrowser(['--hide-scrollbars']);
  let meta = null, bad = 0;
  try {
    for (const id of Object.keys(packs)) {
      const page = await openTab(browser), logs = [];
      page.on('pageerror', e => logs.push(e.message));
      page.on('console', m => { if (m.type() === 'warning' || m.type() === 'error') logs.push(m.text()); });
      const ready = pageReady(page);
      await page.goto(pageURL(`${path.resolve(film)}?pack=${id}`));
      await ready();
      meta = await page.evaluate(() => window.__meta);
      const shots = await page.evaluate(() => (window.__shots || []).map(s => ({ id: s.id, start: s.start, end: s.end })));
      const a = at[0] || `${shots[0].id}@0.8`, s = shots.find(x => x.id === a.split('@')[0]);
      const t = s ? s.start + (s.end - s.start) * Number(a.split('@')[1] || .8) : Number(a);
      if (!Number.isFinite(t)) fail(`--at ${a}: not a shot of this film (${shots.map(x => x.id).join(', ')}) and not a number of seconds`);
      // a render page keeps its canvas at full size: scale the drawn frame down in the page
      const jpg = await page.evaluate(([t, w]) => {
        window.__draw(t);
        const src = document.querySelector('canvas'), c = document.createElement('canvas');
        c.width = w; c.height = Math.round(w * src.height / src.width);
        const x = c.getContext('2d'); x.imageSmoothingQuality = 'high'; x.drawImage(src, 0, 0, c.width, c.height);
        return c.toDataURL('image/jpeg', .8);
      }, [t, 360]);
      fs.writeFileSync(path.join(stills, `${id}.jpg`), Buffer.from(jpg.split(',')[1], 'base64'));
      if (logs.length) { bad++; console.log(`${id.padEnd(16)} ${logs.length} page message(s): ${logs[0].slice(0, 140)}`); }
      await page.close();
    }
    const rel = path.relative(dir, path.resolve(film)).replace(/\\/g, '/'), title = (await readTitle(film)) || 'One film, ten looks';
    fs.writeFileSync(path.join(dir, 'index.html'), galleryHtml(packs, { film: rel, duration: meta.duration, title }));
    // the share image: 1200 x 630, the name and every look
    const ids = Object.keys(packs), cols = Math.ceil(ids.length / 2), tmp = path.join(dir, '.preview.html');
    fs.writeFileSync(tmp, `<!doctype html><meta charset="utf-8"><style>
body{margin:0;width:1200px;height:630px;background:#f4f2ec;color:#1b1c1d;display:flex;align-items:center;gap:28px;padding:0 28px;box-sizing:border-box;font-family:system-ui,"Segoe UI",sans-serif}
h1{font-size:54px;line-height:1.02;margin:0 0 14px;letter-spacing:-.01em}p{font:500 17px/1.35 ui-monospace,Consolas,monospace;margin:0;color:#6b6860}
div{flex:1}.g{flex:none;display:grid;grid-template-columns:repeat(${cols},auto);gap:10px}img{display:block;height:296px;width:auto;border-radius:6px;border:1px solid rgba(0,0,0,.16)}
</style><div><h1>${esc(title).replace(', ', ',<br>')}</h1><p>motion-kit<br>style packs</p></div><div class="g">${ids.map(id => `<img src="stills/${id}.jpg">`).join('')}</div>`);
    const sheet = await openTab(browser, { viewport: { width: 1200, height: 630 } });
    await sheet.goto(pathToFileURL(tmp).href);
    await sheet.screenshot({ path: path.join(dir, 'preview.jpg'), type: 'jpeg', quality: 86 });
    fs.rmSync(tmp);
  } finally { await leave([browser]); }
  console.log(`${Object.keys(packs).length} stills: ${stills}\npage:    ${path.join(dir, 'index.html')}\nimage:   ${path.join(dir, 'preview.jpg')}`);
  return bad ? 1 : 0;
}
const readTitle = async film => (fs.readFileSync(film, 'utf8').match(/<title>([^<]*)<\/title>/) || [])[1];

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const args = process.argv.slice(2);
  const flag = n => { const i = args.indexOf(n); if (i < 0) return false; args.splice(i, 1); return true; };
  const opt = (n, d) => { const i = args.indexOf(n); if (i < 0) return d; const v = args.splice(i, 2)[1]; if (v === undefined) fail(`${n} needs a value`); return v; };
  const csv = s => s ? s.split(',').map(x => x.trim()).filter(Boolean) : [];
  const fonts = flag('--fonts'), styles = csv(opt('--styles', '')), at = csv(opt('--at', '')), out = opt('--out', null), mixes = csv(opt('--mixes', '')), n = Number(opt('--n', 9));
  const [cmd, ...rest] = args;
  try {
    process.exitCode = !cmd || cmd === 'list' ? list() : cmd === 'lint' ? await lint(rest, fonts) : cmd === 'matrix' ? await matrix(rest[0], { styles, at, out })
      : cmd === 'variants' ? await variants(rest[0], { mixes, at, out, n })
      : cmd === 'gallery' ? await gallery(rest[0], { at, out })
      : cmd === 'brand' ? await brand(rest[0], { out })
      : fail('usage: node styles.mjs [list] | lint [id ...] [--fonts] | matrix <out/film.html> [--styles a,b] [--at shot,seconds] [--out DIR] | variants <out/film.html> [--n 9] [--mixes a,b] [--at shot@0.6] [--out DIR] | gallery <out/film.html> [--at shot@0.8] [--out DIR] | brand <brand.json> [--out DIR]');
  } catch (e) { fail(e.message); }
}
