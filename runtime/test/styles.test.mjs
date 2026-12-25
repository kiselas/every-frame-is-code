// node --test runtime/test/styles.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import { lintSpec } from '../../render/spec-lib.mjs';
import { loadPacks, galleryHtml, galleryPacks } from '../../render/styles.mjs';
const Styles = createRequire(import.meta.url)('../styles.js');

const packs = loadPacks();
const spec = JSON.parse(fs.readFileSync(fileURLToPath(new URL('../../examples/lyapunov/spec.json', import.meta.url)), 'utf8'));

test('every pack in styles/ is clean', () => {
  assert.ok(Object.keys(packs).length >= 10);
  for (const [id, p] of Object.entries(packs)) {
    assert.deepEqual(Styles.lint(p, p.__file), [], id);
    assert.ok(p.scripts.includes('cyrillic'), `${id}: the kit's own packs serve Cyrillic films too`);
  }
});

test('contrast is the WCAG ratio', () => {
  assert.equal(Styles.contrast('#000000', '#ffffff'), 21);
  assert.equal(Styles.contrast('#777777', '#777777'), 1);
  assert.ok(Math.abs(Styles.contrast('#767676', '#ffffff') - 4.54) < .01);
});

test('a pack dresses a spec without touching its shots', () => {
  const out = Styles.apply(spec, packs.riso), th = out.style.themes[0];
  assert.deepEqual(Object.keys(th), ['paper', 'blueprint']);                   // the names the shots use stay
  assert.equal(th.paper.bg, packs.riso.themes.main.bg);
  assert.equal(th.blueprint.bg, packs.riso.themes.alt.bg);
  assert.equal(out.style.display, 'Rubik');
  assert.equal(out.style.pack, 'riso');
  assert.equal(out.style.statementSize, Math.round(spec.style.statementSize * packs.riso.fonts.scale));
  assert.deepEqual(out.shots, spec.shots);
  assert.equal(spec.style.pack, undefined, 'the original spec is not changed');
});

test('a second pack over the first starts from the original size', () => {
  const twice = Styles.apply(Styles.apply(spec, packs.terminal), packs.riso), once = Styles.apply(spec, packs.riso);
  assert.equal(twice.style.statementSize, once.style.statementSize);
  assert.deepEqual(twice.style.themes, once.style.themes);
  assert.equal(Styles.apply(Styles.apply(spec, packs.riso), packs.archive).style.statementSize, spec.style.statementSize);
});

test('the archive pack is the look the examples were made in', () => {
  const out = Styles.apply(spec, packs.archive), th = out.style.themes[0];
  assert.equal(th.paper.bg, '#e9e1cd'); assert.equal(th.blueprint.bg, '#1b4a8a');
  assert.equal(out.style.display, 'Oswald'); assert.equal(out.style.statementSize, spec.style.statementSize);
});

