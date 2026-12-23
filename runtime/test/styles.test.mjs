// node --test runtime/test/styles.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import { lintSpec } from '../../render/spec-lib.mjs';
import { loadPacks } from '../../render/styles.mjs';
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