test('the lint names what is wrong with a pack', () => {
  const bad = JSON.parse(JSON.stringify(packs.swiss));
  bad.themes.main.muted = '#d0d0d0'; bad.themes.alt.texture = 'marble'; delete bad.use; bad.themes.main.ink = 'black';
  const msgs = Styles.lint(bad, 'other').map(f => f.message).join('\n');
  assert.match(msgs, /the file is other\.json/);
  assert.match(msgs, /"use" is missing/);
  assert.match(msgs, /themes\.main: ink must be #rrggbb/);
  assert.match(msgs, /texture "marble"/);
  bad.themes.main.ink = '#0b0b0b';
  assert.match(Styles.lint(bad).map(f => f.message).join('\n'), /muted #d0d0d0 on bg #f3f3ee has a contrast of 1\.\d, under 3\.5/);
});

test('the spec lint knows the packs', () => {
  const find = (s, o) => lintSpec(s, { voice: null, packs, ...o }).errors.filter(e => e.rule === 'style-pack');
  assert.equal(find({ ...spec, style: { ...spec.style, pack: 'riso' } }).length, 0);
  assert.match(find({ ...spec, style: { ...spec.style, pack: 'marble' } })[0].message, /no style pack "marble"/);
  const latin = { latinOnly: { ...packs.riso, id: 'latinOnly', scripts: ['latin'] } };
  assert.match(find({ ...spec, style: { ...spec.style, pack: 'latinOnly' } }, { packs: latin })[0].message, /no cyrillic letters/);
  assert.equal(Styles.scriptOf('ru'), 'cyrillic'); assert.equal(Styles.scriptOf('en-US'), 'latin'); assert.equal(Styles.scriptOf(undefined), 'latin');
});

test('the fonts address asks for the weights the runtime draws with', () => {
  assert.equal(Styles.fontsHref({ display: 'Playfair Display', mono: 'IBM Plex Mono' }),
    'https://fonts.googleapis.com/css2?family=Playfair+Display:wght@500;700&family=IBM+Plex+Mono:wght@500;600&display=block');
  assert.equal(Styles.fontsHref({ fontsUrl: 'fonts.css' }), 'fonts.css');
});

// the gallery is a page of the site, not a part of the skill archive (scripts/pack-skill.sh): in an unpacked skill there is nothing to compare
const GALLERY = fileURLToPath(new URL('../../examples/styles/', import.meta.url));
test('the gallery page is the one the packs give', { skip: !fs.existsSync(GALLERY + 'index.html') && 'no gallery page here (the skill archive)' }, () => {
  const dir = GALLERY;
  const page = fs.readFileSync(dir + 'index.html', 'utf8').replace(/\r\n/g, '\n');
  const film = JSON.parse(page.match(/const FILM = ("[^"]*")/)[1]), duration = Number(page.match(/DURATION = ([\d.]+)/)[1]);
  const title = page.match(/<h1 id="title">/) && page.match(/<title>(.*) · motion-kit style packs<\/title>/)[1];
  // a new or changed pack: node render/make.mjs examples/styles/spec.json --no-render && node render/styles.mjs gallery examples/styles/out/film.html
  assert.deepEqual(JSON.parse(page.match(/const PACKS = (.*);\n/)[1]), galleryPacks(packs), 'examples/styles/index.html is older than styles/: run the gallery command');
  assert.equal(page, galleryHtml(packs, { film, duration, title }), 'examples/styles/index.html was not written by render/styles.mjs gallery');
  for (const id of Object.keys(packs)) assert.ok(fs.existsSync(`${dir}stills/${id}.jpg`), `no still of the pack "${id}" in examples/styles/stills`);
  assert.deepEqual(fs.readdirSync(dir + 'stills').sort(), Object.keys(packs).sort().map(id => id + '.jpg'));
});

test('the gallery film wears every pack', () => {
  const demo = JSON.parse(fs.readFileSync(fileURLToPath(new URL('../../examples/styles/spec.json', import.meta.url)), 'utf8'));
  assert.equal(demo.voice, null);
  for (const p of Object.values(packs)) {
    const r = lintSpec(Styles.apply(demo, p), { voice: null, packs });
    assert.deepEqual(r.errors, [], p.id);
    assert.ok(p.scripts.includes(Styles.scriptOf(demo.lang)), p.id);
  }
});

// ---- a pack from brand colours
const hsl = (h, s, l) => { const a = s * Math.min(l, 1 - l), f = k => { const q = (k + h / 30) % 12; return l - a * Math.max(-1, Math.min(q - 3, 9 - q, 1)); }; return '#' + [f(0), f(8), f(4)].map(v => Math.round(v * 255).toString(16).padStart(2, '0')).join(''); };

test('any brand colour gives a pack that passes the check', () => {
  let n = 0;
  for (let h = 0; h < 360; h += 15) for (const s of [0, .3, .7, 1]) for (const l of [0, .12, .3, .5, .7, .88, 1]) for (const secondary of [undefined, hsl((h + 150) % 360, .8, .5)]) {
    const primary = hsl(h, s, l), { pack } = Styles.fromBrand({ name: 'Test', colors: { primary, secondary } });
    assert.deepEqual(Styles.lint(pack), [], `primary ${primary}, secondary ${secondary}`);
    n++;
  }
  assert.ok(n > 1000);
});

test('a brand colour is used as it is where text in it can be read', () => {
  const { pack, notes } = Styles.fromBrand({ name: 'Northwind Bank', id: 'northwind', colors: { primary: '#0a1f44', secondary: '#ff7a00', light: '#f5f3ee' }, fonts: { display: 'Manrope', mono: 'Roboto Mono' } });
  assert.equal(pack.id, 'northwind'); assert.equal(pack.title, 'Northwind Bank');
  assert.equal(pack.themes.main.bg, '#f5f3ee');
  assert.equal(pack.themes.main.ink, '#0a1f44', 'a dark brand colour is the text colour');
  assert.equal(pack.themes.alt.bg, '#0a1f44', 'and the field of the second theme');
  assert.equal(pack.themes.alt.accent, '#ff7a00');
  assert.notEqual(pack.themes.main.accent, '#ff7a00');                          // 2.4 : 1 on the light field
  assert.ok(Styles.contrast(pack.themes.main.accent, '#f5f3ee') >= 3);
  assert.match(notes.join('\n'), /main theme: #ff7a00 has a contrast of 2\.4 on the field #f5f3ee.*darker shade/);
  assert.deepEqual(pack.fonts, { display: 'Manrope', mono: 'Roboto Mono', scale: .8 });
});

test('a bright brand colour becomes a field with dark text, a mid one the accent on a dark field', () => {
  const yellow = Styles.fromBrand({ name: 'Sun', colors: { primary: '#ffd23f', dark: '#111111', light: '#ffffff' } }).pack;
  assert.equal(yellow.themes.alt.bg, '#ffd23f'); assert.equal(yellow.themes.alt.ink, '#111111');
  const red = Styles.fromBrand({ name: 'Red', colors: { primary: '#e0432a' } }).pack;
  assert.equal(red.themes.main.accent, '#e0432a'); assert.equal(red.themes.alt.accent, '#e0432a');
  assert.ok(Styles.contrast(red.themes.alt.bg, '#000000') < 1.6, 'the second field is the dark sheet');
  assert.equal(red.id, 'red');
});

test('a brand that cannot make readable text says why', () => {
  assert.throws(() => Styles.fromBrand({ name: 'x', colors: {} }), /colors\.primary must be a #rrggbb colour/);
  assert.throws(() => Styles.fromBrand({ name: 'x', colors: { primary: '#0b5fff', dark: '#555555', light: '#cccccc' } }), /contrast of 4\.\d and text needs 7/);
  assert.throws(() => Styles.fromBrand({ name: 'x', colors: { primary: '#0b5fff', dark: '#ffffff', light: '#000000' } }), /dark is lighter than/);
});

test('brand fonts with their own stylesheet reach the page', () => {
  const { pack } = Styles.fromBrand({ name: 'Own', colors: { primary: '#0b5fff' }, fonts: { display: 'Acme Sans', mono: 'Acme Mono', url: '../fonts/acme.css', scale: .9 } });
  const out = Styles.apply(spec, pack);
  assert.equal(out.style.fontsUrl, '../fonts/acme.css'); assert.equal(Styles.fontsHref(out.style), '../fonts/acme.css');
  assert.equal(out.style.display, 'Acme Sans');
  assert.equal(Styles.apply(out, packs.riso).style.fontsUrl, undefined, 'a pack of Google fonts drops the stylesheet again');
});
